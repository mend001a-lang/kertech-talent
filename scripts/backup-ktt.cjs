"use strict";

// ========================================
// KTT — Contrôles avant sauvegarde SQLite
// ========================================

const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { DatabaseSync, backup } = require("node:sqlite");

// Chemins configurés dans l'environnement
const cheminBase = process.env.DB_PATH;
const cheminSauvegarde = process.env.BACKUP_PATH;
const empreinteGPG = "6E9D8CE4C2C4D9364017FB2D065A5AC1014A44AE";

let base;
let dossierSauvegarde;
let fichierChiffreValide = false;
async function executerSauvegarde() {

try {
    // 1. Vérifier le chemin de la base source
    if (!cheminBase) {
        console.error("KTT : DB_PATH est manquant. Sauvegarde annulée.");
        process.exitCode = 1;
        return;
    }

    // 2. Vérifier le chemin de destination
    if (!cheminSauvegarde) {
        console.error("KTT : BACKUP_PATH est manquant. Sauvegarde annulée.");
        process.exitCode = 1;
        return;
    }

    // 3. Vérifier que la source est un fichier existant
    if (!fs.statSync(cheminBase).isFile()) {
        throw new Error("La source ne désigne pas un fichier.");
    }

    // 4. Refuser une destination déjà existante
    let destinationExiste = false;

    try {
        fs.lstatSync(cheminSauvegarde);
        destinationExiste = true;
    } catch (err) {
        if (err.code !== "ENOENT") {
            throw err;
        }
    }

    if (destinationExiste) {
        console.error("KTT : destination déjà existante. Sauvegarde annulée.");
        process.exitCode = 1;
        return;
    }

    // 5. Ouvrir la base SQLite en lecture seule
    base = new DatabaseSync(cheminBase, {
        readOnly: true
    });

    // 6. Contrôler la structure SQLite
    const resultats = base.prepare("PRAGMA quick_check").all();

    if (
        resultats.length !== 1 ||
        resultats[0].quick_check !== "ok"
    ) {
        throw new Error("Le contrôle SQLite a échoué.");
    }

    // 7. Vérifier les tables indispensables à KTT
    const tablesAttendues = [
        "utilisateurs",
        "projets",
        "candidatures"
    ];

    const chercherTable = base.prepare(
        "SELECT name FROM sqlite_schema WHERE type = 'table' AND name = ?"
    );

    for (const nomTable of tablesAttendues) {
        if (!chercherTable.get(nomTable)) {
            throw new Error("Une table indispensable est absente.");
        }
    }

   console.log("KTT : contrôles préalables réussis.");

dossierSauvegarde = fs.mkdtempSync(
    path.join(path.dirname(cheminSauvegarde), "ktt-backup-")
);

const destination = path.join(
    dossierSauvegarde,
    path.basename(cheminSauvegarde)
);

const destinationChiffree = `${destination}.gpg`;

// Créer la copie SQLite
await backup(base, destination);


// Ouvrir la copie en lecture seule
const copie = new DatabaseSync(destination, {
    readOnly: true
});

try {
    // Vérifier l'intégrité de la copie
    const resultats = copie.prepare("PRAGMA integrity_check").all();

    if (
        resultats.length !== 1 ||
        resultats[0].integrity_check !== "ok"
    ) {
        throw new Error("Le contrôle de la copie a échoué.");
    }
} finally {
    copie.close();
}

// Annoncer la réussite seulement après vérification
console.log("KTT : copie SQLite créée et intégrité vérifiée :", destination);
const chiffrement = spawnSync("gpg", [
    "--batch",
    "--no-tty",
    "--recipient", empreinteGPG,
    "--trusted-key", "065A5AC1014A44AE",
    "--output", destinationChiffree,
    "--encrypt", destination
], {
    stdio: "ignore"
});

if (chiffrement.error || chiffrement.status !== 0) {
    throw new Error("Le chiffrement GPG a échoué.");
}

const fichierChiffre = fs.lstatSync(destinationChiffree);

if (!fichierChiffre.isFile() || fichierChiffre.size === 0) {
    throw new Error("Le fichier chiffré est absent ou invalide.");
}

fichierChiffreValide = true;


console.log("KTT : chiffrement GPG terminé.");
fs.unlinkSync(destination);
console.log("KTT : copie SQLite non chiffrée supprimée.");

} catch {
    console.error("KTT : sauvegarde échouée.");

    if (fichierChiffreValide) {
    console.error(
        "KTT : dossier conservé pour protéger le fichier chiffré. Une copie SQLite non chiffrée peut subsister."
    );
}

if (dossierSauvegarde && !fichierChiffreValide) {
    try {
        fs.rmSync(dossierSauvegarde, {
            recursive: true,
            force: true
        });

        console.error("KTT : dossier de la copie échouée supprimé.");
    } catch {
        console.error(
            "KTT : nettoyage impossible. Une copie non chiffrée peut subsister."
        );
    }
}


    process.exitCode = 1;

} finally {
    // Fermer la connexion SQLite, même en cas d'erreur
    if (base) {
        base.close();
    }
}
}

executerSauvegarde().catch(() => {
    console.error("KTT : erreur inattendue. Sauvegarde annulée.");
    process.exitCode = 1;
});