
require("dotenv").config();

const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const initialiserDatabase = require("./initialiser-db");
const bcrypt = require("bcrypt");
const { rateLimit } = require("express-rate-limit");
const crypto = require("node:crypto");
const session = require("express-session");
const SQLiteStore = require("./sqlite-session-store");

const app = express();

if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}

// =====================================
// REDIRECTION VERS LE DOMAINE OFFICIEL
// =====================================

app.use((req, res, next) => {

    const ancienDomaine = "kertech-talent-1.onrender.com";

    if (
        process.env.NODE_ENV === "production" &&
        req.hostname === ancienDomaine &&
       (req.method === "GET" || req.method === "HEAD") &&
(req.get("Accept") || "").includes("text/html")
    ) {
        res.set("Cache-Control", "no-store");

       return res.redirect(
    301,
    "https://kertechtalent.com" + req.originalUrl
);
    }

    next();
});

// Servir uniquement les fichiers du dossier public
app.use(express.static("public"));

const cheminDB = process.env.DB_PATH || "./kertech.db";

const db = new sqlite3.Database(cheminDB, (err) => {
    if (err) {
        console.error("Erreur de connexion SQLite :", err.message);
    } else {
        console.log("Connexion SQLite réussie !");
    }
});

db.run("PRAGMA foreign_keys = ON", (err) => {
    if (err) {
        console.error("Erreur activation clés étrangères :", err.message);
        return;
    }

    db.get("PRAGMA foreign_keys;", (erreur, resultat) => {
        if (erreur) {
            console.error("Erreur vérification SQLite :", erreur.message);
        } else {
            console.log(
                "Clés étrangères réellement activées :",
                resultat.foreign_keys
            );
        }
    });
});

// Empêcher la mise en cache des réponses dynamiques
app.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});

const PORT = process.env.PORT || 3000;




// =====================================
// CONFIGURATION DU SERVEUR
// =====================================
// =====================================
// PROTECTION CSRF GLOBALE
// =====================================

app.use((req, res, next) => {

    const methodesSensibles = [
        "POST",
        "PUT",
        "PATCH",
        "DELETE"
    ];

    if (!methodesSensibles.includes(req.method)) {
        return next();
    }

    const origineAutorisee = process.env.APP_ORIGIN;
const origineRequete = req.get("Origin");

if (!origineAutorisee) {
    return res.status(500).json({
        erreur: "Configuration de sécurité manquante."
    });
}

const originesAutorisees = [
    origineAutorisee,
    "https://kertechtalent.com",
    "https://kertech-talent-1.onrender.com"
];

if (!originesAutorisees.includes(origineRequete)) {
    return res.status(403).json({
        erreur: "Origine non autorisée."
    });
}
    next();
});

app.use(express.json());

const dbSessions = new sqlite3.Database(
    require("node:path").join(
        process.env.SESSION_DB_DIR || "./",
        "kertech-sessions.db"
    )
);

const storeSessions = new SQLiteStore(dbSessions);

app.use(session({
    name: "kertech.sid",
   store: storeSessions,
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 24 * 60 * 60 * 1000
    }
}));
// =====================================
// VÉRIFICATION DES SESSIONS UTILISATEUR
// =====================================

app.use((req, res, next) => {

    if (!req.session.userId) {
        return next();
    }

    db.get(
        "SELECT version_session FROM utilisateurs WHERE id = ?",
        [req.session.userId],
        (err, utilisateur) => {

            if (err) {
                console.error("Erreur vérification session.");

                return res.status(500).json({
                    erreur: "Erreur interne du serveur."
                });
            }

            const versionSession = req.session.versionSession ?? 0;

            if (
                !utilisateur ||
                versionSession !== utilisateur.version_session
            ) {
                return req.session.destroy((err) => {

                    if (err) {
                        console.error("Erreur destruction session.");

                        return res.status(500).json({
                            erreur: "Erreur interne du serveur."
                        });
                    }

                    res.clearCookie("kertech.sid", {
                        path: "/"
                    });

                    return res.status(401).json({
                        erreur: "Votre session a expiré. Veuillez vous reconnecter."
                    });
                });
            }

            next();
        }
    );
});

// =====================================
// AUTHENTIFICATION ADMINISTRATEUR
// =====================================

const limiteurConnexionAdmin = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        erreur: "Trop de tentatives. Réessayez dans 15 minutes."
    }
});

app.post("/admin/connexion", limiteurConnexionAdmin, async (req, res) => {

    const { email, mot_de_passe } = req.body || {};

    const emailAdmin = process.env.ADMIN_EMAIL;
    const hashAdmin = process.env.ADMIN_PASSWORD_HASH;

    if (!emailAdmin || !hashAdmin) {
        return res.status(503).json({
            erreur: "Service administrateur indisponible."
        });
    }

    if (
        typeof email !== "string" ||
        typeof mot_de_passe !== "string" ||
        !email.trim() ||
        !mot_de_passe ||
        email.length > 254 ||
        Buffer.byteLength(mot_de_passe, "utf8") > 72
    ) {
        return res.status(400).json({
            erreur: "Identifiants invalides."
        });
    }

    try {

        const motDePasseValide = await bcrypt.compare(
            mot_de_passe,
            hashAdmin
        );

        if (
            email.trim().toLowerCase() !== emailAdmin.trim().toLowerCase() ||
            !motDePasseValide
        ) {
            return res.status(401).json({
                erreur: "Identifiants incorrects."
            });
        }

        req.session.regenerate((err) => {

            if (err) {
                return res.status(500).json({
                    erreur: "Impossible de créer la session."
                });
            }

            req.session.admin = true;

         req.session.adminExpireA = Date.now() + 60 * 60 * 1000;

            req.session.cookie.maxAge = 60 * 60 * 1000;

            req.session.save((err) => {

                if (err) {
                    return res.status(500).json({
                        erreur: "Impossible d'enregistrer la session."
                    });
                }

                return res.status(200).json({
                    message: "Connexion administrateur réussie."
                });

            });

        });

    } catch (err) {

        console.error("Erreur connexion administrateur :", err.message);

        return res.status(500).json({
            erreur: "Erreur interne du serveur."
        });
    }
});

// =====================================
// PROTECTION DES ROUTES ADMINISTRATEUR
// =====================================

function verifierAdmin(req, res, next) {

    if (
        !req.session ||
        req.session.admin !== true ||
        !Number.isFinite(req.session.adminExpireA) ||
        Date.now() >= req.session.adminExpireA
    ) {
        return res.status(401).json({
            erreur: "Authentification administrateur requise."
        });
    }

    next();
}

// =====================================
// VERIFICATION SESSION ADMINISTRATEUR
// =====================================

app.get("/admin/session", verifierAdmin, (req, res) => {

    return res.status(200).json({
        connecte: true,
        admin: true
    });
});

// =====================================
// DECONNEXION ADMINISTRATEUR
// =====================================

app.post("/admin/deconnexion", verifierAdmin, (req, res) => {

    req.session.destroy((err) => {

        if (err) {
            return res.status(500).json({
                erreur: "Impossible de se déconnecter."
            });
        }

        res.clearCookie("kertech.sid", {
            path: "/"
        });

        return res.status(200).json({
            message: "Déconnexion administrateur réussie."
        });
    });
});

// =====================================
// STATISTIQUES ADMINISTRATEUR
// =====================================

app.get("/admin/statistiques", verifierAdmin, (req, res) => {

    const sql = `
        SELECT

            (SELECT COUNT(*)
             FROM utilisateurs) AS totalUtilisateurs,

            (SELECT COUNT(*)
             FROM utilisateurs
             WHERE role = 'freelance') AS totalFreelances,

            (SELECT COUNT(*)
             FROM utilisateurs
             WHERE role = 'client') AS totalClients,

            (SELECT COUNT(*)
             FROM profils_freelances
             WHERE profil_public = 1) AS profilsPublics,

            (SELECT COUNT(*)
             FROM projets) AS totalMissions,

            (SELECT COUNT(*)
             FROM candidatures) AS totalCandidatures,

            (SELECT COUNT(*)
 FROM projets
 WHERE LOWER(TRIM(statut)) = 'en cours') AS missionsEnCours,

(SELECT COUNT(*)
 FROM projets
 WHERE LOWER(TRIM(statut)) = 'terminé') AS missionsTerminees
    `;

    db.get(sql, [], (err, statistiques) => {

        if (err) {

            console.error(
                "Erreur statistiques administrateur :",
                err.message
            );

            return res.status(500).json({
                erreur: "Impossible de récupérer les statistiques."
            });
        }

        return res.status(200).json(statistiques);
    });
});
   
/* =====================================
   DECONNEXION UTILISATEUR
===================================== */


app.post("/deconnexion", (req, res) => {

    
    req.session.destroy((err) => {
        if (err) {
            console.error("Erreur de déconnexion :", err);

            return res.status(500).json({
                erreur: "Impossible de se déconnecter."
            });
        }

        res.clearCookie("kertech.sid", {
            path: "/"
        });

        return res.status(200).json({
            message: "Déconnexion réussie !"
        });
    });
});


// =====================================
// TABLE DES CANDIDATURES
// =====================================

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
        console.error("Erreur table candidatures :", err.message);
    } else {
        console.log("Table candidatures prête !");
    }
});

// =====================================
// TABLE DES PROFILS FREELANCES
// =====================================

function initialiserProfilsFreelances() {

    return new Promise((resolve, reject) => {

        db.run(`
            CREATE TABLE IF NOT EXISTS profils_freelances (
                utilisateur_id INTEGER PRIMARY KEY,
                specialite TEXT NOT NULL,
                competences TEXT NOT NULL,
                presentation TEXT NOT NULL,
                localisation TEXT NOT NULL,
                telephone TEXT,

                portfolio TEXT,
                linkedin TEXT,
                github TEXT,
                email_professionnel TEXT,

                email_public INTEGER NOT NULL DEFAULT 0
                    CHECK (email_public IN (0, 1)),

                telephone_public INTEGER NOT NULL DEFAULT 0
                    CHECK (telephone_public IN (0, 1)),

                profil_public INTEGER NOT NULL DEFAULT 0
                    CHECK (profil_public IN (0, 1)),

                date_creation DATETIME DEFAULT CURRENT_TIMESTAMP,

                FOREIGN KEY (utilisateur_id)
                    REFERENCES utilisateurs(id)
                    ON DELETE CASCADE
            )
        `, (err) => {

            if (err) {
                console.error(
                    "Erreur table profils freelances :",
                    err.message
                );
                return reject(err);
            }

            db.all("PRAGMA table_info(profils_freelances)", (err, colonnes) => {

                if (err) {
                    console.error(
                        "Erreur vérification des colonnes :",
                        err.message
                    );
                    return reject(err);
                }

                const migrations = [
                    {
                        nom: "profil_public",
                        definition: "INTEGER NOT NULL DEFAULT 0 CHECK (profil_public IN (0, 1))"
                    },
                    {
                        nom: "portfolio",
                        definition: "TEXT"
                    },
                    {
                        nom: "linkedin",
                        definition: "TEXT"
                    },
                    {
                        nom: "github",
                        definition: "TEXT"
                    },
                    {
                        nom: "email_professionnel",
                        definition: "TEXT"
                    },
                    {
                        nom: "email_public",
                        definition: "INTEGER NOT NULL DEFAULT 0 CHECK (email_public IN (0, 1))"
                    },
                    {
                        nom: "telephone_public",
                        definition: "INTEGER NOT NULL DEFAULT 0 CHECK (telephone_public IN (0, 1))"
                    }
                ];

                const colonnesExistantes = new Set(
                    colonnes.map(colonne => colonne.name)
                );

                const migrationsNecessaires = migrations.filter(
                    migration => !colonnesExistantes.has(migration.nom)
                );

                function appliquerMigration(index = 0) {

                    if (index >= migrationsNecessaires.length) {
                        console.log("Table profils freelances V1.1 prête !");
                        return resolve();
                    }

                    const migration = migrationsNecessaires[index];

                    db.run(`
                        ALTER TABLE profils_freelances
                        ADD COLUMN ${migration.nom} ${migration.definition}
                    `, (err) => {

                        if (err) {
                            console.error(
                                "Erreur migration profils :",
                                err.message
                            );
                            return reject(err);
                        }

                        console.log(
                            "Colonne ajoutée :",
                            migration.nom
                        );

                        appliquerMigration(index + 1);
                    });
                }

                appliquerMigration();

            }); // Fermeture db.all

        }); // Fermeture db.run

    }); // Fermeture Promise

} // Fermeture initialiserProfilsFreelances

// =====================================
// MIGRATION DEVISE DES MISSIONS
// =====================================

function initialiserDeviseProjets() {

    return new Promise((resolve, reject) => {

        db.all("PRAGMA table_info(projets)", (err, colonnes) => {

            if (err) {
                return reject(err);
            }

            // Vérifier si la colonne devise existe déjà
            const deviseExiste = colonnes.some(
                colonne => colonne.name === "devise"
            );

            if (deviseExiste) {
                console.log("Colonne devise déjà présente !");
                return resolve();
            }

            // Ajouter la devise aux missions existantes
            db.run(`
                ALTER TABLE projets
                ADD COLUMN devise TEXT NOT NULL DEFAULT 'XOF'
                CHECK (devise IN ('XOF', 'EUR'))
            `, (err) => {

                if (err) {
                    console.error(
                        "Erreur migration devise :",
                        err.message
                    );
                    return reject(err);
                }

                console.log("Colonne devise ajoutée avec succès !");
                resolve();

            });

        });

    });

}
// =====================================
// ACCUEIL
// =====================================

app.get("/", (req, res) => {
    res.sendFile("index.html", {
        root: __dirname + "/public"
    });
});
// =====================================
// CONSULTER SES NOTIFICATIONS MISSIONS
// =====================================

app.get("/notifications-missions", (req, res) => {

    if (!req.session.userId) {
        return res.status(401).json({
            erreur: "Vous devez être connecté."
        });
    }

    db.get(
        `SELECT role, notifications_missions
         FROM utilisateurs
         WHERE id = ?`,
        [req.session.userId],
        (err, utilisateur) => {

            if (err) {
                return res.status(500).json({
                    erreur: "Impossible de récupérer vos préférences."
                });
            }

            if (!utilisateur || utilisateur.role !== "freelance") {
                return res.status(403).json({
                    erreur: "Accès réservé aux freelances."
                });
            }

            return res.status(200).json({
                notifications_missions: utilisateur.notifications_missions
            });
        }
    );
});
// =====================================
// MODIFIER SES NOTIFICATIONS MISSIONS
// =====================================
// Générer un jeton de désabonnement signé

function genererJetonDesabonnement(valeurAbonnement) {

    const secret = process.env.NOTIFICATIONS_SECRET;

    if (!secret) {
        throw new Error("Configuration des notifications manquante.");
    }

    return crypto
        .createHmac("sha256", secret)
        .update("ktt-desabonnement:" + valeurAbonnement)
        .digest("hex");
}
app.put("/notifications-missions", (req, res) => {

    if (!req.session.userId) {
        return res.status(401).json({
            erreur: "Vous devez être connecté."
        });
    }

    db.get(
        "SELECT role FROM utilisateurs WHERE id = ?",
        [req.session.userId],
        (err, utilisateur) => {

            if (err) {
                return res.status(500).json({
                    erreur: "Erreur de vérification du compte."
                });
            }

            if (!utilisateur || utilisateur.role !== "freelance") {
                return res.status(403).json({
                    erreur: "Accès réservé aux freelances."
                });
            }

            const { notifications_missions } = req.body || {};

            if (
                notifications_missions !== 0 &&
                notifications_missions !== 1
            ) {
                return res.status(400).json({
                    erreur: "Préférence de notification invalide."
                });
            }

            if (
                notifications_missions === 1 &&
                !process.env.NOTIFICATIONS_SECRET
            ) {
                return res.status(503).json({
                    erreur: "Service de notification temporairement indisponible."
                });
            }

            const valeurAbonnement = notifications_missions === 1
                ? crypto.randomBytes(32).toString("hex")
                : null;

            const sql = `
                UPDATE utilisateurs
                SET
                    jeton_desabonnement_hash = CASE
                        WHEN ? = 0 THEN NULL

                        WHEN notifications_missions = 1
                        AND jeton_desabonnement_hash IS NOT NULL
                        THEN jeton_desabonnement_hash

                        ELSE ?
                    END,

                    notifications_missions = ?

                WHERE id = ?
                AND role = 'freelance'
            `;

            db.run(
                sql,
                [
                    notifications_missions,
                    valeurAbonnement,
                    notifications_missions,
                    req.session.userId
                ],
                function (err) {

                    if (err) {
                        return res.status(500).json({
                            erreur: "Impossible de modifier vos préférences."
                        });
                    }

                    if (this.changes !== 1) {
                        return res.status(404).json({
                            erreur: "Compte introuvable."
                        });
                    }

                    return res.status(200).json({

                        message: notifications_missions === 1
                            ? "Notifications activées avec succès !"
                            : "Notifications désactivées avec succès !",

                        notifications_missions
                    });
                }
            );
        }
    );
});
// =====================================
// DÉSABONNEMENT DES NOTIFICATIONS
// =====================================

app.post("/notifications-missions/desabonnement", (req, res) => {

    const { valeurAbonnement, jeton } = req.body || {};

    // Vérification des données reçues
    if (
        typeof valeurAbonnement !== "string" ||
        typeof jeton !== "string" ||
        !/^[a-f0-9]{64}$/.test(valeurAbonnement) ||
        !/^[a-f0-9]{64}$/.test(jeton)
    ) {
        return res.status(400).json({
            erreur: "Lien de désabonnement invalide."
        });
    }

   // Vérification de la configuration
if (!process.env.NOTIFICATIONS_SECRET) {
    return res.status(503).json({
        erreur: "Service de notification temporairement indisponible."
    });
}

// Génération du jeton attendu
const jetonAttendu = genererJetonDesabonnement(valeurAbonnement);

    // Comparaison sécurisée des jetons
    const jetonValide = crypto.timingSafeEqual(
        Buffer.from(jeton, "hex"),
        Buffer.from(jetonAttendu, "hex")
    );

    if (!jetonValide) {
        return res.status(400).json({
            erreur: "Lien de désabonnement invalide."
        });
    }

    // Désactivation des notifications
    const sql = `
        UPDATE utilisateurs
        SET notifications_missions = 0,
            jeton_desabonnement_hash = NULL
        WHERE jeton_desabonnement_hash = ?
        AND role = 'freelance'
        AND notifications_missions = 1
    `;

    db.run(sql, [valeurAbonnement], function (err) {

        if (err) {
            console.error("Erreur désabonnement :", err);

            return res.status(500).json({
                erreur: "Impossible de désactiver les notifications."
            });
        }

        if (this.changes === 0) {
            return res.status(400).json({
                erreur: "Lien invalide ou déjà utilisé."
            });
        }

        return res.status(200).json({
            message: "Vous êtes désabonné des notifications de missions."
        });

    });

});
// =====================================
// CONSULTER SON PROFIL FREELANCE
// =====================================

app.get("/mon-profil", (req, res) => {

    if (!req.session.userId) {
        return res.status(401).json({
            erreur: "Vous devez être connecté."
        });
    }

    db.get(
        "SELECT role FROM utilisateurs WHERE id = ?",
        [req.session.userId],
        (err, utilisateur) => {

            if (err) {
                return res.status(500).json({
                    erreur: "Erreur de vérification du compte."
                });
            }

            if (!utilisateur || utilisateur.role !== "freelance") {
                return res.status(403).json({
                    erreur: "Accès réservé aux freelances."
                });
            }

   const sql = `
    SELECT
        specialite,
        competences,
        presentation,
        localisation,
        telephone,
        portfolio,
        linkedin,
        github,
        email_professionnel,
        email_public,
        telephone_public,
        profil_public
    FROM profils_freelances
    WHERE utilisateur_id = ?
`;

            db.get(
                sql,
                [req.session.userId],
                (err, profil) => {

                    if (err) {
                        return res.status(500).json({
                            erreur: "Impossible de récupérer le profil."
                        });
                    }

                    return res.status(200).json({
                        profil: profil || null
                    });
                }
            );
        }
    );
});


// =====================================
// CRÉER OU MODIFIER SON PROFIL FREELANCE
// =====================================

app.put("/mon-profil", (req, res) => {

    // 1. Vérifier la connexion
    if (!req.session.userId) {
        return res.status(401).json({
            erreur: "Vous devez être connecté."
        });
    }

    const utilisateurId = req.session.userId;

    // 2. Vérifier le rôle freelance
    db.get(
        "SELECT role FROM utilisateurs WHERE id = ?",
        [utilisateurId],
        (err, utilisateur) => {

            if (err) {
                return res.status(500).json({
                    erreur: "Erreur de vérification du compte."
                });
            }

            if (!utilisateur || utilisateur.role !== "freelance") {
                return res.status(403).json({
                    erreur: "Accès réservé aux freelances."
                });
            }
// Vérifier la compatibilité du formulaire V1.1
const champsV11 = [
    "portfolio",
    "linkedin",
    "github",
    "email_professionnel",
    "email_public",
    "telephone_public"
];

if (
    champsV11.some(
        champ => !Object.hasOwn(req.body || {}, champ)
    )
) {
    return res.status(400).json({
        erreur: "Veuillez actualiser la page avant de modifier votre profil."
    });
}
            // 3. Récupérer les informations
            const {
                specialite,
                competences,
                presentation,
                localisation,
                telephone = "",
                portfolio = "",
                linkedin = "",
                github = "",
                email_professionnel = "",
                email_public = 0,
                telephone_public = 0,
                profil_public = 0
            } = req.body || {};

            // 4. Vérifier les champs obligatoires
            if (
                typeof specialite !== "string" ||
                specialite.trim() === "" ||
                typeof competences !== "string" ||
                competences.trim() === "" ||
                typeof presentation !== "string" ||
                presentation.trim() === "" ||
                typeof localisation !== "string" ||
                localisation.trim() === ""
            ) {
                return res.status(400).json({
                    erreur: "Veuillez renseigner tous les champs obligatoires."
                });
            }

            // 5. Limiter la longueur des informations
            if (
                specialite.trim().length > 100 ||
                competences.trim().length > 500 ||
                presentation.trim().length > 1500 ||
                localisation.trim().length > 100
            ) {
                return res.status(400).json({
                    erreur: "Un ou plusieurs champs sont trop longs."
                });
            }

            // 6. Vérifier le téléphone facultatif
            if (
                typeof telephone !== "string" ||
                telephone.length > 30 ||
                (
                    telephone.trim() !== "" &&
                    !/^\+?[0-9]{7,15}$/.test(
                        telephone.replace(/\s/g, "")
                    )
                )
            ) {
                return res.status(400).json({
                    erreur: "Numéro de téléphone invalide."
                });
            }

            // 7. Vérifier les liens professionnels
            function lienValide(valeur, domaine = null) {

                if (
                    typeof valeur !== "string" ||
                    valeur.length > 500
                ) {
                    return false;
                }

                if (valeur.trim() === "") {
                    return true;
                }

                try {

                    const url = new URL(valeur.trim());

                    if (
                        url.protocol !== "https:" ||
                        url.username ||
                        url.password ||
                        url.port
                    ) {
                        return false;
                    }

                    if (domaine) {

                        const hote = url.hostname.toLowerCase();

                        if (
                            hote !== domaine &&
                            !hote.endsWith("." + domaine)
                        ) {
                            return false;
                        }
                    }

                    return true;

                } catch {
                    return false;
                }
            }

            if (!lienValide(portfolio)) {
                return res.status(400).json({
                    erreur: "Lien portfolio invalide. Utilisez une adresse HTTPS."
                });
            }

            if (!lienValide(linkedin, "linkedin.com")) {
                return res.status(400).json({
                    erreur: "Lien LinkedIn invalide."
                });
            }

            if (!lienValide(github, "github.com")) {
                return res.status(400).json({
                    erreur: "Lien GitHub invalide."
                });
            }

            // 8. Vérifier l'email professionnel
            if (
                typeof email_professionnel !== "string" ||
                email_professionnel.length > 254 ||
                (
                    email_professionnel.trim() !== "" &&
                    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
                        email_professionnel.trim()
                    )
                )
            ) {
                return res.status(400).json({
                    erreur: "Adresse email professionnelle invalide."
                });
            }

            // 9. Vérifier les autorisations de publication
            if (
                ![0, 1].includes(profil_public) ||
                ![0, 1].includes(email_public) ||
                ![0, 1].includes(telephone_public)
            ) {
                return res.status(400).json({
                    erreur: "Paramètres de visibilité invalides."
                });
            }

            // 10. Vérifier les coordonnées à publier
            if (
                email_public === 1 &&
                email_professionnel.trim() === ""
            ) {
                return res.status(400).json({
                    erreur: "Renseignez votre email professionnel avant de le rendre public."
                });
            }

            if (
                telephone_public === 1 &&
                telephone.trim() === ""
            ) {
                return res.status(400).json({
                    erreur: "Renseignez votre téléphone avant de le rendre public."
                });
            }

            // 11. Enregistrer ou modifier le profil
            const sql = `
                INSERT INTO profils_freelances (
                    utilisateur_id,
                    specialite,
                    competences,
                    presentation,
                    localisation,
                    telephone,
                    portfolio,
                    linkedin,
                    github,
                    email_professionnel,
                    email_public,
                    telephone_public,
                    profil_public
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)

                ON CONFLICT(utilisateur_id)
                DO UPDATE SET
                    specialite = excluded.specialite,
                    competences = excluded.competences,
                    presentation = excluded.presentation,
                    localisation = excluded.localisation,
                    telephone = excluded.telephone,
                    portfolio = excluded.portfolio,
                    linkedin = excluded.linkedin,
                    github = excluded.github,
                    email_professionnel = excluded.email_professionnel,
                    email_public = excluded.email_public,
                    telephone_public = excluded.telephone_public,
                    profil_public = excluded.profil_public
            `;

            db.run(
                sql,
                [
                    utilisateurId,
                    specialite.trim(),
                    competences.trim(),
                    presentation.trim(),
                    localisation.trim(),
                    telephone.replace(/\s/g, "") || null,
                    portfolio.trim() || null,
                    linkedin.trim() || null,
                    github.trim() || null,
                    email_professionnel.trim() || null,
                    email_public,
                    telephone_public,
                    profil_public
                ],
                function (err) {

                    if (err) {
                        console.error(
                            "Erreur enregistrement profil :",
                            err.message
                        );

                        return res.status(500).json({
                            erreur: "Impossible d'enregistrer le profil."
                        });
                    }

                    return res.status(200).json({
                        message: "Votre profil a bien été enregistré !"
                    });
                }
            );
        }
    );
});

// =====================================
// LISTE PUBLIQUE DES FREELANCES
// =====================================

app.get("/freelances", (req, res) => {

    res.set("Cache-Control", "no-store");

    const utilisateurId = req.session?.userId ?? null;
    const versionSession = req.session?.versionSession ?? 0;

    const sql = `
        WITH visiteur_autorise AS (
            SELECT id
            FROM utilisateurs
            WHERE id = ?
                AND role = 'client'
                AND version_session = ?
        )

        SELECT
            u.id,
            u.nom,
            p.specialite,
            p.competences,
            p.presentation,
            p.localisation,
            p.portfolio,
            p.linkedin,
            p.github,

            CASE
                WHEN p.email_public = 1
                    AND EXISTS (
                        SELECT 1 FROM visiteur_autorise
                    )
                THEN p.email_professionnel
                ELSE NULL
            END AS email_professionnel,

            CASE
                WHEN p.telephone_public = 1
                    AND EXISTS (
                        SELECT 1 FROM visiteur_autorise
                    )
                THEN p.telephone
                ELSE NULL
            END AS telephone

        FROM profils_freelances p

        INNER JOIN utilisateurs u
            ON p.utilisateur_id = u.id

        WHERE u.role = 'freelance'
            AND p.profil_public = 1

        ORDER BY u.nom ASC
    `;

    db.all(sql, [utilisateurId, versionSession], (err, freelances) => {

        if (err) {
            console.error(
                "Erreur récupération freelances :",
                err.message
            );

            return res.status(500).json({
                erreur: "Impossible de récupérer les freelances."
            });
        }

        return res.status(200).json(freelances);
    });
});
// =====================================
// INSCRIPTION
// =====================================

const limiteurInscription = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        erreur: "Trop de tentatives d'inscription. Réessayez dans une heure."
    }
});
const limiteurNouveauMotDePasse = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        erreur: "Trop de tentatives. Réessayez dans 15 minutes."
    }
});

// =====================================
// RÉINITIALISATION DU MOT DE PASSE
// =====================================

const limiteurReinitialisation = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        erreur: "Trop de demandes de réinitialisation. Réessayez dans 15 minutes."
    }
});

// =====================================
// NOTIFICATIONS ADMINISTRATEUR KTT
// =====================================

async function envoyerNotificationAdmin(sujet, message) {

    try {

        const apiKey = process.env.BREVO_API_KEY;
        const email = process.env.CONTACT_EMAIL;
        const nom = process.env.CONTACT_NAME || "KërTech Talent";

        if (!apiKey || !email) {
            console.warn("Notification KTT : configuration manquante.");
            return false;
        }

        const reponse = await fetch(
            "https://api.brevo.com/v3/smtp/email",
            {
                method: "POST",

                headers: {
                    "accept": "application/json",
                    "content-type": "application/json",
                    "api-key": apiKey
                },

                body: JSON.stringify({
                    sender: {
                        name: nom,
                        email: email
                    },

                    to: [
                        { email: email }
                    ],

                    subject: sujet,
                    textContent: message
                }),

                signal: AbortSignal.timeout(15000)
            }
        );

        if (!reponse.ok) {
            console.error(
                "Erreur notification KTT :",
                reponse.status
            );

            return false;
        }

        console.log("Notification KTT envoyée avec succès.");

        return true;

    } catch (err) {

        console.error("Erreur notification KTT :", err.message);

        return false;
    }
}

async function notifierFreelancesNouvelleMission(mission) {

    try {

        const origine = process.env.APP_ORIGIN;
        const secret = process.env.NOTIFICATIONS_SECRET;

        if (!origine || !secret) {
            console.warn("Configuration des notifications incomplète.");
            return;
        }

        const freelances = await new Promise((resolve, reject) => {

            db.all(
                `SELECT id, nom, email, jeton_desabonnement_hash
                 FROM utilisateurs
                 WHERE role = 'freelance'
                 AND notifications_missions = 1
                 AND jeton_desabonnement_hash IS NOT NULL`,
                [],
                (err, lignes) => {

                    if (err) {
                        return reject(err);
                    }

                    resolve(lignes);
                }
            );
        });

        let totalEnvoyes = 0;

        for (const freelance of freelances) {

            const valeurAbonnement =
                freelance.jeton_desabonnement_hash;

            if (!/^[a-f0-9]{64}$/.test(valeurAbonnement)) {
                continue;
            }

            // Vérifier que l'abonnement est toujours actif
            const abonnementActif = await new Promise((resolve, reject) => {

                db.get(
                    `SELECT id FROM utilisateurs
                     WHERE id = ?
                     AND role = 'freelance'
                     AND notifications_missions = 1
                     AND jeton_desabonnement_hash = ?`,
                    [freelance.id, valeurAbonnement],
                    (err, ligne) => {

                        if (err) {
                            return reject(err);
                        }

                        resolve(Boolean(ligne));
                    }
                );
            });

            if (!abonnementActif) {
                continue;
            }

            const jeton =
                genererJetonDesabonnement(valeurAbonnement);

            const lien = new URL(
                "/desabonnement.html",
                origine
            );

            lien.searchParams.set(
                "valeurAbonnement",
                valeurAbonnement
            );

            lien.searchParams.set("jeton", jeton);

            const envoiReussi = await envoyerEmailNouvelleMission(
                freelance,
                mission,
                lien.toString()
            );

            if (envoiReussi) {
                totalEnvoyes++;
            }
        }

        console.log(
            `Notifications missions envoyées : ${totalEnvoyes}/${freelances.length}`
        );

    } catch (err) {

        console.error(
            "Erreur lors des notifications freelances :",
            err.message
        );
    }
}

// =====================================
// ENVOI EMAIL DE BIENVENUE FREELANCE
// =====================================

async function envoyerEmailBienvenue(destinataire) {

    try {

        const apiKey = process.env.BREVO_API_KEY;
        const email = process.env.CONTACT_EMAIL;
        const nom = process.env.CONTACT_NAME || "KërTech Talent";
        const origine = process.env.APP_ORIGIN;

        if (!apiKey || !email || !origine) {

            console.warn(
                "Email de bienvenue : configuration incomplète."
            );

            return false;
        }

        const lienPlateforme = new URL("/", origine).toString();

        const message = `Bonjour ${destinataire.nom},

Bienvenue sur KërTech Talent !

Nous sommes heureux de vous accueillir au sein de notre
communauté de talents indépendants.

Pour profiter pleinement de la plateforme :

1. Complétez votre profil avec vos compétences et expériences.

2. Rendez votre profil public pour permettre aux donneurs
de missions de découvrir votre talent.

3. Activez les notifications depuis votre espace personnel
pour recevoir un email dès qu'une nouvelle mission est publiée.

Ces options restent entièrement facultatives.

Accédez à votre espace personnel :

${lienPlateforme}

Merci pour votre confiance et bienvenue dans cette aventure !

L'équipe KërTech Talent

Révéler les talents, créer des opportunités.`;

        const reponse = await fetch(
            "https://api.brevo.com/v3/smtp/email",
            {
                method: "POST",

                headers: {
                    "accept": "application/json",
                    "content-type": "application/json",
                    "api-key": apiKey
                },

                body: JSON.stringify({

                    sender: {
                        name: nom,
                        email: email
                    },

                    to: [
                        { email: destinataire.email }
                    ],

                    subject: "Bienvenue sur KërTech Talent !",

                    textContent: message,

                    tags: ["bienvenue-freelance"]

                }),

                signal: AbortSignal.timeout(15000)
            }
        );

        if (!reponse.ok) {

            console.error(
                "Erreur email de bienvenue :",
                reponse.status
            );

            return false;
        }

        console.log("Email de bienvenue accepté par Brevo.");

        return true;

    } catch (err) {

        console.error(
            "Erreur technique email de bienvenue."
        );

        return false;
    }
}
// =====================================
// ENVOI EMAIL NOUVELLE MISSION
// =====================================

async function envoyerEmailNouvelleMission(
    destinataire,
    mission,
    lienDesabonnement
) {

    try {

        const apiKey = process.env.BREVO_API_KEY;
        const email = process.env.CONTACT_EMAIL;
        const nom = process.env.CONTACT_NAME || "KërTech Talent";
        const origine = process.env.APP_ORIGIN;

        if (!apiKey || !email || !origine || !lienDesabonnement) {

            console.warn(
                "Notification mission : configuration incomplète."
            );

            return false;
        }

        const lienMissions = new URL(
            "/missions.html",
            origine
        ).toString();

       const budget = mission.budget == null
    ? "À discuter"
    : Number(mission.budget).toLocaleString("fr-FR") +
        (mission.devise === "EUR" ? " €" : " FCFA");

        const localisation =
            mission.localisation || "Non précisée";

        const message = `Bonjour ${destinataire.nom},

Une nouvelle mission vient d'être publiée sur KërTech Talent !

Titre : ${mission.titre}
Catégorie : ${mission.categorie}
Localisation : ${localisation}
Budget : ${budget}

Découvrez les missions disponibles :

${lienMissions}

À bientôt,

L'équipe KërTech Talent

----------------------------------------

Vous recevez cet email car vous avez activé les
notifications des nouvelles missions.

Pour vous désabonner :

${lienDesabonnement}`;

        const reponse = await fetch(
            "https://api.brevo.com/v3/smtp/email",
            {
                method: "POST",

                headers: {
                    "accept": "application/json",
                    "content-type": "application/json",
                    "api-key": apiKey
                },

                body: JSON.stringify({

                    sender: {
                        name: nom,
                        email: email
                    },

                    to: [
                        { email: destinataire.email }
                    ],

                    subject: "KTT - Nouvelle mission disponible",

                    textContent: message,

                    tags: ["nouvelle-mission"]

                }),

                signal: AbortSignal.timeout(15000)
            }
        );

        if (!reponse.ok) {

            console.error(
                "Erreur notification mission :",
                reponse.status
            );

            return false;
        }

        return true;

    } catch (err) {

        console.error(
            "Erreur technique notification mission."
        );

        return false;
    }
}

// Envoi du lien de réinitialisation du mot de passe

async function envoyerEmailReinitialisation(destinataire, lien) {

    try {

        const apiKey = process.env.BREVO_API_KEY;
        const email = process.env.CONTACT_EMAIL;
        const nom = process.env.CONTACT_NAME || "KërTech Talent";

        if (!apiKey || !email) {
            console.warn("Réinitialisation KTT : configuration manquante.");
            return false;
        }

        const message = `Bonjour,

Vous avez demandé la réinitialisation de votre mot de passe
sur KërTech Talent.

Pour définir un nouveau mot de passe, cliquez sur le lien suivant :

${lien}

Ce lien est valable pendant 30 minutes et ne peut être utilisé
qu'une seule fois.

Si vous n'êtes pas à l'origine de cette demande,
vous pouvez ignorer ce message.

À bientôt,

L'équipe KërTech Talent`;

        const reponse = await fetch(
            "https://api.brevo.com/v3/smtp/email",
            {
                method: "POST",

                headers: {
                    "accept": "application/json",
                    "content-type": "application/json",
                    "api-key": apiKey
                },

                body: JSON.stringify({
                    sender: {
                        name: nom,
                        email: email
                    },

                    to: [
                        { email: destinataire }
                    ],

                    subject: "KTT - Réinitialisation de votre mot de passe",

                    textContent: message,

                    tags: ["reinitialisation-mot-de-passe"]
                }),

                signal: AbortSignal.timeout(15000)
            }
        );

        if (!reponse.ok) {
            console.error(
                "Erreur email de réinitialisation :",
                reponse.status
            );

            return false;
        }

        console.log("Email de réinitialisation accepté par Brevo.");

        return true;

    } catch (err) {

        console.error("Erreur technique email de réinitialisation.");

        return false;
    }
}
// =====================================
// MOT DE PASSE OUBLIÉ
// =====================================

app.post("/mot-de-passe-oublie", limiteurReinitialisation, (req, res) => {

    const { email } = req.body || {};

    const emailValide = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
        typeof email !== "string" ||
        email.trim().length > 254 ||
        !emailValide.test(email.trim())
    ) {
        return res.status(400).json({
            erreur: "Veuillez renseigner une adresse email valide."
        });
    }

    const emailNormalise = email.trim().toLowerCase();

    const messageGenerique =
        "Si un compte correspond à cette adresse email, vous recevrez un lien de réinitialisation.";

    const origine = process.env.APP_ORIGIN;

    if (!origine) {
        console.error("Configuration APP_ORIGIN manquante.");

        return res.status(503).json({
            erreur: "Service temporairement indisponible."
        });
    }

    // Réponse identique pour tous les comptes
    res.status(200).json({
        message: messageGenerique
    });

    db.get(
        "SELECT id, email FROM utilisateurs WHERE email = ?",
        [emailNormalise],
        (err, utilisateur) => {

            if (err) {
                console.error("Erreur recherche réinitialisation.");
                return;
            }

            if (!utilisateur) {
                return;
            }

            // Génération du jeton secret
            const jeton = crypto.randomBytes(32).toString("hex");

            // Empreinte SHA-256 du jeton
            const jetonHash = crypto
                .createHash("sha256")
                .update(jeton)
                .digest("hex");

            const maintenant = Date.now();

            // Expiration dans 30 minutes
            const expiration = maintenant + 30 * 60 * 1000;

            // Délai minimum entre deux demandes pour un compte
            const seuilRenouvellement =
                maintenant + 29 * 60 * 1000;

            const sql = `
                INSERT INTO reinitialisations_mot_de_passe
                    (utilisateur_id, jeton_hash, expiration)
                VALUES (?, ?, ?)

                ON CONFLICT(utilisateur_id) DO UPDATE SET
                    jeton_hash = excluded.jeton_hash,
                    expiration = excluded.expiration

                WHERE reinitialisations_mot_de_passe.expiration <= ?
            `;

            db.run(
                sql,
                [
                    utilisateur.id,
                    jetonHash,
                    expiration,
                    seuilRenouvellement
                ],
                function (err) {

                    if (err) {
                        console.error("Erreur stockage du jeton.");
                        return;
                    }

                    if (this.changes === 0) {
                        return;
                    }

                    const lien = new URL(
                        "/reinitialiser-mot-de-passe.html",
                        origine
                    );

                    lien.hash = "jeton=" + jeton;

                    void envoyerEmailReinitialisation(
                        utilisateur.email,
                        lien.toString()
                    );
                }
            );
        }
    );
});
// =====================================
// RÉINITIALISER LE MOT DE PASSE
// =====================================

app.post(
    "/reinitialiser-mot-de-passe",
    limiteurNouveauMotDePasse,
    async (req, res) => {

        const { jeton, mot_de_passe } = req.body || {};

        // 1. Validation du jeton

        if (
            typeof jeton !== "string" ||
            !/^[a-f0-9]{64}$/.test(jeton)
        ) {
            return res.status(400).json({
                erreur: "Lien de réinitialisation invalide ou expiré."
            });
        }

        // 2. Validation du nouveau mot de passe

        if (
            typeof mot_de_passe !== "string" ||
            mot_de_passe.trim() === "" ||
            mot_de_passe.length < 12
        ) {
            return res.status(400).json({
                erreur: "Le mot de passe doit contenir au moins 12 caractères."
            });
        }

        if (Buffer.byteLength(mot_de_passe, "utf8") > 72) {
            return res.status(400).json({
                erreur: "Le mot de passe ne doit pas dépasser 72 octets."
            });
        }

        let dbTransaction = null;
        let transactionActive = false;

        try {

            // 3. Calcul de l'empreinte du jeton

            const jetonHash = crypto
                .createHash("sha256")
                .update(jeton)
                .digest("hex");

            // 4. Vérification préliminaire du jeton

            const jetonValide = await new Promise((resolve, reject) => {
                db.get(
                    `SELECT utilisateur_id
                     FROM reinitialisations_mot_de_passe
                     WHERE jeton_hash = ?
                     AND expiration > ?`,
                    [jetonHash, Date.now()],
                    (err, resultat) => {
                        if (err) return reject(err);
                        resolve(resultat);
                    }
                );
            });

            if (!jetonValide) {
                return res.status(400).json({
                    erreur: "Lien de réinitialisation invalide ou expiré."
                });
            }

            // 5. Hachage du nouveau mot de passe

            const motDePasseHash = await bcrypt.hash(
                mot_de_passe,
                12
            );

            // 6. Ouverture d'une connexion dédiée

            await new Promise((resolve, reject) => {
                dbTransaction = new sqlite3.Database(
                    cheminDB,
                    sqlite3.OPEN_READWRITE,
                    (err) => {
                        if (err) {
                            dbTransaction = null;
                            return reject(err);
                        }

                        resolve();
                    }
                );
            });

            dbTransaction.configure("busyTimeout", 5000);

            const executer = (sql, parametres = []) => {
                return new Promise((resolve, reject) => {
                    dbTransaction.run(
                        sql,
                        parametres,
                        function (err) {
                            if (err) return reject(err);
                            resolve(this.changes);
                        }
                    );
                });
            };

            // 7. Démarrage de la transaction

            await executer("PRAGMA foreign_keys = ON");
            await executer("BEGIN IMMEDIATE TRANSACTION");

            transactionActive = true;

            // 8. Modification du mot de passe
            // et invalidation des anciennes sessions

            const modifications = await executer(
                `UPDATE utilisateurs
                 SET mot_de_passe = ?,
                     version_session = version_session + 1
                 WHERE id = (
                     SELECT utilisateur_id
                     FROM reinitialisations_mot_de_passe
                     WHERE jeton_hash = ?
                     AND expiration > ?
                 )`,
                [motDePasseHash, jetonHash, Date.now()]
            );

            if (modifications !== 1) {

                await executer("ROLLBACK");
                transactionActive = false;

                return res.status(400).json({
                    erreur: "Lien de réinitialisation invalide ou expiré."
                });
            }

            // 9. Suppression du jeton utilisé

            const suppressions = await executer(
                `DELETE FROM reinitialisations_mot_de_passe
                 WHERE jeton_hash = ?`,
                [jetonHash]
            );

            if (suppressions !== 1) {
                throw new Error("Consommation du jeton impossible.");
            }

            // 10. Validation définitive

            await executer("COMMIT");
            transactionActive = false;

            return res.status(200).json({
                message: "Votre mot de passe a été réinitialisé avec succès. Vous pouvez maintenant vous connecter."
            });

        } catch (err) {

            if (dbTransaction && transactionActive) {

                await new Promise((resolve) => {
                    dbTransaction.run("ROLLBACK", (erreur) => {
                        if (erreur) {
                            console.error("Erreur annulation transaction.");
                        }

                        resolve();
                    });
                });
            }

            console.error("Erreur réinitialisation du mot de passe.");

            return res.status(500).json({
                erreur: "Impossible de réinitialiser le mot de passe. Veuillez réessayer."
            });

        } finally {

            if (dbTransaction) {
                dbTransaction.close((err) => {
                    if (err) {
                        console.error("Erreur fermeture connexion dédiée.");
                    }
                });
            }
        }
    }
);
app.post("/inscription", limiteurInscription, async (req, res) => {
    const { nom, email, mot_de_passe, role } = req.body || {};

    if (
        typeof nom !== "string" || nom.trim() === "" ||
        typeof email !== "string" || email.trim() === "" ||
        typeof mot_de_passe !== "string" || mot_de_passe.trim() === "" ||
        typeof role !== "string" || role.trim() === ""
    ) {
        return res.status(400).json({
            erreur: "Tous les champs sont obligatoires."
        });
    }

    if (role !== "freelance" && role !== "client") {
        return res.status(400).json({
            erreur: "Le rôle doit être freelance ou client."
        });
    }

   const emailValide = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailValide.test(email.trim())) {
        return res.status(400).json({
            erreur: "Adresse email invalide."
        });
    }

    if (mot_de_passe.length < 12) {
        return res.status(400).json({
            erreur: "Le mot de passe doit contenir au moins 12 caractères."
        });
    }
    if (Buffer.byteLength(mot_de_passe, "utf8") > 72) {
    return res.status(400).json({
        erreur: "Le mot de passe ne doit pas dépasser 72 octets."
    });
}

    try {
        const motDePasseHash = await bcrypt.hash(mot_de_passe, 12);

        const sql = `
            INSERT INTO utilisateurs
            (nom, email, mot_de_passe, role)
            VALUES (?, ?, ?, ?)
        `;

        db.run(
            sql,
            [
                nom.trim(),
                email.trim().toLowerCase(),
                motDePasseHash,
                role
            ],
            function (err) {
                if (err) {
                    console.error(err.message);

                   if (err.code === "SQLITE_CONSTRAINT") {
    return res.status(409).json({
        erreur: "Impossible de créer votre compte. Vérifiez vos informations. Si vous possédez déjà un compte, essayez de vous connecter."
    });
}

                    return res.status(500).json({
                        erreur: "Erreur lors de la création du compte."
                    });
                }

               const utilisateurId = this.lastID;

const typeProfil = role === "freelance"
    ? "Freelance"
    : "Donneur de missions";

res.status(201).json({
    message: "Compte créé avec succès !",
    id: utilisateurId
});

void envoyerNotificationAdmin(
    "🎉 KTT - Nouvelle inscription",
    `Un nouvel utilisateur vient de rejoindre KërTech Talent.

Identifiant : ${utilisateurId}
Type de profil : ${typeProfil}
Date : ${new Date().toISOString()}

KërTech Talent - Notification automatique`
);

// Envoyer un email de bienvenue uniquement aux freelances
if (role === "freelance") {

    void envoyerEmailBienvenue({
        nom: nom.trim(),
        email: email.trim().toLowerCase()
    });

}

return;
            }
        );
    } catch (err) {
        console.error("Erreur inscription :", err.message);

        return res.status(500).json({
            erreur: "Erreur interne lors de l'inscription."
        });
    }
});


// =====================================
// LIMITATION DES TENTATIVES DE CONNEXION
// =====================================

const limiteurConnexion = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        erreur: "Trop de tentatives de connexion. Réessayez dans 15 minutes."
    }
});

// =====================================
// CONNEXION
// =====================================

app.post("/connexion", limiteurConnexion, (req, res) => {
    const { email, mot_de_passe } = req.body || {};

    if (
        typeof email !== "string" || email.trim() === "" ||
        typeof mot_de_passe !== "string" || mot_de_passe === ""
    ) {
        return res.status(400).json({
            erreur: "Email et mot de passe obligatoires."
        });
    }
if (Buffer.byteLength(mot_de_passe, "utf8") > 72) {
    return res.status(400).json({
        erreur: "Le mot de passe ne doit pas dépasser 72 octets."
    });
}
 const sql = `
    SELECT id, nom, role, mot_de_passe, version_session
    FROM utilisateurs
    WHERE email = ?
`;

    db.get(
        sql,
        [email.trim().toLowerCase()],
        async (err, utilisateur) => {
            if (err) {
                console.error("Erreur SQLite :", err.message);

                return res.status(500).json({
                    erreur: "Erreur interne du serveur."
                });
            }

            if (!utilisateur) {
                return res.status(401).json({
                    erreur: "Email ou mot de passe incorrect."
                });
            }

            let motDePasseValide;

            try {
                motDePasseValide = await bcrypt.compare(
                    mot_de_passe,
                    utilisateur.mot_de_passe
                );
            } catch (err) {
                console.error("Erreur bcrypt :", err.message);

                return res.status(500).json({
                    erreur: "Erreur interne du serveur."
                });
            }

            if (!motDePasseValide) {
                return res.status(401).json({
                    erreur: "Email ou mot de passe incorrect."
                });
            }

            req.session.regenerate((err) => {
                if (err) {
                    console.error("Erreur session :", err.message);

                    return res.status(500).json({
                        erreur: "Impossible de créer la session."
                    });
                }

                req.session.userId = utilisateur.id;
req.session.versionSession = utilisateur.version_session;

                req.session.save((err) => {
                    if (err) {
                        console.error("Erreur sauvegarde session :", err.message);

                        return res.status(500).json({
                            erreur: "Impossible d'enregistrer la session."
                        });
                    }

                    return res.status(200).json({
                        message: "Connexion réussie !",
                        utilisateur: {
                            id: utilisateur.id,
                            nom: utilisateur.nom,
                            role: utilisateur.role
                        }
                    });
                });
            });
        }
    );
});

// =====================================
// VÉRIFIER LA SESSION
// =====================================

app.get("/session", (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({
            connecte: false,
            message: "Aucun utilisateur connecté."
        });
    }

    const sql = `
        SELECT id, nom, role
        FROM utilisateurs
        WHERE id = ?
    `;

    db.get(sql, [req.session.userId], (err, utilisateur) => {
        if (err) {
            console.error("Erreur SQLite :", err.message);

            return res.status(500).json({
                erreur: "Erreur interne du serveur."
            });
        }

        if (!utilisateur) {
            return res.status(401).json({
                connecte: false,
                message: "Utilisateur introuvable."
            });
        }

        return res.status(200).json({
            connecte: true,
            message: "Utilisateur connecté.",
            utilisateur: {
                id: utilisateur.id,
                nom: utilisateur.nom,
                role: utilisateur.role
            }
        });
    });
});


// =====================================
// LISTE DES PROJETS
// =====================================

app.get("/projets", (req, res) => {

    const sql = `
        SELECT
            p.id,
            p.titre,
            p.description,
            p.budget,
            p.devise,
            p.categorie,
            p.statut,
            p.client_id,
            p.localisation,
            p.debut_mission,
            p.date_precise,
            p.type_donneur,
            p.nom_donneur,
            (
                SELECT COUNT(*)
                FROM candidatures AS c
                WHERE c.projet_id = p.id
            ) AS candidatures
        FROM projets AS p
    `;

    db.all(sql, (err, projets) => {

        if (err) {
            console.error("Erreur projets :", err.message);

            return res.status(500).json({
                erreur: "Impossible de récupérer les projets."
            });
        }

        return res.status(200).json(projets);
    });
});
// =====================================
// PUBLIER UN PROJET (CLIENT)
// =====================================
// ==================================================
// FORMULAIRE DE CONTACT KTT
// ==================================================

const limiteurContact = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        erreur: "Trop de tentatives. Réessayez dans une heure."
    }
});

app.post("/contact", limiteurContact, async (req, res) => {

    const { nom, email, message } = req.body || {};

    // Vérifier les types des données
    if (
        typeof nom !== "string" ||
        typeof email !== "string" ||
        typeof message !== "string"
    ) {
        return res.status(400).json({
            erreur: "Veuillez renseigner tous les champs."
        });
    }

    const nomContact = nom.trim();
    const emailContact = email.trim();
    const messageContact = message.trim();

    // Vérifier le nom
    if (!nomContact || nomContact.length > 100) {
        return res.status(400).json({
            erreur: "Veuillez saisir un nom valide."
        });
    }

    // Vérifier l'adresse email
    const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
        emailContact.length > 254 ||
        !regexEmail.test(emailContact)
    ) {
        return res.status(400).json({
            erreur: "Veuillez saisir une adresse email valide."
        });
    }

    // Vérifier le message
    if (!messageContact || messageContact.length > 3000) {
        return res.status(400).json({
            erreur: "Votre message doit contenir entre 1 et 3000 caractères."
        });
    }

    // Vérifier la configuration Brevo
    if (
        !process.env.BREVO_API_KEY ||
        !process.env.CONTACT_EMAIL ||
        !process.env.CONTACT_NAME
    ) {
        return res.status(503).json({
            erreur: "Le service de contact est temporairement indisponible."
        });
    }

    try {

        const reponse = await fetch(
            "https://api.brevo.com/v3/smtp/email",
            {
                method: "POST",
                headers: {
                    "accept": "application/json",
                    "content-type": "application/json",
                    "api-key": process.env.BREVO_API_KEY
                },
                body: JSON.stringify({
                    sender: {
                        name: process.env.CONTACT_NAME,
                        email: process.env.CONTACT_EMAIL
                    },
                    to: [
                        {
                            email: process.env.CONTACT_EMAIL
                        }
                    ],
                    replyTo: {
                        email: emailContact
                    },
                    subject: "Nouveau message de contact KTT",
                    textContent:
                        `Nom : ${nomContact}\n` +
                        `Email : ${emailContact}\n\n` +
                        `Message :\n${messageContact}`
                }),
                signal: AbortSignal.timeout(15000)
            }
        );

        if (!reponse.ok) {
            console.error(
                "Erreur Brevo :",
                reponse.status
            );

            return res.status(502).json({
                erreur: "Impossible d'envoyer votre message actuellement."
            });
        }

        return res.status(200).json({
            message: "Votre message a bien été envoyé !"
        });

    } catch (erreur) {

        console.error("Échec du service de contact.");

        return res.status(503).json({
            erreur: "Le service de contact est temporairement indisponible."
        });
    }
});

const limiteurPublication = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        erreur: "Trop de tentatives de publication. Réessayez dans une heure."
    }
});


app.post("/projets", limiteurPublication, (req, res) => {

    // 1. Vérifier la connexion
    if (!req.session.userId) {
        return res.status(401).json({
            erreur: "Vous devez être connecté pour publier un projet."
        });
    }

    // 2. Vérifier le rôle client
    db.get(
        "SELECT role FROM utilisateurs WHERE id = ?",
        [req.session.userId],
        (err, utilisateur) => {

            if (err) {
                console.error("Erreur utilisateur :", err.message);

                return res.status(500).json({
                    erreur: "Erreur de vérification du compte."
                });
            }

            if (!utilisateur || utilisateur.role !== "client") {
                return res.status(403).json({
                    erreur: "Seuls les clients peuvent publier un projet."
                });
            }

            // 3. Récupérer les informations du projet
           // 3. Récupérer les informations du projet
// 3. Récupérer les informations du projet
const {
    titre,
    description,
    budget,
    devise = "XOF",
    categorie,
    localisation,
    debutMission,
    datePrecise,
    type_donneur,
    nom_donneur,
    telephone_donneur
} = req.body || {};
            // 4. Valider les champs obligatoires
            if (
                typeof titre !== "string" ||
                titre.trim() === "" ||
                typeof description !== "string" ||
                description.trim() === ""
            ) {
                return res.status(400).json({
                    erreur: "Le titre et la description sont obligatoires."
                });
            }

            // Vérifier le type de donneur de mission
const typesDonneursAutorises = [
    "particulier",
    "organisation"
];

if (!typesDonneursAutorises.includes(type_donneur)) {
    return res.status(400).json({
        erreur: "Veuillez choisir un type de donneur de mission valide."
    });
}

// Vérifier le nom du donneur de mission
if (
    typeof nom_donneur !== "string" ||
    nom_donneur.trim() === "" ||
    nom_donneur.trim().length > 150
) {
    return res.status(400).json({
        erreur: "Veuillez renseigner un nom valide de 150 caractères maximum."
    });
}
// Validation du téléphone facultatif
let telephoneDonneurNormalise = null;

if (
    telephone_donneur !== undefined &&
    telephone_donneur !== null
) {
    if (typeof telephone_donneur !== "string") {
        return res.status(400).json({
            erreur: "Numéro de téléphone invalide."
        });
    }

    const telephone = telephone_donneur.trim();

    if (telephone !== "") {

        const formatValide = /^\+?[0-9\s().-]+$/.test(telephone);

        const numeroNormalise = telephone.replace(/[\s().-]/g, "");

        if (
            !formatValide ||
            !/^\+?[0-9]{7,15}$/.test(numeroNormalise)
        ) {
            return res.status(400).json({
                erreur: "Veuillez renseigner un numéro de téléphone valide."
            });
        }

        telephoneDonneurNormalise = numeroNormalise;
    }
}
// Vérifier la devise du budget
const devisesAutorisees = ["XOF", "EUR"];

if (!devisesAutorisees.includes(devise)) {
    return res.status(400).json({
        erreur: "Veuillez choisir une devise valide."
    });
}

// Vérifier le budget facultatif
let budgetNombre = null;

const budgetNonRenseigne =
    budget === null ||
    budget === undefined ||
    (typeof budget === "string" && budget.trim() === "");

if (!budgetNonRenseigne) {

    // Accepter uniquement un nombre ou une chaîne numérique
    if (
        typeof budget !== "number" &&
        typeof budget !== "string"
    ) {
        return res.status(400).json({
            erreur: "Veuillez saisir un budget valide."
        });
    }

    budgetNombre = Number(budget);

    if (
        !Number.isFinite(budgetNombre) ||
        budgetNombre < 1
    ) {
        return res.status(400).json({
            erreur: "Veuillez saisir un budget valide."
        });
    }
}

// =====================================
// CATÉGORIES AUTORISÉES KËRTECH TALENT
// =====================================

const categoriesAutorisees = [
    "Développement web",
    "Développement mobile",
    "Graphisme",
    "Rédaction",
    "Marketing digital",
    "Community management",
    "Montage vidéo",
    "Photographie",
    "Traduction",
    "Comptabilité",
    "Assistance administrative",
    "Support informatique",
    "Cybersécurité",
    "Data et intelligence artificielle",
    "UX/UI design",
    "Illustration",
    "Administration systèmes et réseaux",
    "Référencement SEO",
    "Communication",
    "Correction et transcription",
    "Production audiovisuelle",
    "Ressources humaines",
    "Commerce et vente",
    "Conseil et consulting",
    "Gestion de projet",
    "Formation et coaching",
    "Soutien scolaire",
    "Architecture et ingénierie",
    "Événementiel",
    "Maintenance et installation",
    "Transport et logistique",
    "Artisanat",
    "Mode et textile",
    "Autre"
];
// =====================================
// DIAGNOSTIC CATÉGORIE
// =====================================

console.log("Catégorie reçue :", JSON.stringify(categorie));
console.log("Type :", typeof categorie);
console.log(
    "Catégorie autorisée :",
    categoriesAutorisees.includes(categorie)
);
if (
    typeof categorie !== "string" ||
    !categoriesAutorisees.includes(categorie)
) {
    return res.status(400).json({
        erreur: "Veuillez choisir une catégorie valide."
    });
}

// =====================================
// VALIDATION DE LA DATE DE DÉBUT
// =====================================

const debutsAutorises = [
    "",
    "Dès que possible",
    "À une date précise",
    "À définir avec le freelance"
];

if (
    typeof debutMission !== "string" ||
    !debutsAutorises.includes(debutMission)
) {
    return res.status(400).json({
        erreur: "Veuillez choisir un début de mission valide."
    });
}

if (debutMission === "À une date précise") {

    const dateValide =
        typeof datePrecise === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(datePrecise) &&
        !Number.isNaN(Date.parse(datePrecise)) &&
        new Date(datePrecise).toISOString().slice(0, 10) === datePrecise;

    if (!dateValide) {
        return res.status(400).json({
            erreur: "Veuillez saisir une date de début valide."
        });
    }
}

           // 5. Enregistrer le projet avec son propriétaire
db.run(
    `INSERT INTO projets
     (
         titre,
         description,
         budget,
         devise,
         categorie,
         statut,
         client_id,
         localisation,
         debut_mission,
         date_precise,
         type_donneur,
         nom_donneur,
         telephone_donneur
     )
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
    titre.trim(),
    description.trim(),
    budgetNombre,
    devise,
    categorie ?? null,
    "ouvert",
    req.session.userId,
    typeof localisation === "string"
        ? localisation.trim()
        : null,
    debutMission || null,
    debutMission === "À une date précise"
        ? datePrecise
        : null,
    type_donneur,
    nom_donneur.trim(),
    telephoneDonneurNormalise
],
    function (err) {

        if (err) {
            console.error("Erreur publication :", err.message);

            return res.status(500).json({
                erreur: "Erreur lors de la création du projet."
            });
        }

                const projetId = this.lastID;

       const budgetNotification = budgetNombre === null
    ? "À discuter"
    : budgetNombre.toLocaleString("fr-FR") +
        (devise === "EUR" ? " €" : " FCFA");

        res.status(201).json({
            message: "Projet créé avec succès !",
            id: projetId
        });

        void envoyerNotificationAdmin(
            "💼 KTT - Nouvelle mission publiée",
            `Une nouvelle mission vient d'être publiée sur KërTech Talent.

Identifiant : ${projetId}
Titre : ${titre.trim()}
Catégorie : ${categorie}
Budget : ${budgetNotification}
Date : ${new Date().toISOString()}

KërTech Talent - Notification automatique`
        );

        // Notifier les freelances abonnés
        void notifierFreelancesNouvelleMission({

            id: projetId,

            titre: titre.trim(),

            categorie: categorie ?? "Non précisée",

            budget: budgetNombre,
            devise: devise,

            localisation: typeof localisation === "string"
                ? localisation.trim()
                : null

        });

        return;
    }
);
        }
    );
});


// =====================================
// ENVOYER UNE CANDIDATURE (FREELANCE)
// =====================================
const limiteurCandidatures = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        erreur: "Trop de tentatives de candidature. Réessayez dans une heure."
    }
});


app.post("/candidatures", limiteurCandidatures, (req, res) => {

    // 1. Vérifier la connexion
    if (!req.session.userId) {
        return res.status(401).json({
            erreur: "Vous devez être connecté pour postuler."
        });
    }

    // 2. Vérifier le rôle freelance
    db.get(
        "SELECT role FROM utilisateurs WHERE id = ?",
        [req.session.userId],
        (err, utilisateur) => {

            if (err) {
                console.error("Erreur utilisateur :", err.message);

                return res.status(500).json({
                    erreur: "Erreur de vérification du compte."
                });
            }

            if (!utilisateur || utilisateur.role !== "freelance") {
                return res.status(403).json({
                    erreur: "Seuls les freelances peuvent postuler."
                });
            }

            // 3. Récupérer et valider les données
            const { projet_id, message } = req.body || {};

            if (
                !Number.isSafeInteger(projet_id) ||
                projet_id <= 0 ||
                typeof message !== "string" ||
                message.trim() === ""
            ) {
                return res.status(400).json({
                    erreur: "Projet ou message invalide."
                });
            }

            // 4. Vérifier que le projet est ouvert
            db.get(
                "SELECT id, statut FROM projets WHERE id = ?",
                [projet_id],
                (err, projet) => {

                    if (err) {
                        console.error("Erreur projet :", err.message);

                        return res.status(500).json({
                            erreur: "Erreur de vérification du projet."
                        });
                    }

                    console.log("Vérification du projet :", {
                        autorise: Boolean(projet)
                    });

                    if (!projet) {
                        return res.status(404).json({
                            erreur: "Projet introuvable."
                        });
                    }

                    if (
                        typeof projet.statut !== "string" ||
                        projet.statut.toLowerCase() !== "ouvert"
                    ) {
                        return res.status(403).json({
                            erreur: "Ce projet n'accepte plus de candidatures."
                        });
                    }

                    // 5. Vérifier si le freelance a déjà postulé
                    db.get(
                        `SELECT id FROM candidatures
                         WHERE projet_id = ? AND freelance_id = ?
                         LIMIT 1`,
                        [projet_id, req.session.userId],
                        (err, candidatureExistante) => {

                            if (err) {
                                console.error(
                                    "Erreur vérification candidature :",
                                    err.message
                                );

                                return res.status(500).json({
                                    erreur: "Erreur lors de la vérification de la candidature."
                                });
                            }

                            if (candidatureExistante) {
                                return res.status(409).json({
                                    erreur: "Vous avez déjà postulé à ce projet."
                                });
                            }

                            // 6. Enregistrer la candidature
                            db.run(
                                `INSERT INTO candidatures
                                 (projet_id, freelance_id, message, statut)
                                 VALUES (?, ?, ?, ?)`,
                                [
                                    projet_id,
                                    req.session.userId,
                                    message.trim(),
                                    "En attente"
                                ],
                                function (err) {

                                    if (err) {
                                        console.error(
                                            "Erreur candidature :",
                                            err.message
                                        );

                                        return res.status(500).json({
                                            erreur: "Impossible d'enregistrer la candidature."
                                        });
                                    }

                                    return res.status(201).json({
                                        message: "Candidature envoyée avec succès !",
                                        id: this.lastID
                                    });
                                }
                            );
                        }
                    );
                }
            );
        }
    );
});


// =====================================
// CONSULTER LES CANDIDATURES (CLIENT)
// =====================================

app.get("/projets/:id/candidatures", (req, res) => {

    // 1. Vérifier la connexion
    if (!req.session.userId) {
        return res.status(401).json({
            erreur: "Vous devez être connecté."
        });
    }

    // 2. Valider l'identifiant du projet
    const projetId = Number(req.params.id);

    if (!Number.isSafeInteger(projetId) || projetId <= 0) {
        return res.status(400).json({
            erreur: "Identifiant du projet invalide."
        });
    }

    // 3. Vérifier le rôle client
    db.get(
        "SELECT role FROM utilisateurs WHERE id = ?",
        [req.session.userId],
        (err, utilisateur) => {

            if (err) {
                console.error("Erreur utilisateur :", err.message);

                return res.status(500).json({
                    erreur: "Erreur de vérification du compte."
                });
            }

            if (!utilisateur || utilisateur.role !== "client") {
                return res.status(403).json({
                    erreur: "Accès réservé aux clients."
                });
            }

            // 4. Vérifier que le client possède le projet
            db.get(
                `SELECT id FROM projets
                 WHERE id = ? AND client_id = ?`,
                [projetId, req.session.userId],
                (err, projet) => {

                    if (err) {
                        console.error("Erreur propriétaire :", err.message);

                        return res.status(500).json({
                            erreur: "Erreur de vérification du projet."
                        });
                    }

                    if (!projet) {
                        return res.status(403).json({
                            erreur: "Vous ne pouvez pas consulter les candidatures de ce projet."
                        });
                    }

                    // 5. Récupérer les candidatures et les noms
                    db.all(
                        `SELECT
                            c.id,
                            c.projet_id,
                            c.freelance_id,
                            c.message,
                            c.statut,
                            c.date_candidature,
                            u.nom AS freelance_nom
                         FROM candidatures AS c
                         JOIN utilisateurs AS u
                         ON c.freelance_id = u.id
                         WHERE c.projet_id = ?
                         ORDER BY c.date_candidature DESC, c.id DESC`,
                        [projetId],
                        (err, candidatures) => {

                            if (err) {
                                console.error("Erreur candidatures :", err.message);

                                return res.status(500).json({
                                    erreur: "Impossible de récupérer les candidatures."
                                });
                            }

                            return res.status(200).json(candidatures);
                        }
                    );
                }
            );
        }
    );
});



/* ==========================================
   MES CANDIDATURES - ESPACE FREELANCE
========================================== */

app.get("/mes-candidatures", (req, res) => {

    // 1. Vérifier la connexion
    if (!req.session.userId) {
        return res.status(401).json({
            erreur: "Vous devez être connecté."
        });
    }

    // 2. Vérifier le rôle freelance
    db.get(
        "SELECT role FROM utilisateurs WHERE id = ?",
        [req.session.userId],
        (err, utilisateur) => {

            if (err) {
                return res.status(500).json({
                    erreur: "Erreur de vérification du compte."
                });
            }

            if (!utilisateur || utilisateur.role !== "freelance") {
                return res.status(403).json({
                    erreur: "Accès réservé aux freelances."
                });
            }

            // 3. Récupérer uniquement ses candidatures
            const sql = `
    SELECT
        c.id,
        c.projet_id,
        c.message,
        c.statut,
        c.date_candidature,
        p.titre AS projet_titre
    FROM candidatures AS c
    JOIN projets AS p ON c.projet_id = p.id
    WHERE c.freelance_id = ?
    ORDER BY c.date_candidature DESC, c.id DESC
`;

            db.all(sql, [req.session.userId], (err, candidatures) => {

                if (err) {
                    console.error("Erreur mes candidatures :", err.message);

                    return res.status(500).json({
                        erreur: "Impossible de récupérer vos candidatures."
                    });
                }

                return res.status(200).json(candidatures);
            });
        }
    );
});

// ==========================================
// ACCEPTER UNE CANDIDATURE
// ==========================================

app.patch("/candidatures/:id/accepter", (req, res) => {

    // 1. Vérifier la connexion
    if (!req.session.userId) {
        return res.status(401).json({
            erreur: "Vous devez être connecté."
        });
    }

    const candidatureId = Number(req.params.id);

    // 2. Vérifier l'identifiant
    if (!Number.isSafeInteger(candidatureId) || candidatureId <= 0) {
        return res.status(400).json({
            erreur: "Identifiant de candidature invalide."
        });
    }

    // 3. Vérifier le rôle client
    db.get(
        "SELECT role FROM utilisateurs WHERE id = ?",
        [req.session.userId],
        (err, utilisateur) => {

            if (err) {
                return res.status(500).json({
                    erreur: "Erreur de vérification du compte."
                });
            }

            if (!utilisateur || utilisateur.role !== "client") {
                return res.status(403).json({
                    erreur: "Accès réservé aux clients."
                });
            }

            // 4. Démarrer une transaction
            db.serialize(() => {

                db.run("BEGIN IMMEDIATE TRANSACTION", (err) => {

                    if (err) {
                        return res.status(500).json({
                            erreur: "Impossible de démarrer l'opération."
                        });
                    }

                    // Annuler les modifications en cas d'échec
                    function annuler(statutHTTP, message) {

                        db.run("ROLLBACK", (rollbackErr) => {

                            if (rollbackErr) {
                                console.error(
                                    "Erreur ROLLBACK :",
                                    rollbackErr.message
                                );
                            }

                            return res.status(statutHTTP).json({
                                erreur: message
                            });
                        });
                    }

                    // 5. Vérifier la candidature et le projet
                    db.get(
                        `SELECT
                            c.id,
                            c.statut AS statut_candidature,
                            c.projet_id,
                            p.statut AS statut_projet
                         FROM candidatures AS c
                         JOIN projets AS p ON c.projet_id = p.id
                         WHERE c.id = ? AND p.client_id = ?`,
                        [candidatureId, req.session.userId],
                        (err, candidature) => {

                            if (err) {
                                return annuler(
                                    500,
                                    "Erreur de vérification de la candidature."
                                );
                            }

                            if (!candidature) {
                                return annuler(
                                    403,
                                    "Candidature introuvable ou accès interdit."
                                );
                            }

                            if (candidature.statut_candidature !== "En attente") {
                                return annuler(
                                    409,
                                    "Cette candidature n'est plus en attente."
                                );
                            }

                            if (candidature.statut_projet !== "ouvert") {
                                return annuler(
                                    409,
                                    "Ce projet n'est plus ouvert."
                                );
                            }

                            // 6. Accepter la candidature
                            db.run(
                                `UPDATE candidatures
                                 SET statut = 'Acceptée'
                                 WHERE id = ? AND statut = 'En attente'`,
                                [candidatureId],
                                function (err) {

                                    if (err) {
                                        return annuler(
                                            500,
                                            "Impossible d'accepter la candidature."
                                        );
                                    }

                                    if (this.changes !== 1) {
                                        return annuler(
                                            409,
                                            "La candidature a changé de statut."
                                        );
                                    }

                                    // 7. Passer le projet en cours
                                    db.run(
                                        `UPDATE projets
                                         SET statut = 'en cours'
                                         WHERE id = ? AND statut = 'ouvert'`,
                                        [candidature.projet_id],
                                        function (err) {

                                            if (err) {
                                                return annuler(
                                                    500,
                                                    "Impossible de modifier le projet."
                                                );
                                            }

                                            if (this.changes !== 1) {
                                                return annuler(
                                                    409,
                                                    "Le projet a changé de statut."
                                                );
                                            }

                                            // 8. Refuser les autres candidatures
                                            db.run(
                                                `UPDATE candidatures
                                                 SET statut = 'Refusée'
                                                 WHERE projet_id = ?
                                                   AND id != ?
                                                   AND statut = 'En attente'`,
                                                [
                                                    candidature.projet_id,
                                                    candidatureId
                                                ],
                                                (err) => {

                                                    if (err) {
                                                        return annuler(
                                                            500,
                                                            "Impossible de mettre à jour les autres candidatures."
                                                        );
                                                    }

                                                    // 9. Valider la transaction
                                                    db.run("COMMIT", (err) => {

                                                        if (err) {
                                                            return annuler(
                                                                500,
                                                                "Impossible de finaliser l'acceptation."
                                                            );
                                                        }

                                                        return res.status(200).json({
                                                            message: "Candidature acceptée et projet en cours.",
                                                            candidature_id: candidatureId,
                                                            projet_id: candidature.projet_id,
                                                            statut: "Acceptée",
                                                            statut_projet: "en cours"
                                                        });
                                                    });
                                                }
                                            );
                                        }
                                    );
                                }
                            );
                        }
                    );
                });
            });
        }
    );
});


/* ==========================================
   REFUSER UNE CANDIDATURE
========================================== */

app.patch("/candidatures/:id/refuser", (req, res) => {

    // 1. Vérifier la connexion
    if (!req.session.userId) {
        return res.status(401).json({
            erreur: "Vous devez être connecté."
        });
    }

    // 2. Vérifier l'identifiant
    const candidatureId = Number(req.params.id);

    if (!Number.isSafeInteger(candidatureId) || candidatureId <= 0) {
        return res.status(400).json({
            erreur: "Identifiant de candidature invalide."
        });
    }

    // 3. Vérifier le rôle client
    db.get(
        "SELECT role FROM utilisateurs WHERE id = ?",
        [req.session.userId],
        (err, utilisateur) => {

            if (err) {
                return res.status(500).json({
                    erreur: "Erreur de vérification du compte."
                });
            }

            if (!utilisateur || utilisateur.role !== "client") {
                return res.status(403).json({
                    erreur: "Accès réservé aux clients."
                });
            }

            // 4. Vérifier que le client possède le projet
            db.get(
                `SELECT c.id, c.statut
                 FROM candidatures AS c
                 JOIN projets AS p ON c.projet_id = p.id
                 WHERE c.id = ? AND p.client_id = ?`,
                [candidatureId, req.session.userId],
                (err, candidature) => {

                    if (err) {
                        return res.status(500).json({
                            erreur: "Erreur de vérification de la candidature."
                        });
                    }

                    if (!candidature) {
                        return res.status(403).json({
                            erreur: "Candidature introuvable ou accès interdit."
                        });
                    }

                    // 5. Refuser uniquement une candidature en attente
                    if (candidature.statut !== "En attente") {
                        return res.status(409).json({
                            erreur: "Cette candidature n'est plus en attente."
                        });
                    }

                    // 6. Enregistrer le refus dans SQLite
                    db.run(
                        `UPDATE candidatures
                         SET statut = ?
                         WHERE id = ? AND statut = ?`,
                        ["Refusée", candidatureId, "En attente"],
                        function (err) {

                            if (err) {
                                return res.status(500).json({
                                    erreur: "Impossible de refuser la candidature."
                                });
                            }

                            if (this.changes === 0) {
                                return res.status(409).json({
                                    erreur: "La candidature a déjà changé de statut."
                                });
                            }

                            return res.status(200).json({
                                message: "Candidature refusée avec succès.",
                                candidature_id: candidatureId,
                                statut: "Refusée"
                            });
                        }
                    );
                }
            );
        }
    );
});

// =====================================
// MODIFIER LE STATUT D'UN PROJET (CLIENT)
// =====================================

app.patch("/projets/:id", (req, res) => {

    // 1. Vérifier la connexion
    if (!req.session.userId) {
        return res.status(401).json({
            erreur: "Vous devez être connecté."
        });
    }

    // 2. Vérifier l'identifiant du projet
    const projetId = Number(req.params.id);
    const { statut } = req.body || {};

    if (!Number.isSafeInteger(projetId) || projetId <= 0) {
        return res.status(400).json({
            erreur: "Identifiant de projet invalide."
        });
    }

    // 3. Vérifier le nouveau statut
    const statutsAutorises = ["ouvert", "en cours", "terminé"];

    if (!statutsAutorises.includes(statut)) {
        return res.status(400).json({
            erreur: "Statut invalide."
        });
    }

    // 4. Vérifier le rôle client
    db.get(
        "SELECT role FROM utilisateurs WHERE id = ?",
        [req.session.userId],
        (err, utilisateur) => {

            if (err) {
                console.error("Erreur utilisateur :", err.message);

                return res.status(500).json({
                    erreur: "Erreur de vérification du compte."
                });
            }

            if (!utilisateur || utilisateur.role !== "client") {
                return res.status(403).json({
                    erreur: "Accès réservé aux clients."
                });
            }

            // 5. Autoriser uniquement la fin d'une mission
            if (statut !== "terminé") {
                return res.status(400).json({
                    erreur: "Seul le passage à terminé est autorisé ici."
                });
            }

            // 6. Modifier uniquement un projet en cours appartenant au client
            db.run(
                `UPDATE projets
     SET statut = 'terminé'
     WHERE id = ?
       AND client_id = ?
       AND statut = 'en cours'`,
                [projetId, req.session.userId],
                function (err) {

                    if (err) {
                        console.error("Erreur modification :", err.message);

                        return res.status(500).json({
                            erreur: "Impossible de modifier le statut."
                        });
                    }

                    if (this.changes === 0) {
                        return res.status(409).json({
                            erreur: "Projet introuvable, non autorisé ou statut incompatible."
                        });
                    }

                    return res.status(200).json({
                        message: "Mission terminée avec succès !",
                        id: projetId,
                        statut: "terminé"
                    });
                }
            );
        }
    );
});

// =====================================
// SUPPRIMER UN PROJET (CLIENT)
// =====================================




app.delete("/projets/:id", (req, res) => {

    // 1. Vérifier la connexion
    if (!req.session || !req.session.userId) {
        return res.status(401).json({
            erreur: "Vous devez être connecté."
        });
    }

    // 2. Vérifier l'identifiant du projet
    const projetId = Number(req.params.id);

    if (!Number.isSafeInteger(projetId) || projetId <= 0) {
        return res.status(400).json({
            erreur: "Identifiant de projet invalide."
        });
    }

    const clientId = req.session.userId;

    // 3. Ouvrir une connexion SQLite dédiée
    const transactionDb = new sqlite3.Database(
        cheminDB,
        (erreurConnexion) => {

            if (erreurConnexion) {
                console.error("Connexion SQLite :", erreurConnexion.message);

                return res.status(500).json({
                    erreur: "Impossible d'ouvrir la base de données."
                });
            }

            let terminee = false;
            let transactionActive = false;

            // Fermer la connexion et répondre une seule fois
            function terminer(statut, resultat) {
                if (terminee) return;

                terminee = true;

                transactionDb.close((erreurFermeture) => {
                    if (erreurFermeture) {
                        console.error(
                            "Fermeture SQLite :",
                            erreurFermeture.message
                        );
                    }

                    return res.status(statut).json(resultat);
                });
            }

            // Annuler uniquement une transaction active
            function annuler(statut, message) {

                console.log("AUDIT - Annulation :", {
                    statut,
                    message,
                    transactionActive
                });

                if (!transactionActive) {
                    return terminer(statut, {
                        erreur: message
                    });
                }

                transactionDb.run("ROLLBACK", (erreurRollback) => {

                    if (erreurRollback) {
                        console.error(
                            "ROLLBACK :",
                            erreurRollback.message
                        );

                        return terminer(500, {
                            erreur: "Erreur lors de l'annulation de la transaction."
                        });
                    }

                    transactionActive = false;

                    return terminer(statut, {
                        erreur: message
                    });
                });
            }

            // 4. Activer les clés étrangères
            transactionDb.run(
                "PRAGMA foreign_keys = ON",
                (erreurPragma) => {

                    if (erreurPragma) {
                        console.error(
                            "Clés étrangères :",
                            erreurPragma.message
                        );

                        return terminer(500, {
                            erreur: "Erreur de configuration SQLite."
                        });
                    }

                    // 5. Vérifier les clés étrangères
                    transactionDb.get(
                        "PRAGMA foreign_keys",
                        (erreurVerification, resultat) => {

                            if (
                                erreurVerification ||
                                !resultat ||
                                resultat.foreign_keys !== 1
                            ) {
                                console.error(
                                    "Protection SQLite inactive :",
                                    erreurVerification?.message || resultat
                                );

                                return terminer(500, {
                                    erreur: "Protection des clés étrangères inactive."
                                });
                            }

                            console.log(
                                "AUDIT - Clés étrangères transactionDb : ACTIVÉES"
                            );

                            // 6. Démarrer la transaction
                            transactionDb.run(
                                "BEGIN IMMEDIATE TRANSACTION",
                                (erreurBegin) => {

                                    if (erreurBegin) {
                                        console.error(
                                            "BEGIN :",
                                            erreurBegin.message
                                        );

                                        return terminer(500, {
                                            erreur: "Impossible de démarrer la transaction."
                                        });
                                    }

                                    transactionActive = true;

                                    console.log(
                                        "AUDIT - Transaction démarrée"
                                    );

                                    // 7. Vérifier le rôle client
                                    transactionDb.get(
                                        "SELECT role FROM utilisateurs WHERE id = ?",
                                        [clientId],
                                        (erreurUtilisateur, utilisateur) => {

                                            if (erreurUtilisateur) {
                                                console.error(
                                                    "Utilisateur :",
                                                    erreurUtilisateur.message
                                                );

                                                return annuler(
                                                    500,
                                                    "Erreur de vérification du compte."
                                                );
                                            }

                                            if (
                                                !utilisateur ||
                                                utilisateur.role !== "client"
                                            ) {
                                                return annuler(
                                                    403,
                                                    "Accès réservé aux clients."
                                                );
                                            }

                                            // 8. Vérifier le projet
                                            transactionDb.get(
                                                `SELECT p.id
                                                 FROM projets p
                                                 WHERE p.id = ?
                                                   AND p.client_id = ?
                                                   AND p.statut = 'ouvert'
                                                   AND NOT EXISTS (
                                                       SELECT 1
                                                       FROM candidatures c
                                                       WHERE c.projet_id = p.id
                                                   )`,
                                                [projetId, clientId],
                                                (erreurProjet, projet) => {

                                                    if (erreurProjet) {
                                                        console.error(
                                                            "Projet :",
                                                            erreurProjet.message
                                                        );

                                                        return annuler(
                                                            500,
                                                            "Erreur de vérification du projet."
                                                        );
                                                    }

                                                    console.log(
                                                        "AUDIT - Propriétaire :",
                                                        { projetId, clientId, projet }
                                                    );

                                                    if (!projet) {
                                                        return annuler(
                                                            404,
                                                            "Projet introuvable ou accès non autorisé."
                                                        );
                                                    }

                                                    // 9. Supprimer le projet
                                                    transactionDb.run(
                                                        "DELETE FROM projets WHERE id = ? AND client_id = ?",
                                                        [projetId, clientId],
                                                        function (erreurSuppression) {

                                                            if (erreurSuppression) {
                                                                console.error(
                                                                    "Suppression :",
                                                                    erreurSuppression.message
                                                                );

                                                                return annuler(
                                                                    500,
                                                                    "Impossible de supprimer le projet."
                                                                );
                                                            }

                                                            console.log(
                                                                "AUDIT - Lignes supprimées :",
                                                                this.changes
                                                            );

                                                            if (this.changes === 0) {
                                                                return annuler(
                                                                    404,
                                                                    "Projet introuvable ou accès non autorisé."
                                                                );
                                                            }

                                                            // 10. Valider la transaction
                                                            transactionDb.run(
                                                                "COMMIT",
                                                                (erreurCommit) => {

                                                                    if (erreurCommit) {
                                                                        console.error(
                                                                            "COMMIT :",
                                                                            erreurCommit.message
                                                                        );

                                                                        return annuler(
                                                                            500,
                                                                            "Impossible de finaliser la suppression."
                                                                        );
                                                                    }

                                                                    transactionActive = false;

                                                                    console.log(
                                                                        "AUDIT - COMMIT réussi"
                                                                    );

                                                                    return terminer(200, {
                                                                        message: "Projet supprimé avec succès !"
                                                                    });
                                                                }
                                                            ); // COMMIT
                                                        }
                                                    ); // DELETE FROM projets
                                                }
                                            ); // Vérification du projet
                                        }
                                    ); // Vérification du rôle client
                                }
                            ); // BEGIN IMMEDIATE TRANSACTION
                        }
                    ); // Vérification PRAGMA foreign_keys
                }
            ); // Activation PRAGMA foreign_keys
        }
    ); // Connexion SQLite dédiée

}); // Route DELETE /projets/:id


// =====================================
// SUPPRIMER UN PROJET (CLIENT)
// =====================================






/* =====================================
   CANDIDATURES REÇUES PAR LE CLIENT
===================================== */

app.get("/client/candidatures", (req, res) => {

    // 1. Vérifier la connexion
    if (!req.session.userId) {
        return res.status(401).json({
            erreur: "Vous devez être connecté."
        });
    }

    // 2. Vérifier le rôle client
    db.get(
        "SELECT role FROM utilisateurs WHERE id = ?",
        [req.session.userId],
        (err, utilisateur) => {
            if (err) {
                console.error("Erreur utilisateur :", err.message);

                return res.status(500).json({
                    erreur: "Erreur de vérification du compte."
                });
            }

            if (!utilisateur || utilisateur.role !== "client") {
                return res.status(403).json({
                    erreur: "Accès réservé aux clients."
                });
            }

            // 3. Récupérer les candidatures reçues
            const sql = `
                SELECT
                c.id,
                c.projet_id,
                c.freelance_id,
                c.message,
                c.statut,
                c.date_candidature,
                    p.titre AS projet_titre
                FROM candidatures AS c
                INNER JOIN projets AS p
                    ON c.projet_id = p.id
                WHERE p.client_id = ?
                ORDER BY c.id DESC
            `;

            db.all(
                sql,
                [req.session.userId],
                (err, candidatures) => {

                    if (err) {
                        console.error(
                            "Erreur candidatures client :",
                            err.message
                        );

                        return res.status(500).json({
                            erreur: "Impossible de récupérer les candidatures."
                        });
                    }

                    return res.status(200).json(candidatures);
                }
            );
        }
    );
});



/* =====================================
   STATISTIQUES DU TABLEAU DE BORD CLIENT
===================================== */

app.get("/client/statistiques", (req, res) => {

    // 1. Vérifier la connexion
    if (!req.session.userId) {
        return res.status(401).json({
            erreur: "Vous devez être connecté."
        });
    }

    // 2. Vérifier que l'utilisateur est un client
    db.get(
        "SELECT role FROM utilisateurs WHERE id = ?",
        [req.session.userId],
        (err, utilisateur) => {

            if (err) {
                console.error("Erreur utilisateur :", err.message);

                return res.status(500).json({
                    erreur: "Erreur de vérification du compte."
                });
            }

            if (!utilisateur || utilisateur.role !== "client") {
                return res.status(403).json({
                    erreur: "Accès réservé aux clients."
                });
            }

            // 3. Calculer les statistiques du client connecté
            const clientId = req.session.userId;

            const sql = `
                SELECT
                    (
                        SELECT COUNT(*)
                        FROM projets
                        WHERE client_id = ?
                    ) AS totalProjets,

                    (
                        SELECT COUNT(*)
                        FROM candidatures
                        WHERE projet_id IN (
                            SELECT id
                            FROM projets
                            WHERE client_id = ?
                        )
                    ) AS totalCandidatures,

                    (
                        SELECT COUNT(*)
                        FROM projets
                        WHERE client_id = ?
                        AND LOWER(TRIM(statut)) = 'terminé'
                    ) AS projetsTermines
            `;

            db.get(
                sql,
                [clientId, clientId, clientId],
                (err, statistiques) => {

                    if (err) {
                        console.error(
                            "Erreur statistiques client :",
                            err.message
                        );

                        return res.status(500).json({
                            erreur: "Impossible de récupérer les statistiques."
                        });
                    }

                    return res.status(200).json(statistiques);
                }
            );
        }
    );
});


// Initialiser les tables avant de démarrer le serveur
initialiserDatabase(db)
    .then(() => initialiserProfilsFreelances())
    .then(() => initialiserDeviseProjets())
    .then(() => new Promise((resolve, reject) => {
        storeSessions.initialiser((err) => {
            if (err) return reject(err);
            resolve();
        });
    }))
    .then(() => {
        console.log("Table des sessions prête !");

     const nettoyerSessions = () => {
    storeSessions.nettoyerSessionsExpirees((err) => {
        if (err) {
            console.error("Erreur de nettoyage des sessions :", err.message);
        } else {
            console.log("Nettoyage des sessions terminé !");
        }
    });
};

nettoyerSessions();

const intervalleNettoyage = setInterval(
    nettoyerSessions,
    60 * 60 * 1000
);

intervalleNettoyage.unref();

        app.listen(PORT, () => {
            console.log(
                `Serveur KërTech Talent démarré sur le port ${PORT}`
            );
        });
    })
    .catch((err) => {
        console.error("Erreur d'initialisation SQLite :", err.message);
        process.exit(1);
    });
