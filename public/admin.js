// =====================================
// ELEMENTS HTML
// =====================================

const connexionAdmin = document.querySelector("#connexionAdmin");
const dashboardAdmin = document.querySelector("#dashboardAdmin");
const etatInitialAdmin = document.querySelector("#etatInitialAdmin");

const formConnexionAdmin = document.querySelector("#formConnexionAdmin");
const emailAdmin = document.querySelector("#emailAdmin");
const motDePasseAdmin = document.querySelector("#motDePasseAdmin");

const btnConnexionAdmin = document.querySelector("#btnConnexionAdmin");
const btnDeconnexionAdmin = document.querySelector("#btnDeconnexionAdmin");
const btnActualiserAdmin = document.querySelector("#btnActualiserAdmin");

const messageConnexionAdmin = document.querySelector("#messageConnexionAdmin");
const messageAdmin = document.querySelector("#messageAdmin");
const derniereActualisation = document.querySelector("#derniereActualisation");

const compteurs = [
    "totalUtilisateurs",
    "totalFreelances",
    "totalClients",
    "profilsPublics",
    "totalMissions",
    "totalCandidatures",
    "missionsEnCours",
    "missionsTerminees"
];

let versionSessionAdmin = 0;


// =====================================
// AFFICHAGE DES MESSAGES
// =====================================

function afficherMessage(element, message, type = "") {

    element.textContent = message;
    element.className = type;
}


// =====================================
// AFFICHER LA CONNEXION
// =====================================

function afficherConnexion(message = "") {

    versionSessionAdmin++;

    dashboardAdmin.hidden = true;
    connexionAdmin.hidden = false;
    etatInitialAdmin.hidden = true;

    formConnexionAdmin.reset();

    compteurs.forEach(id => {
        document.getElementById(id).textContent = "—";
    });

    derniereActualisation.textContent = "";
    messageAdmin.textContent = "";

    afficherMessage(
        messageConnexionAdmin,
        message,
        message ? "erreur" : ""
    );
}


// =====================================
// AFFICHER LE TABLEAU DE BORD
// =====================================

function afficherDashboard() {

    connexionAdmin.hidden = true;
    dashboardAdmin.hidden = false;
    etatInitialAdmin.hidden = true;

    formConnexionAdmin.reset();

    afficherMessage(messageConnexionAdmin, "");
}


// =====================================
// CHARGEMENT DES STATISTIQUES
// =====================================

async function chargerStatistiquesAdmin() {

    const versionAuDepart = versionSessionAdmin;

    btnActualiserAdmin.disabled = true;

    afficherMessage(messageAdmin, "Chargement des statistiques...");

    try {

        const reponse = await fetch("/admin/statistiques", {
            credentials: "include",
            cache: "no-store"
        });

        if (versionAuDepart !== versionSessionAdmin) return;

        if (reponse.status === 401) {

            afficherConnexion(
                "Votre session a expiré. Veuillez vous reconnecter."
            );

            return;
        }

        const statistiques = await reponse.json();

        if (versionAuDepart !== versionSessionAdmin) return;

        if (!reponse.ok) {

            afficherMessage(
                messageAdmin,
                statistiques.erreur || "Impossible de charger les statistiques.",
                "erreur"
            );

            return;
        }

        compteurs.forEach(id => {

            const valeur = statistiques[id];

            document.getElementById(id).textContent =
                Number.isSafeInteger(valeur) && valeur >= 0
                    ? valeur.toLocaleString("fr-FR")
                    : "—";
        });

        derniereActualisation.textContent =
            "Dernière actualisation : " +
            new Date().toLocaleString("fr-FR");

        afficherMessage(
            messageAdmin,
            "Statistiques actualisées.",
            "succes"
        );

    } catch (err) {

        if (versionAuDepart !== versionSessionAdmin) return;

        afficherMessage(
            messageAdmin,
            "Impossible de contacter le serveur.",
            "erreur"
        );

    } finally {

        btnActualiserAdmin.disabled = false;
    }
}


// =====================================
// VERIFICATION DE LA SESSION
// =====================================

async function verifierSessionAdmin() {

    try {

        const reponse = await fetch("/admin/session", {
            credentials: "include",
            cache: "no-store"
        });

        if (reponse.status === 401) {

            afficherConnexion();

            return;
        }

        if (!reponse.ok) {

            afficherConnexion(
                "Impossible de vérifier la session."
            );

            return;
        }

        const session = await reponse.json();

        if (session.connecte === true && session.admin === true) {

            afficherDashboard();

            await chargerStatistiquesAdmin();

        } else {

            afficherConnexion();
        }

    } catch (err) {

        afficherConnexion(
            "Impossible de contacter le serveur."
        );
    }
}


// =====================================
// CONNEXION ADMINISTRATEUR
// =====================================

formConnexionAdmin.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (btnConnexionAdmin.disabled) return;

    btnConnexionAdmin.disabled = true;

    afficherMessage(
        messageConnexionAdmin,
        "Connexion en cours..."
    );

    try {

        const reponse = await fetch("/admin/connexion", {

            method: "POST",

            credentials: "include",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                email: emailAdmin.value.trim(),
                mot_de_passe: motDePasseAdmin.value
            })
        });

        const resultat = await reponse.json();

        if (!reponse.ok) {

            afficherMessage(
                messageConnexionAdmin,
                resultat.erreur || "Connexion impossible.",
                "erreur"
            );

            return;
        }

        versionSessionAdmin++;

        afficherDashboard();

        await chargerStatistiquesAdmin();

    } catch (err) {

        afficherMessage(
            messageConnexionAdmin,
            "Impossible de contacter le serveur.",
            "erreur"
        );

    } finally {

        motDePasseAdmin.value = "";
        btnConnexionAdmin.disabled = false;
    }
});


// =====================================
// ACTUALISATION DES STATISTIQUES
// =====================================

btnActualiserAdmin.addEventListener("click", () => {

    chargerStatistiquesAdmin();
});


// =====================================
// DECONNEXION ADMINISTRATEUR
// =====================================

btnDeconnexionAdmin.addEventListener("click", async () => {

    if (btnDeconnexionAdmin.disabled) return;

    btnDeconnexionAdmin.disabled = true;
    btnActualiserAdmin.disabled = true;

    versionSessionAdmin++;

    try {

        const reponse = await fetch("/admin/deconnexion", {

            method: "POST",

            credentials: "include"
        });

        if (reponse.ok || reponse.status === 401) {

            afficherConnexion();

            afficherMessage(
                messageConnexionAdmin,
                "Déconnexion réussie.",
                "succes"
            );

            return;
        }

        afficherMessage(
            messageAdmin,
            "Impossible de se déconnecter. Veuillez réessayer.",
            "erreur"
        );

    } catch (err) {

        afficherMessage(
            messageAdmin,
            "Impossible de contacter le serveur.",
            "erreur"
        );

    } finally {

        btnDeconnexionAdmin.disabled = false;
        btnActualiserAdmin.disabled = false;
    }
});


// =====================================
// INITIALISATION DE LA PAGE
// =====================================

verifierSessionAdmin();