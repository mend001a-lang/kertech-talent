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
// ELEMENTS DU FORMULAIRE DE PUBLICATION ADMINISTRATIVE

const formPublicationAdmin = document.querySelector("#formPublicationAdmin");

const nomDonneurAdmin = document.querySelector("#nomDonneurAdmin");
const telephoneDonneurAdmin = document.querySelector("#telephoneDonneurAdmin");
const emailDonneurAdmin = document.querySelector("#emailDonneurAdmin");

const titreMissionAdmin = document.querySelector("#titreMissionAdmin");
const descriptionMissionAdmin = document.querySelector("#descriptionMissionAdmin");
const budgetMissionAdmin = document.querySelector("#budgetMissionAdmin");
const deviseMissionAdmin = document.querySelector("#deviseMissionAdmin");
const categorieMissionAdmin = document.querySelector("#categorieMissionAdmin");
const localisationMissionAdmin = document.querySelector("#localisationMissionAdmin");

const debutMissionAdmin = document.querySelector("#debutMissionAdmin");
const blocDateMissionAdmin = document.querySelector("#blocDateMissionAdmin");
const dateMissionAdmin = document.querySelector("#dateMissionAdmin");

const referenceAutorisationAdmin = document.querySelector("#referenceAutorisationAdmin");
const dateAutorisationAdmin = document.querySelector("#dateAutorisationAdmin");
const confirmationAutorisationAdmin = document.querySelector("#confirmationAutorisationAdmin");

const btnPublierMissionAdmin = document.querySelector("#btnPublierMissionAdmin");
const messagePublicationAdmin = document.querySelector("#messagePublicationAdmin");
// CANDIDATURES ADMINISTRATIVES

const btnActualiserCandidaturesAdmin = document.querySelector(
    "#btnActualiserCandidaturesAdmin"
);

const messageCandidaturesAdmin = document.querySelector(
    "#messageCandidaturesAdmin"
);

const listeCandidaturesAdmin = document.querySelector(
    "#listeCandidaturesAdmin"
);
// =========================
// MISSIONS ADMINISTRATIVES
// =========================

const btnActualiserMissionsAdmin = document.querySelector(
    "#btnActualiserMissionsAdmin"
);

const messageMissionsAdmin = document.querySelector(
    "#messageMissionsAdmin"
);

const listeMissionsAdmin = document.querySelector(
    "#listeMissionsAdmin"
);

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
    // Nettoyer les candidatures administratives

listeCandidaturesAdmin.replaceChildren();

afficherMessage(messageCandidaturesAdmin, "");

btnActualiserCandidaturesAdmin.disabled = false;
// Nettoyer les missions administratives

listeMissionsAdmin.replaceChildren();
// Nettoyage des données des entreprises

listeEntreprisesAdmin.replaceChildren();

formEntrepriseAdmin.reset();

messageEntrepriseAdmin.textContent = "";

formEntrepriseAdmin.querySelector(
    'button[type="submit"]'
).disabled = false;

afficherMessage(messageMissionsAdmin, "");

btnActualiserMissionsAdmin.disabled = false;

    dashboardAdmin.hidden = true;
    connexionAdmin.hidden = false;
    etatInitialAdmin.hidden = true;

    formConnexionAdmin.reset();
    // Réinitialiser le formulaire de publication administrative

formPublicationAdmin.reset();

actualiserDateMissionAdmin();

actualiserDateAutorisationAdmin();

btnPublierMissionAdmin.disabled = false;

afficherMessage(messagePublicationAdmin, "");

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

    // Charger automatiquement les candidatures
    chargerMissionsAdmin();
    chargerEntreprisesAdmin();

    chargerCandidaturesAdmin();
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
verifierSessionAdmin();

// =====================================
// DATE DE DEBUT DE LA MISSION ADMIN
// =====================================

function actualiserDateMissionAdmin() {

    const datePrecise =
        debutMissionAdmin.value === "À une date précise";

    blocDateMissionAdmin.hidden = !datePrecise;

    dateMissionAdmin.required = datePrecise;

    if (!datePrecise) {
        dateMissionAdmin.value = "";
    }
}

debutMissionAdmin.addEventListener(
    "change",
    actualiserDateMissionAdmin
);

actualiserDateMissionAdmin();
// =====================================
// INITIALISATION DE LA PAGE
// =====================================

// =====================================
// CATEGORIES DES MISSIONS ADMIN
// =====================================

const categoriesMissionsAdmin = [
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
    "Géomètre / Topographe",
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

function chargerCategoriesAdmin() {

    categoriesMissionsAdmin.forEach(categorie => {

        const option = document.createElement("option");

        option.value = categorie;
        option.textContent = categorie;

        categorieMissionAdmin.appendChild(option);
    });
}

chargerCategoriesAdmin();
// =====================================
// DATE DE L'AUTORISATION
// =====================================

function actualiserDateAutorisationAdmin() {

    const aujourdHui = new Date().toISOString().slice(0, 10);

    dateAutorisationAdmin.max = aujourdHui;
}

actualiserDateAutorisationAdmin();

dateAutorisationAdmin.addEventListener(
    "focus",
    actualiserDateAutorisationAdmin
);
// =====================================
// PUBLICATION ADMINISTRATIVE DES MISSIONS
// =====================================

formPublicationAdmin.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (btnPublierMissionAdmin.disabled) return;

    const versionAuDepart = versionSessionAdmin;

    // 1. Vérifier la confirmation de l'autorisation

    if (!confirmationAutorisationAdmin.checked) {

        afficherMessage(
            messagePublicationAdmin,
            "Veuillez confirmer l'autorisation de l'entreprise.",
            "erreur"
        );

        return;
    }

    // 2. Préparer les données de la mission

    const mission = {

        titre: titreMissionAdmin.value.trim(),

        description: descriptionMissionAdmin.value.trim(),

        budget: budgetMissionAdmin.value === ""
            ? null
            : Number(budgetMissionAdmin.value),

        devise: deviseMissionAdmin.value,

        categorie: categorieMissionAdmin.value,

        localisation: localisationMissionAdmin.value.trim(),

        debutMission: debutMissionAdmin.value,

        datePrecise: dateMissionAdmin.value || null,

        type_donneur: "organisation",

        nom_donneur: nomDonneurAdmin.value.trim(),

        telephone_donneur: telephoneDonneurAdmin.value.trim(),
        email_donneur: emailDonneurAdmin.value.trim(),

        reference_autorisation:
            referenceAutorisationAdmin.value.trim(),

        date_autorisation: dateAutorisationAdmin.value,

confirmation_autorisation: confirmationAutorisationAdmin.checked
    };

    // 3. Empêcher les doubles clics

    btnPublierMissionAdmin.disabled = true;

    afficherMessage(
        messagePublicationAdmin,
        "Publication de la mission en cours..."
    );

    try {

        // 4. Envoyer la mission au serveur

        const reponse = await fetch("/admin/projets", {

            method: "POST",

            credentials: "include",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(mission)
        });

        if (versionAuDepart !== versionSessionAdmin) return;

        // 5. Vérifier la session administrateur

        if (reponse.status === 401) {

            afficherConnexion(
                "Votre session a expiré. Veuillez vous reconnecter."
            );

            return;
        }

        const resultat = await reponse.json();

        if (versionAuDepart !== versionSessionAdmin) return;

        // 6. Gérer les erreurs du serveur

        if (!reponse.ok) {

            afficherMessage(
                messagePublicationAdmin,
                resultat.erreur || "Impossible de publier la mission.",
                "erreur"
            );

            return;
        }

        // 7. Confirmer la publication

        formPublicationAdmin.reset();

        actualiserDateMissionAdmin();

        actualiserDateAutorisationAdmin();

        afficherMessage(
            messagePublicationAdmin,
            resultat.message || "Mission publiée avec succès.",
            "succes"
        );
        setTimeout(() => {

    if (
        versionAuDepart === versionSessionAdmin &&
        messagePublicationAdmin.className === "succes" &&
        messagePublicationAdmin.textContent ===
            (resultat.message || "Mission publiée avec succès.")
    ) {

        afficherMessage(messagePublicationAdmin, "");
    }

}, 5000);

        // 8. Actualiser les statistiques et les missions

await chargerStatistiquesAdmin();

if (versionAuDepart !== versionSessionAdmin) return;

await chargerMissionsAdmin();

    } catch (err) {

        if (versionAuDepart !== versionSessionAdmin) return;

        afficherMessage(
            messagePublicationAdmin,
            "Impossible de confirmer la publication. Vérifiez les missions avant de réessayer.",
            "erreur"
        );

    } finally {

        if (versionAuDepart === versionSessionAdmin) {

            btnPublierMissionAdmin.disabled = false;
        }
    }
});

let traitementCandidatureAdmin = false;

async function traiterCandidatureAdmin(candidature, action) {

    if (traitementCandidatureAdmin) return;

    if (!["accepter", "refuser"].includes(action)) return;

    const versionAuDepart = versionSessionAdmin;

    const confirmation = window.confirm(
        "Confirmez-vous que l'entreprise " +
       candidature.nom_donneur +
(action === "accepter"
    ? " a décidé d'accepter"
    : " a décidé de refuser") +
" la candidature de " +
        candidature.freelance_nom + " ?" +
        (action === "accepter"
            ? "\n\nLes autres candidatures en attente seront automatiquement refusées."
            : "")
    );

    if (!confirmation) return;

    traitementCandidatureAdmin = true;

    const boutons = listeCandidaturesAdmin.querySelectorAll("button");

    boutons.forEach(bouton => {
        bouton.disabled = true;
    });

    btnActualiserCandidaturesAdmin.disabled = true;

    afficherMessage(
        messageCandidaturesAdmin,
        "Traitement de la candidature..."
    );

    try {

        const reponse = await fetch(
            `/admin/candidatures/${candidature.id}/${action}`,
            {
                method: "PATCH",
                credentials: "include"
            }
        );

        if (versionAuDepart !== versionSessionAdmin) return;

        if (reponse.status === 401) {

            afficherConnexion(
                "Votre session a expiré. Veuillez vous reconnecter."
            );

            return;
        }

        const resultat = await reponse.json();

        if (versionAuDepart !== versionSessionAdmin) return;

        if (!reponse.ok) {

            afficherMessage(
                messageCandidaturesAdmin,
                resultat.erreur ||
                "Impossible de traiter la candidature.",
                "erreur"
            );

            return;
        }

        await chargerCandidaturesAdmin();

if (versionAuDepart !== versionSessionAdmin) return;

await chargerStatistiquesAdmin();

    } catch (err) {

        if (versionAuDepart !== versionSessionAdmin) return;

        afficherMessage(
            messageCandidaturesAdmin,
            "Résultat incertain. Actualisez les candidatures avant de réessayer.",
            "erreur"
        );

    } finally {

        traitementCandidatureAdmin = false;

        if (versionAuDepart === versionSessionAdmin) {

            boutons.forEach(bouton => {
                bouton.disabled = false;
            });

            btnActualiserCandidaturesAdmin.disabled = false;
        }
    }
}
// =========================
// CLÔTURE DES MISSIONS ADMINISTRATIVES
// =========================

let clotureMissionAdminEnCours = false;

async function terminerMissionAdmin(mission) {

    if (clotureMissionAdminEnCours) return;

    const versionAuDepart = versionSessionAdmin;

    const confirmation = window.confirm(
        "Confirmez-vous que l'entreprise " +
        mission.nom_donneur +
        " a validé la fin de la mission « " +
        mission.titre + " » ?"
    );

    if (!confirmation) return;

    clotureMissionAdminEnCours = true;

    const boutons = listeMissionsAdmin.querySelectorAll("button");

    boutons.forEach(bouton => {
        bouton.disabled = true;
    });

    btnActualiserMissionsAdmin.disabled = true;

    afficherMessage(
        messageMissionsAdmin,
        "Clôture de la mission..."
    );

    try {

        const reponse = await fetch(
            `/admin/projets/${mission.id}/terminer`,
            {
                method: "PATCH",
                credentials: "include"
            }
        );

        if (versionAuDepart !== versionSessionAdmin) return;

        if (reponse.status === 401) {
            afficherConnexion(
                "Votre session a expiré. Veuillez vous reconnecter."
            );
            return;
        }

        const resultat = await reponse.json();

        if (versionAuDepart !== versionSessionAdmin) return;

        if (!reponse.ok) {

            afficherMessage(
                messageMissionsAdmin,
                resultat.erreur || "Impossible de terminer la mission.",
                "erreur"
            );

            return;
        }

        await chargerMissionsAdmin();

        if (versionAuDepart !== versionSessionAdmin) return;

        await chargerCandidaturesAdmin();

        if (versionAuDepart !== versionSessionAdmin) return;

        await chargerStatistiquesAdmin();

    } catch (err) {

        if (versionAuDepart !== versionSessionAdmin) return;

        afficherMessage(
            messageMissionsAdmin,
            "Résultat incertain. Actualisez les missions avant de réessayer.",
            "erreur"
        );

    } finally {

        clotureMissionAdminEnCours = false;

        if (versionAuDepart === versionSessionAdmin) {

            boutons.forEach(bouton => {
                bouton.disabled = false;
            });

            btnActualiserMissionsAdmin.disabled = false;
        }
    }
}
// =========================
// CHARGEMENT DES MISSIONS ADMINISTRATIVES
// =========================

async function chargerMissionsAdmin() {

    const versionAuDepart = versionSessionAdmin;

    btnActualiserMissionsAdmin.disabled = true;
    listeMissionsAdmin.replaceChildren();

    afficherMessage(
        messageMissionsAdmin,
        "Chargement des missions..."
    );

    try {

        const reponse = await fetch("/projets", {
            credentials: "include",
            cache: "no-store"
        });

        if (versionAuDepart !== versionSessionAdmin) return;

        if (!reponse.ok) {
            throw new Error("Impossible de charger les missions.");
        }

        const projets = await reponse.json();

        if (versionAuDepart !== versionSessionAdmin) return;

        const missions = projets.filter(projet =>
            projet.publication_admin === 1 &&
            projet.client_id === null
        );

        missions.sort((a, b) => b.id - a.id);

        if (missions.length === 0) {

            afficherMessage(
                messageMissionsAdmin,
                "Aucune mission administrative publiée."
            );

            return;
        }

        missions.forEach(mission => {

            const carte = document.createElement("article");
            carte.classList.add("carte-mission-admin");

            const titre = document.createElement("h3");
            titre.textContent = mission.titre;

            const entreprise = document.createElement("p");
            entreprise.textContent =
                "Entreprise : " + mission.nom_donneur;

            const identifiant = document.createElement("p");
            identifiant.textContent = "Mission n°" + mission.id;

            const statut = document.createElement("p");
            statut.classList.add("statut-mission-admin");
            statut.textContent = "Statut : " + mission.statut;

            carte.append(
                titre,
                entreprise,
                identifiant,
                statut
            );
// Afficher le bouton uniquement pour les missions en cours

if (mission.statut === "en cours") {

    const boutonTerminer = document.createElement("button");

    boutonTerminer.type = "button";

    boutonTerminer.classList.add("btn-terminer-mission-admin");

    boutonTerminer.textContent = "✓ Terminer la mission";

    boutonTerminer.addEventListener("click", () => {
        terminerMissionAdmin(mission);
    });

    carte.appendChild(boutonTerminer);
}
            listeMissionsAdmin.appendChild(carte);

        });

        afficherMessage(
            messageMissionsAdmin,
            missions.length + " mission(s) administrative(s)."
        );

    } catch (err) {

        if (versionAuDepart !== versionSessionAdmin) return;

        afficherMessage(
            messageMissionsAdmin,
            "Impossible de charger les missions.",
            "erreur"
        );

    } finally {

        if (versionAuDepart === versionSessionAdmin) {
            btnActualiserMissionsAdmin.disabled = false;
        }
    }
}

btnActualiserMissionsAdmin.addEventListener(
    "click",
    chargerMissionsAdmin
);
/* =====================================
   CHARGEMENT DES CANDIDATURES ADMIN
===================================== */

async function chargerCandidaturesAdmin() {

    const versionAuDepart = versionSessionAdmin;

    btnActualiserCandidaturesAdmin.disabled = true;

    listeCandidaturesAdmin.replaceChildren();

    afficherMessage(
        messageCandidaturesAdmin,
        "Chargement des candidatures..."
    );

    try {

        const reponse = await fetch("/admin/candidatures", {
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

        const candidatures = await reponse.json();

        if (versionAuDepart !== versionSessionAdmin) return;

        if (!reponse.ok) {

            afficherMessage(
                messageCandidaturesAdmin,
                candidatures.erreur ||
                "Impossible de charger les candidatures.",
                "erreur"
            );

            return;
        }

        if (candidatures.length === 0) {

            afficherMessage(
                messageCandidaturesAdmin,
                "Aucune candidature reçue pour le moment."
            );

            return;
        }

        candidatures.forEach(candidature => {

            const carte = document.createElement("article");

            carte.classList.add("carte-candidature-admin");

            const titre = document.createElement("h3");

            titre.textContent = candidature.projet_titre;

            const entreprise = document.createElement("p");

            entreprise.textContent =
                "Entreprise : " + candidature.nom_donneur;

            const freelance = document.createElement("p");

            freelance.textContent =
                "Freelance : " + candidature.freelance_nom;

            const message = document.createElement("p");

            message.classList.add("message-freelance-admin");

            message.textContent =
                "Message : " +
                (candidature.message || "Aucun message");

            const date = document.createElement("p");

            date.textContent =
                "Date de candidature : " +
                candidature.date_candidature;

            const statut = document.createElement("span");

            statut.classList.add("statut-candidature-admin");

            statut.textContent = candidature.statut;
            // Vérifier le consentement du freelance
const transmissionAutorisee =
    candidature.consentement_transmission === 1 &&
    Boolean(candidature.date_consentement) &&
    Number.isFinite(Date.parse(candidature.date_consentement));

const consentement = document.createElement("p");

consentement.classList.add(
    "consentement-candidature-admin"
);

if (transmissionAutorisee) {

    consentement.classList.add("transmission-autorisee");

    consentement.textContent =
        "✓ Transmission autorisée";

} else {

    consentement.classList.add("transmission-non-autorisee");

    consentement.textContent =
        "⚠ Transmission non autorisée";

}

// Informations complémentaires
const informationConsentement =
    document.createElement("p");

informationConsentement.classList.add(
    "information-consentement-admin"
);

if (transmissionAutorisee) {

    informationConsentement.textContent =
        "Consentement enregistré le : " +
        new Date(candidature.date_consentement)
            .toLocaleString("fr-FR", {
                timeZone: "UTC"
            }) + " (UTC)";

} else {

    informationConsentement.textContent =
        "Ne pas transmettre cette candidature à l'entreprise.";

}

            carte.append(
    titre,
    entreprise,
    freelance,
    message,
    date,
    statut,
    consentement,
    informationConsentement
);
// =====================================
// ACTIONS ADMINISTRATIVES
// =====================================

const candidatureModifiable =
    candidature.statut === "En attente" &&
    candidature.statut_projet === "ouvert";

if (candidatureModifiable) {

    const actions = document.createElement("div");

    actions.classList.add("actions-candidature-admin");

    // Bouton Accepter
    if (transmissionAutorisee) {

        const boutonAccepter = document.createElement("button");

        boutonAccepter.type = "button";

        boutonAccepter.classList.add(
            "btn-accepter-candidature-admin"
        );

        boutonAccepter.textContent = "✓ Accepter";
        boutonAccepter.addEventListener("click", () => {

    traiterCandidatureAdmin(candidature, "accepter");

});

        actions.appendChild(boutonAccepter);
    }

    // Bouton Refuser
    const boutonRefuser = document.createElement("button");

    boutonRefuser.type = "button";

    boutonRefuser.classList.add(
        "btn-refuser-candidature-admin"
    );

    boutonRefuser.textContent = "✕ Refuser";
    boutonRefuser.addEventListener("click", () => {

    traiterCandidatureAdmin(candidature, "refuser");

});

    actions.appendChild(boutonRefuser);

    carte.appendChild(actions);
}
            listeCandidaturesAdmin.appendChild(carte);

        });

        afficherMessage(
            messageCandidaturesAdmin,
            candidatures.length + " candidature(s) reçue(s).",
            "succes"
        );

    } catch (err) {

        if (versionAuDepart !== versionSessionAdmin) return;

        afficherMessage(
            messageCandidaturesAdmin,
            "Impossible de charger les candidatures.",
            "erreur"
        );

    } finally {

        if (versionAuDepart === versionSessionAdmin) {

            btnActualiserCandidaturesAdmin.disabled = false;
        }
    }
}


/* ACTUALISATION DES CANDIDATURES */

btnActualiserCandidaturesAdmin.addEventListener(
    "click",
    chargerCandidaturesAdmin
);
// ========================================
// GESTION DES ENTREPRISES
// ========================================

const formEntrepriseAdmin =
    document.querySelector("#formEntrepriseAdmin");

const listeEntreprisesAdmin =
    document.querySelector("#listeEntreprisesAdmin");

const messageEntrepriseAdmin =
    document.querySelector("#messageEntrepriseAdmin");

const btnActualiserEntreprisesAdmin =
    document.querySelector("#btnActualiserEntreprisesAdmin");


// CHARGEMENT DES ENTREPRISES

async function chargerEntreprisesAdmin() {

    const versionAuDepart = versionSessionAdmin;

    listeEntreprisesAdmin.replaceChildren();

    try {    const reponse = await fetch("/admin/entreprises", {
            credentials: "include",
            cache: "no-store"
        });

        if (!reponse.ok) {
            throw new Error("Impossible de charger les entreprises.");
        }

        const entreprises = await reponse.json();
        if (versionAuDepart !== versionSessionAdmin) {
    return;
}

        if (entreprises.length === 0) {

            listeEntreprisesAdmin.textContent =
                "Aucune entreprise enregistrée.";

            return;
        }

        entreprises.forEach(entreprise => {

            const carte = document.createElement("article");
            carte.className = "carte-entreprise-admin";

            const titre = document.createElement("h3");
            titre.textContent = entreprise.raison_sociale;

            carte.appendChild(titre);

            const informations = [
                ["Identifiant", entreprise.id],
                ["RCCM", entreprise.rccm],
                ["NINEA", entreprise.ninea],
                ["Email", entreprise.email_professionnel],
                ["Représentant", entreprise.representant]
            ];

            informations.forEach(([label, valeur]) => {

                const ligne = document.createElement("p");

                ligne.textContent =
                    label + " : " + (valeur ?? "Non renseigné");

                carte.appendChild(ligne);

            });

            const statut = document.createElement("span");

            statut.className = entreprise.verifiee === 1
                ? "badge-entreprise-verifiee"
                : "entreprise-non-verifiee";

            statut.textContent = entreprise.verifiee === 1
                ? "✓ Entreprise vérifiée"
                : "Non vérifiée";

            carte.appendChild(statut);
            // CONTROLES DE VERIFICATION

const controles = document.createElement("div");
controles.className = "controles-entreprise-admin";

const criteres = [
    ["Existence juridique vérifiée", "existence_verifiee"],
    ["Représentant vérifié", "representant_verifie"],
    ["Contact professionnel vérifié", "contact_verifie"]
];

const cases = {};

criteres.forEach(([libelle, cle]) => {

    const label = document.createElement("label");

    const checkbox = document.createElement("input");

    checkbox.type = "checkbox";
    checkbox.checked = entreprise[cle] === 1;

    cases[cle] = checkbox;

    label.appendChild(checkbox);
    label.appendChild(document.createTextNode(" " + libelle));

    controles.appendChild(label);

});

const reference = document.createElement("textarea");

reference.placeholder = "Référence ou justification de la vérification";
reference.setAttribute("aria-label", "Référence de vérification");
reference.maxLength = 500;
reference.rows = 3;

controles.appendChild(reference);

const btnVerifier = document.createElement("button");

btnVerifier.type = "button";
btnVerifier.textContent = "Valider la vérification";
btnVerifier.disabled = entreprise.verifiee === 1;

const btnRetirer = document.createElement("button");

btnRetirer.type = "button";
btnRetirer.textContent = "Retirer la vérification";
btnRetirer.disabled = entreprise.verifiee !== 1;
async function modifierVerification(verifiee) {

    const versionAction = versionSessionAdmin;

    const justification = reference.value.trim();

    if (!justification) {

        alert("Veuillez renseigner une justification.");

        return;
    }

    if (verifiee === 1 &&
        Object.values(cases).some(caseControle => !caseControle.checked)) {

        alert("Les trois contrôles doivent être validés.");

        return;
    }

    const confirmation = confirm(
        verifiee === 1
            ? "Confirmer la vérification de cette entreprise ?"
            : "Confirmer le retrait du badge de cette entreprise ?"
    );

    if (!confirmation) {
        return;
    }

    btnVerifier.disabled = true;
    btnRetirer.disabled = true;

    try {

        const reponse = await fetch(
            `/admin/entreprises/${entreprise.id}/verification`,
            {
                method: "PATCH",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    verifiee: verifiee,
                    existence_verifiee:
                        cases.existence_verifiee.checked ? 1 : 0,
                    representant_verifie:
                        cases.representant_verifie.checked ? 1 : 0,
                    contact_verifie:
                        cases.contact_verifie.checked ? 1 : 0,
                    reference_verification: justification
                })
            }
        );

        const resultat = await reponse.json();

        if (versionAction !== versionSessionAdmin) {
            return;
        }

        if (!reponse.ok) {
            throw new Error(
                resultat.erreur || "Modification impossible."
            );
        }

        messageEntrepriseAdmin.textContent = resultat.message;

        await chargerEntreprisesAdmin();

    } catch (err) {

        if (versionAction === versionSessionAdmin) {

            messageEntrepriseAdmin.textContent = err.message;

        }

    } finally {

        if (versionAction === versionSessionAdmin) {

            btnVerifier.disabled = entreprise.verifiee === 1;
            btnRetirer.disabled = entreprise.verifiee !== 1;

        }

    }

}

btnVerifier.addEventListener("click", () => {
    modifierVerification(1);
});

btnRetirer.addEventListener("click", () => {
    modifierVerification(0);
});

controles.appendChild(btnVerifier);
controles.appendChild(btnRetirer);

carte.appendChild(controles);
// GESTION DES RATTACHEMENTS

const blocRattachement = document.createElement("div");
blocRattachement.className = "rattachement-entreprise-admin";

const titreRattachement = document.createElement("h4");
titreRattachement.textContent = "Gestion des rattachements";

const typeCible = document.createElement("select");
typeCible.setAttribute("aria-label", "Type de rattachement");

[
    ["client", "Compte client"],
    ["mission", "Mission"]
].forEach(([valeur, libelle]) => {

    const option = document.createElement("option");

    option.value = valeur;
    option.textContent = libelle;

    typeCible.appendChild(option);

});

const identifiantCible = document.createElement("input");

identifiantCible.type = "number";
identifiantCible.min = "1";
identifiantCible.step = "1";
identifiantCible.placeholder = "Identifiant";
identifiantCible.setAttribute("aria-label", "Identifiant de la cible");

const btnRattacher = document.createElement("button");

btnRattacher.type = "button";
btnRattacher.textContent = "Rattacher";

const btnDetacher = document.createElement("button");

btnDetacher.type = "button";
btnDetacher.textContent = "Détacher";

async function modifierRattachement(action) {

    const versionAction = versionSessionAdmin;

    const cibleId = Number(identifiantCible.value);
    const type = typeCible.value;

    if (!Number.isSafeInteger(cibleId) || cibleId <= 0) {

        alert("Veuillez renseigner un identifiant valide.");

        return;
    }

    const confirmation = confirm(
        `${action === "rattachement" ? "Rattacher" : "Détacher"} ` +
        `${type === "client" ? "le client" : "la mission"} ` +
        `n°${cibleId} ${action === "rattachement" ? "à" : "de"} ` +
        `l'entreprise ${entreprise.raison_sociale} ?`
    );

    if (!confirmation) {
        return;
    }

    btnRattacher.disabled = true;
    btnDetacher.disabled = true;

    try {

        const reponse = await fetch(
            `/admin/entreprises/${entreprise.id}/${action}`,
            {
                method: "PATCH",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    type: type,
                    cible_id: cibleId,
                    confirmation: true
                })
            }
        );

        const resultat = await reponse.json();

        if (versionAction !== versionSessionAdmin) {
            return;
        }

        if (!reponse.ok) {
            throw new Error(
                resultat.erreur || "Opération impossible."
            );
        }

        messageEntrepriseAdmin.textContent = resultat.message;

        identifiantCible.value = "";

        alert(resultat.message);

    } catch (err) {

        if (versionAction === versionSessionAdmin) {

            messageEntrepriseAdmin.textContent = err.message;

            alert(err.message);

        }

    } finally {

        if (versionAction === versionSessionAdmin) {

            btnRattacher.disabled = false;
            btnDetacher.disabled = false;

        }

    }

}

btnRattacher.addEventListener("click", () => {
    modifierRattachement("rattachement");
});

btnDetacher.addEventListener("click", () => {
    modifierRattachement("detachement");
});

blocRattachement.append(
    titreRattachement,
    typeCible,
    identifiantCible,
    btnRattacher,
    btnDetacher
);

carte.appendChild(blocRattachement);

            listeEntreprisesAdmin.appendChild(carte);

        });

   } catch (err) {

    if (versionAuDepart !== versionSessionAdmin) {
        return;
    }

    listeEntreprisesAdmin.textContent = err.message;

}

}


// ENREGISTREMENT D'UNE ENTREPRISE

formEntrepriseAdmin.addEventListener("submit", async (event) => {

    event.preventDefault();
    const versionAuDepart = versionSessionAdmin;

    const bouton = formEntrepriseAdmin.querySelector(
        'button[type="submit"]'
    );

    bouton.disabled = true;

    messageEntrepriseAdmin.textContent =
        "Enregistrement en cours...";

    const donnees = {
        raison_sociale:
            document.querySelector("#raisonSocialeEntreprise").value.trim(),

        rccm:
            document.querySelector("#rccmEntreprise").value.trim(),

        ninea:
            document.querySelector("#nineaEntreprise").value.trim(),

        email_professionnel:
            document.querySelector("#emailEntreprise").value.trim(),

        representant:
            document.querySelector("#representantEntreprise").value.trim()
    };

    try {

        const reponse = await fetch("/admin/entreprises", {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(donnees)
        });

        const resultat = await reponse.json();
        if (versionAuDepart !== versionSessionAdmin) {
    return;
}

        if (!reponse.ok) {
            throw new Error(resultat.erreur);
        }

        formEntrepriseAdmin.reset();

        messageEntrepriseAdmin.textContent =
            resultat.message;

        await chargerEntreprisesAdmin();

   } catch (err) {

    if (versionAuDepart === versionSessionAdmin) {
        messageEntrepriseAdmin.textContent = err.message;
    }

} finally {

    if (versionAuDepart === versionSessionAdmin) {
        bouton.disabled = false;
    }

}

});


// ACTUALISATION MANUELLE

btnActualiserEntreprisesAdmin.addEventListener(
    "click",
    chargerEntreprisesAdmin
);
