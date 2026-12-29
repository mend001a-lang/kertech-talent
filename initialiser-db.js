// ==========================================
// RENDRE CLIENT_ID FACULTATIF
// ==========================================

async function migrerClientIdFacultatif(db) {

    const run = (sql, params = []) =>
        new Promise((resolve, reject) => {
            db.run(sql, params, err => {
                if (err) return reject(err);
                resolve();
            });
        });

    const all = (sql, params = []) =>
        new Promise((resolve, reject) => {
            db.all(sql, params, (err, rows) => {
                if (err) return reject(err);
                resolve(rows);
            });
        });

    const colonnes = await all("PRAGMA table_info(projets)");

    const clientId = colonnes.find(
        colonne => colonne.name === "client_id"
    );

    if (!clientId) {
        throw new Error("Colonne client_id introuvable.");
    }

    if (clientId.notnull === 0) {

        console.log("Client_id facultatif : déjà compatible.");

        return;
    }

    const [configuration] = await all("PRAGMA foreign_keys");

    let transactionActive = false;

    try {

        await run("PRAGMA foreign_keys = OFF");

        await run("BEGIN IMMEDIATE");

        transactionActive = true;

        const [structure] = await all(`
            SELECT sql FROM sqlite_master
            WHERE type = 'table' AND name = 'projets'
        `);

        const index = await all(`
            SELECT sql FROM sqlite_master
            WHERE type = 'index'
            AND tbl_name = 'projets'
            AND sql IS NOT NULL
        `);

       const dependances = await all(`
    SELECT type, name, sql
    FROM sqlite_master
    WHERE type IN ('trigger', 'view')
    AND LOWER(sql) LIKE '%projets%'
    AND sql IS NOT NULL
`);

console.log(
    "Dépendances sauvegardées pour la migration :",
    dependances.map(element => element.name)
);

// Mise de côté temporaire des déclencheurs et des vues concernés
for (const element of dependances) {

    const nom = element.name.replace(/"/g, '""');

    await run(
        `DROP ${element.type.toUpperCase()} "${nom}"`
    );
}
        const [sequence] = await all(`
            SELECT seq FROM sqlite_sequence
            WHERE name = 'projets'
        `);

        const nouvelleStructure = structure.sql
    .replace(
        /^CREATE TABLE\s+(?:IF NOT EXISTS\s+)?projets\s*\(/i,
        "CREATE TABLE projets_migration ("
    )
            .replace(
                /\bclient_id\s+INTEGER\s+NOT\s+NULL\b/i,
                "client_id INTEGER"
            );

        if (
            !nouvelleStructure.startsWith(
                "CREATE TABLE projets_migration ("
            ) ||
            /\bclient_id\s+INTEGER\s+NOT\s+NULL\b/i
                .test(nouvelleStructure)
        ) {
            throw new Error("Structure de migration incompatible.");
        }

        const nomsColonnes = colonnes.map(
            colonne => '"' +
                colonne.name.replace(/"/g, '""') + '"'
        ).join(", ");

        const [avant] = await all(
            "SELECT COUNT(*) AS total FROM projets"
        );

        await run(nouvelleStructure);

        await run(`
            INSERT INTO projets_migration (${nomsColonnes})
            SELECT ${nomsColonnes} FROM projets
        `);

        const [apres] = await all(
            "SELECT COUNT(*) AS total FROM projets_migration"
        );

        if (avant.total !== apres.total) {
            throw new Error("Nombre de missions incompatible.");
        }

        await run("DROP TABLE projets");

        await run(`
            ALTER TABLE projets_migration RENAME TO projets
        `);

        for (const element of index) {
            await run(element.sql);
        }
        // Restauration des déclencheurs et des vues
for (const element of dependances) {
    await run(element.sql);
}

console.log("Déclencheurs et vues restaurés.");

        if (sequence) {

            await run(`
                DELETE FROM sqlite_sequence
                WHERE name = 'projets'
            `);

            await run(`
                INSERT INTO sqlite_sequence (name, seq)
                VALUES ('projets', ?)
            `, [sequence.seq]);

        }

        const violations = await all(
            "PRAGMA foreign_key_check"
        );

        if (violations.length > 0) {
            throw new Error("Violation des clés étrangères.");
        }

        await run("COMMIT");

        transactionActive = false;

        console.log(
            "Migration client_id réussie :",
            apres.total,
            "missions conservées."
        );

    } catch (err) {

        if (transactionActive) {
            await run("ROLLBACK");
        }

        throw err;

    } finally {

        await run(
            configuration.foreign_keys === 1
                ? "PRAGMA foreign_keys = ON"
                : "PRAGMA foreign_keys = OFF"
        );

    }

}
async function migrerTableProjets(db) {

    await migrerClientIdFacultatif(db);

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
    },
    {
        nom: "publication_admin",
        sql: `ALTER TABLE projets
              ADD COLUMN publication_admin INTEGER NOT NULL DEFAULT 0
              CHECK (publication_admin IN (0, 1))`
    },
    {
        nom: "reference_autorisation",
        sql: `ALTER TABLE projets
              ADD COLUMN reference_autorisation TEXT` },    
       {
    nom: "date_autorisation",
    sql: `ALTER TABLE projets ADD COLUMN date_autorisation TEXT`
},
{
    nom: "email_donneur",
    sql: `ALTER TABLE projets ADD COLUMN email_donneur TEXT`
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

/* =====================================
   MIGRATION DE LA TABLE CANDIDATURES
===================================== */

async function migrerTableCandidatures(db) {

    const colonnes = await new Promise((resolve, reject) => {

        db.all("PRAGMA table_info(candidatures)", (err, resultat) => {

            if (err) return reject(err);

            resolve(resultat);
        });
    });

    const migrations = [
    {
        nom: "consentement_transmission",
        sql: `ALTER TABLE candidatures
              ADD COLUMN consentement_transmission
              INTEGER NOT NULL DEFAULT 0
              CHECK (consentement_transmission IN (0, 1))`
    },
    {
        nom: "date_consentement",
        sql: `ALTER TABLE candidatures
              ADD COLUMN date_consentement TEXT`
    },
    {
        nom: "message_refus",
        sql: `ALTER TABLE candidatures
              ADD COLUMN message_refus TEXT`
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

    console.log("Structure des candidatures vérifiée !");
}
// ==========================================
// HISTORIQUE DES CONSENTEMENTS
// ==========================================

async function initialiserHistoriqueConsentements(db) {

    await new Promise((resolve, reject) => {

        db.run(`
            CREATE TABLE IF NOT EXISTS historique_consentements (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                candidature_id INTEGER NOT NULL,
                freelance_id INTEGER NOT NULL,
                action TEXT NOT NULL
                    CHECK (action IN ('autorisation', 'retrait')),
                date_action TEXT NOT NULL
            )
        `, (err) => {

            if (err) {
                return reject(err);
            }

            resolve();

        });

    });
// Historiser le consentement lors d'une nouvelle candidature

await new Promise((resolve, reject) => {

    db.run(`
        CREATE TRIGGER IF NOT EXISTS
        trg_consentement_candidature_insert

        AFTER INSERT ON candidatures

        WHEN NEW.consentement_transmission = 1
        AND NEW.date_consentement IS NOT NULL
        AND EXISTS (
            SELECT 1
            FROM projets
            WHERE id = NEW.projet_id
            AND publication_admin = 1
            AND client_id IS NULL
        )

        BEGIN

            INSERT INTO historique_consentements (
                candidature_id,
                freelance_id,
                action,
                date_action
            )
            VALUES (
                NEW.id,
                NEW.freelance_id,
                'autorisation',
                NEW.date_consentement
            );

        END;
    `, (err) => {

        if (err) {
            return reject(err);
        }

        resolve();

    });

});
// Historiser les modifications du consentement

await new Promise((resolve, reject) => {

    db.run(`
        CREATE TRIGGER IF NOT EXISTS
        trg_consentement_candidature_update

        AFTER UPDATE OF consentement_transmission ON candidatures

        WHEN OLD.consentement_transmission
            IS NOT NEW.consentement_transmission

        AND EXISTS (
            SELECT 1
            FROM projets
            WHERE id = NEW.projet_id
            AND publication_admin = 1
            AND client_id IS NULL
        )

        BEGIN

            INSERT INTO historique_consentements (
                candidature_id,
                freelance_id,
                action,
                date_action
            )
            VALUES (
                NEW.id,
                NEW.freelance_id,

                CASE
                    WHEN NEW.consentement_transmission = 1
                        THEN 'autorisation'
                    ELSE 'retrait'
                END,

                CASE
                    WHEN NEW.consentement_transmission = 1
                        THEN NEW.date_consentement
                    ELSE strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
                END
            );

        END;
    `, (err) => {

        if (err) {
            return reject(err);
        }

        resolve();

    });

});

console.log("Trigger de modification du consentement prêt !");
console.log("Trigger de consentement initial prêt !");
    console.log("Table historique des consentements prête !");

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
            ADD COLUMN notifications_missions
            INTEGER NOT NULL DEFAULT 0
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
// ========================================
// INITIALISATION DE LA TABLE ENTREPRISES
// ========================================

function initialiserTableEntreprises(db) {

    return new Promise((resolve, reject) => {

        db.run(`
            CREATE TABLE IF NOT EXISTS entreprises (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                raison_sociale TEXT NOT NULL,
                rccm TEXT UNIQUE,
                ninea TEXT UNIQUE,
                email_professionnel TEXT,
                representant TEXT,

                existence_verifiee INTEGER NOT NULL DEFAULT 0
                    CHECK (existence_verifiee IN (0, 1)),

                representant_verifie INTEGER NOT NULL DEFAULT 0
                    CHECK (representant_verifie IN (0, 1)),

                contact_verifie INTEGER NOT NULL DEFAULT 0
                    CHECK (contact_verifie IN (0, 1)),

                verifiee INTEGER NOT NULL DEFAULT 0
                    CHECK (verifiee IN (0, 1)),

                reference_verification TEXT,
                date_verification TEXT,
                date_creation TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

                CHECK (
                    verifiee = 0 OR (
                        existence_verifiee = 1
                        AND representant_verifie = 1
                        AND contact_verifie = 1
                        AND date_verification IS NOT NULL
                        AND reference_verification IS NOT NULL
                    )
                )
            )
        `, (err) => {

            if (err) {
                return reject(err);
            }

            console.log("Table entreprises prête !");
            resolve();

        });

    });

}
// ========================================
// RATTACHEMENT DES ENTREPRISES
// ========================================

async function migrerRattachementsEntreprises(db) {

    const tables = ["utilisateurs", "projets"];

    for (const table of tables) {

        const colonnes = await new Promise((resolve, reject) => {

            db.all(`PRAGMA table_info(${table})`, (err, rows) => {

                if (err) return reject(err);

                resolve(rows);

            });

        });

        const colonneExiste = colonnes.some(
            colonne => colonne.name === "entreprise_id"
        );

        if (!colonneExiste) {

            await new Promise((resolve, reject) => {

                db.run(`
                    ALTER TABLE ${table}
                    ADD COLUMN entreprise_id INTEGER
                    REFERENCES entreprises(id)
                    ON DELETE RESTRICT
                `, (err) => {

                    if (err) return reject(err);

                    resolve();

                });

            });

            console.log(`Colonne entreprise_id ajoutée : ${table}`);

        } else {

            console.log(`Rattachement entreprise vérifié : ${table}`);

        }

    }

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
        client_id INTEGER,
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
        consentement_transmission INTEGER NOT NULL DEFAULT 0
            CHECK (consentement_transmission IN (0, 1)),
        date_consentement TEXT,
        message_refus TEXT,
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
    .then(() => migrerTableCandidatures(db))
    .then(() => initialiserHistoriqueConsentements(db))
    .then(() => initialiserReinitialisations(db))
    .then(() => migrerVersionSession(db))
    .then(() => migrerNotificationsMissions(db))
    .then(() => initialiserTableEntreprises(db))
    .then(() => migrerRattachementsEntreprises(db))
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
