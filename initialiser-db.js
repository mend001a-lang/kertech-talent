async function migrerTableProjets(db) {

    const colonnes = await new Promise((resolve, reject) => {
        db.all("PRAGMA table_info(projets)", (err, resultat) => {
            if (err) return reject(err);
            resolve(resultat);
        });
    });

   const migrations = [
    {
        nom: "type_donneur",
        sql: `ALTER TABLE projets
              ADD COLUMN type_donneur TEXT
              CHECK (type_donneur IN ('particulier', 'organisation'))`
    },
    {
        nom: "nom_donneur",
        sql: `ALTER TABLE projets
              ADD COLUMN nom_donneur TEXT`
    },
    {
        nom: "telephone_donneur",
        sql: `ALTER TABLE projets
              ADD COLUMN telephone_donneur TEXT`
    }
];

    for (const migration of migrations) {

        const colonneExiste = colonnes.some(
            colonne => colonne.name === migration.nom
        );

        if (!colonneExiste) {

            await new Promise((resolve, reject) => {
                db.run(migration.sql, (err) => {
                    if (err) return reject(err);
                    resolve();
                });
            });

            console.log("Colonne ajoutée :", migration.nom);
        }
    }

    console.log("Structure des donneurs de mission vérifiée !");
}
// Initialisation des jetons de réinitialisation du mot de passe

function initialiserReinitialisations(db) {
    return new Promise((resolve, reject) => {
        db.run(`
            CREATE TABLE IF NOT EXISTS reinitialisations_mot_de_passe (
                utilisateur_id INTEGER PRIMARY KEY,
                jeton_hash TEXT NOT NULL UNIQUE,
                expiration INTEGER NOT NULL,
                FOREIGN KEY (utilisateur_id)
                    REFERENCES utilisateurs(id)
                    ON DELETE CASCADE
            )
        `, (err) => {
            if (err) {
                return reject(err);
            }

            console.log("Table des réinitialisations vérifiée !");
            resolve();
        });
    });
}
// Migration de la version des sessions utilisateur

async function migrerVersionSession(db) {

    const colonnes = await new Promise((resolve, reject) => {
        db.all("PRAGMA table_info(utilisateurs)", (err, resultat) => {
            if (err) return reject(err);
            resolve(resultat);
        });
    });

    const colonneExiste = colonnes.some(
        colonne => colonne.name === "version_session"
    );

    if (!colonneExiste) {

        await new Promise((resolve, reject) => {
            db.run(`
                ALTER TABLE utilisateurs
                ADD COLUMN version_session INTEGER NOT NULL DEFAULT 0
            `, (err) => {
                if (err) return reject(err);
                resolve();
            });
        });

        console.log("Colonne version_session ajoutée !");
    }

    console.log("Version des sessions vérifiée !");
}
// Migration des préférences de notification des missions

// Migration des préférences de notification des missions

async function migrerNotificationsMissions(db) {

    const colonnes = await new Promise((resolve, reject) => {
        db.all("PRAGMA table_info(utilisateurs)", (err, resultat) => {
            if (err) return reject(err);
            resolve(resultat);
        });
    });

    const migrations = [
        {
            nom: "notifications_missions",
            sql: `
                ALTER TABLE utilisateurs
                ADD COLUMN notifications_missions INTEGER
                NOT NULL DEFAULT 0
                CHECK (notifications_missions IN (0, 1))
            `
        },
        {
            nom: "jeton_desabonnement_hash",
            sql: `
                ALTER TABLE utilisateurs
                ADD COLUMN jeton_desabonnement_hash TEXT
            `
        }
    ];

    for (const migration of migrations) {

        const colonneExiste = colonnes.some(
            colonne => colonne.name === migration.nom
        );

        if (!colonneExiste) {

            await new Promise((resolve, reject) => {
                db.run(migration.sql, (err) => {
                    if (err) return reject(err);
                    resolve();
                });
            });

            console.log("Colonne ajoutée :", migration.nom);
        }
    }

    console.log("Préférences de notification vérifiées !");
}

function initialiserDatabase(db) {
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            db.run("PRAGMA foreign_keys = ON");
            db.get("PRAGMA foreign_keys", (err, resultat) => {
    if (err) {
        console.error("Erreur vérification SQLite :", err.message);
    } else {
        console.log(
            "Protection des clés étrangères SQLite :",
            resultat.foreign_keys === 1 ? "ACTIVÉE" : "DÉSACTIVÉE"
        );
    }
});

            db.run(`
                CREATE TABLE IF NOT EXISTS utilisateurs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    nom TEXT NOT NULL,
                    email TEXT NOT NULL UNIQUE,
                    mot_de_passe TEXT NOT NULL,
                    role TEXT NOT NULL
                        CHECK(role IN ('freelance', 'client'))
                )
            `, (err) => {
                if (err) {
                    return reject(err);
                }

              db.run(`
    CREATE TABLE IF NOT EXISTS projets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        titre TEXT NOT NULL,
        categorie TEXT NOT NULL,
        statut TEXT NOT NULL,
        description TEXT,
        budget REAL,
        client_id INTEGER NOT NULL,
        localisation TEXT,
        debut_mission TEXT,
        date_precise TEXT,
        type_donneur TEXT
            CHECK (type_donneur IN ('particulier', 'organisation')),
        nom_donneur TEXT,
telephone_donneur TEXT,
FOREIGN KEY (client_id) REFERENCES utilisateurs(id)
    )
`, (err) => {
    if (err) {
        return reject(err);
    }
        db.run(`
                        CREATE TABLE IF NOT EXISTS candidatures (
                            id INTEGER PRIMARY KEY AUTOINCREMENT,
                            projet_id INTEGER NOT NULL,
                            freelance_id INTEGER NOT NULL,
                            message TEXT NOT NULL,
                            statut TEXT NOT NULL DEFAULT 'En attente',
                            date_candidature DATETIME DEFAULT CURRENT_TIMESTAMP,
                            FOREIGN KEY (projet_id) REFERENCES projets(id),
                            FOREIGN KEY (freelance_id) REFERENCES utilisateurs(id)
                        )
                    `, (err) => {
                        if (err) {
                            return reject(err);
                        }

                        // Empêcher plusieurs candidatures
// du même freelance sur un même projet
db.run(`
    CREATE UNIQUE INDEX IF NOT EXISTS
    idx_candidatures_projet_freelance
    ON candidatures(projet_id, freelance_id)
`, (err) => {

    if (err) {
        return reject(err);
    }

    console.log("Index UNIQUE des candidatures vérifié !");

migrerTableProjets(db)
    .then(() => initialiserReinitialisations(db))
    .then(() => migrerVersionSession(db))
    .then(() => migrerNotificationsMissions(db))
    .then(() => {
        console.log("Tables SQLite initialisées !");
        resolve();
    })
    .catch(reject);
});
                    });
                });
            });
        });
    });
}

module.exports = initialiserDatabase;