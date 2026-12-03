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