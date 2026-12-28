
// ==================================================
// SÉLECTION DES ÉLÉMENTS
// ==================================================

// Formulaire de contact
const formulaire = document.getElementById("formContact");
const nom = document.querySelector("#nom");
const email = document.querySelector("#email");
const message = document.querySelector("#message");
const messageErreur = document.querySelector("#messageErreur");
let utilisateurConnecte = null;
let versionSession = 0;
// Candidatures du freelance connecté
let candidaturesFreelance = [];
let candidaturesFreelanceChargees = false;
// Formulaire de projet
const publierProjet = document.querySelector("#publierProjet");
const titreProjet = document.querySelector("#titreProjet");
const descriptionProjet = document.querySelector("#descriptionProjet");
const budgetProjet = document.querySelector("#budgetProjet");
const categorieProjet = document.querySelector("#categorieProjet");

const projetsGrid = document.getElementById("projetsGrid");
const formProjet = document.querySelector("#formProjet");
const messageProjet = document.querySelector("#messageProjet");

// Messages d'erreur projet
const erreurTitre = document.querySelector("#erreurTitre");
const erreurDescription = document.querySelector("#erreurDescription");
const erreurBudget = document.querySelector("#erreurBudget");
const erreurCategorie = document.querySelector("#erreurCategorie");

// Recherche et filtre projets
const aucunProjet = document.querySelector("#aucunProjet");
const compteurProjets = document.querySelector("#compteurProjets");

// Freelances
const boutonsProfil = document.querySelectorAll(".voir-profil");
const freelancesGrid = document.getElementById("freelancesGrid");
const cartesFreelances = freelancesGrid.querySelectorAll("article");
const aucunFreelance = document.querySelector("#aucunFreelance");
const compteurFreelances = document.querySelector("#compteurFreelances");
const boutonsContacter =
    document.querySelectorAll(".contacter-freelance");


// ==================================================
// LOCALSTORAGE
// ==================================================

let projetsSauvegardes =
    JSON.parse(localStorage.getItem("projets")) || [];


// ==================================================
// PROFILS DES FREELANCES
// ==================================================

boutonsProfil.forEach(function(bouton) {

    bouton.addEventListener("click", function() {

        const carteFreelance =
            bouton.closest("article");

        const details =
            carteFreelance.querySelector(".details-profil");

        details.hidden = !details.hidden;

        bouton.textContent =
            details.hidden
                ? "Voir le profil"
                : "Masquer le profil";
    });

});


// ==================================================
// CONTACT DES FREELANCES
// ==================================================

boutonsContacter.forEach(function(bouton) {

    const carteFreelance =
        bouton.closest("article");

    const formulaireContact =
        carteFreelance.querySelector(
            ".form-contact-freelance"
        );

    const envoyerMessage =
        carteFreelance.querySelector(
            ".envoyer-message"
        );

    const messageFreelance =
        carteFreelance.querySelector(
            ".message-freelance"
        );

    const messageSucces =
        carteFreelance.querySelector(
            ".message-succes-freelance"
        );


    // Ouvrir / fermer
    bouton.addEventListener("click", function() {

        formulaireContact.hidden =
            !formulaireContact.hidden;

        bouton.textContent =
            formulaireContact.hidden
                ? "Contacter"
                : "Fermer";
    });


    // Effacer l'ancien succès
    messageFreelance.addEventListener(
        "input",
        function() {

            messageSucces.textContent = "";

        }
    );


    // Envoyer le message
    envoyerMessage.addEventListener(
        "click",
        function() {

            const messageUtilisateur =
                messageFreelance.value.trim();

            if (messageUtilisateur === "") {

                alert("Veuillez écrire un message.");
                return;
            }

            const nomFreelance =
                carteFreelance
                    .querySelector("h3")
                    .textContent;

            messageSucces.textContent =
                "Message envoyé à "
                + nomFreelance
                + " !";

            messageFreelance.value = "";
        }
    );

});


let versionChargementFreelances = 0;

const LIMITE_FREELANCES_ACCUEIL = 3;

async function chargerFreelances() {

    const versionAuDepart = ++versionChargementFreelances;

    const voirTousFreelances =
        document.querySelector("#voirTousFreelances");

    try {

        const reponse = await fetch("/freelances", {
            method: "GET",
            credentials: "include",
            cache: "no-store"
        });

        const freelances = await reponse.json();

        // Ignorer une ancienne réponse
        if (versionAuDepart !== versionChargementFreelances) {
            return;
        }

        if (!reponse.ok || !Array.isArray(freelances)) {
            throw new Error(
                "Impossible de charger les freelances."
            );
        }

        // Vider les anciennes cartes
        freelancesGrid.replaceChildren();

        // Nombre total de profils publics
        const totalFreelances = freelances.length;

        // Limiter l'accueil à trois profils
        const apercuFreelances = freelances.slice(
            0,
            LIMITE_FREELANCES_ACCUEIL
        );

        // Créer les cartes de l'aperçu
        apercuFreelances.forEach(function(freelance) {

            const carte = creerCarteFreelance(
    freelance,
    utilisateurConnecte?.role ?? null
);

            freelancesGrid.appendChild(carte);

        });

        // Actualiser le compteur
        compteurFreelances.textContent =
            totalFreelances === 1
                ? "1 freelance disponible"
                : totalFreelances + " freelances disponibles";

        // Message en l'absence de profils
        aucunFreelance.hidden = totalFreelances !== 0;

        // Actualiser le lien vers l'annuaire
        if (voirTousFreelances) {

            voirTousFreelances.textContent =
                "Voir tous les freelances (" +
                totalFreelances + ") →";

        }

    } catch (erreur) {

        if (versionAuDepart !== versionChargementFreelances) {
            return;
        }

        freelancesGrid.replaceChildren();

        compteurFreelances.textContent =
            "Impossible de charger les freelances.";

        aucunFreelance.hidden = true;

        if (voirTousFreelances) {
            voirTousFreelances.textContent =
                "Voir tous les freelances";
        }

        console.error(
            "Erreur chargement freelances :",
            erreur
        );

    }
}
// ==================================================
// CANDIDATURE AUX PROJETS
// ==================================================
async function chargerStatistiquesClient() {

    console.log("Chargement des statistiques client lancé !");

    try {
        const reponse = await fetch(
            "/client/statistiques",
            {
                credentials: "include"
            }
        );

        if (!reponse.ok) {
            throw new Error("Impossible de charger les statistiques.");
        }

        const statistiques = await reponse.json();

        console.log("Statistiques reçues :", statistiques);

        document.getElementById("totalProjetsClient").textContent =
            statistiques.totalProjets;

        document.getElementById("totalCandidaturesClient").textContent =
            statistiques.totalCandidatures;

        document.getElementById("totalProjetsTermines").textContent =
            statistiques.projetsTermines;

        console.log(
            "Compteurs affichés :",
            statistiques.totalProjets,
            statistiques.totalCandidatures,
            statistiques.projetsTermines
        );

    } catch (erreur) {
        console.error("Erreur statistiques client :", erreur.message);
    }
}



/* =====================================
   AFFICHAGE DES CANDIDATURES REÇUES
===================================== */

async function chargerCandidaturesClient() {
// Mémoriser le client au début du chargement
const clientIdAuDepart = utilisateurConnecte?.id;
const versionAuDepart = versionSession;

    const liste = document.getElementById("listeCandidaturesClient");
    const message = document.getElementById("messageCandidaturesClient");

    if (!liste || !message) {
        console.error("Éléments HTML des candidatures introuvables.");
        return;
    }

    liste.replaceChildren();
    message.textContent = "Chargement des candidatures...";

    try {
        const reponse = await fetch(
            "/client/candidatures",
            {
                credentials: "include"
            }
        );

        if (!reponse.ok) {
            throw new Error("Impossible de charger les candidatures.");
        }

        const candidatures = await reponse.json();
        // Vérifier que le client connecté n'a pas changé
// Ignorer les réponses des anciennes sessions
if (
    !clientIdAuDepart ||
    utilisateurConnecte?.id !== clientIdAuDepart ||
    versionSession !== versionAuDepart
) {
    return;
}

        console.log("Candidatures reçues :", candidatures);

        message.textContent = "";

        if (candidatures.length === 0) {
            message.textContent =
                "Aucune candidature reçue pour le moment.";
            return;
        }

        candidatures.forEach((candidature) => {

            const carte = document.createElement("article");
            carte.classList.add("carte-candidature");

            const titre = document.createElement("h4");
            titre.textContent = candidature.projet_titre;

            const texte = document.createElement("p");
            texte.textContent = candidature.message;

            const statut = document.createElement("p");

function afficherStatut() {

    statut.textContent = "Statut : " + candidature.statut;

    statut.classList.remove(
        "statut-attente",
        "statut-acceptee",
        "statut-refusee"
    );

    if (candidature.statut === "En attente") {
        statut.classList.add("statut-attente");

    } else if (candidature.statut === "Acceptée") {
        statut.classList.add("statut-acceptee");

    } else if (candidature.statut === "Refusée") {
        statut.classList.add("statut-refusee");
    }
}

afficherStatut();


carte.appendChild(titre);
carte.appendChild(texte);
carte.appendChild(statut);

// Boutons visibles uniquement pour les candidatures en attente
if (candidature.statut === "En attente") {

    const boutonAccepter = document.createElement("button");
    boutonAccepter.textContent = "Accepter";
    boutonAccepter.classList.add("btn-accepter");

    const boutonRefuser = document.createElement("button");
    boutonRefuser.textContent = "Refuser";
    boutonRefuser.classList.add("btn-refuser");

async function traiterCandidature(action) {

    let messageRefus = "";

    // 1. Demander un message facultatif en cas de refus
    if (action === "refuser") {

        const saisie = window.prompt(
            "Message au freelance (facultatif, 500 caractères maximum).\n\nLaissez vide pour refuser sans message.",
            ""
        );

        // Annuler le refus
        if (saisie === null) return;

        messageRefus = saisie.trim();

        if (messageRefus.length > 500) {
            alert("Le message ne doit pas dépasser 500 caractères.");
            return;
        }
    }

    // 2. Confirmer la décision
    const confirmation = confirm(
        `Voulez-vous vraiment ${action} cette candidature ?`
    );

    if (!confirmation) return;

    boutonAccepter.disabled = true;
    boutonRefuser.disabled = true;

    try {

        // 3. Préparer la requête
        const options = {
            method: "PATCH",
            credentials: "include"
        };

        // Ajouter le message uniquement pour un refus
        if (action === "refuser") {

            options.headers = {
                "Content-Type": "application/json"
            };

            options.body = JSON.stringify({
                message_refus: messageRefus
            });
        }

        // 4. Envoyer la décision au serveur
        const reponse = await fetch(
            `/candidatures/${candidature.id}/${action}`,
            options
        );

        const resultat = await reponse.json();

        if (
            utilisateurConnecte?.id !== clientIdAuDepart ||
            versionSession !== versionAuDepart
        ) {
            return;
        }

        if (!reponse.ok) {
            throw new Error(
                resultat.erreur ||
                "Impossible de traiter la candidature."
            );
        }

        candidature.statut = resultat.statut;
        afficherStatut();

        boutonAccepter.remove();
        boutonRefuser.remove();

        // Actualiser les candidatures reçues
        await chargerCandidaturesClient();

        // Actualiser les statistiques du client
        await chargerStatistiquesClient();

        // Actualiser les cartes publiques
        await chargerProjets();

        if (
            utilisateurConnecte?.id !== clientIdAuDepart ||
            versionSession !== versionAuDepart
        ) {
            return;
        }

        alert("Statut de la candidature mis à jour !");

    } catch (erreur) {

        if (
            utilisateurConnecte?.id !== clientIdAuDepart ||
            versionSession !== versionAuDepart
        ) {
            return;
        }

        console.error("Erreur candidature :", erreur);
        alert(erreur.message);

        boutonAccepter.disabled = false;
        boutonRefuser.disabled = false;
    }
}

    boutonAccepter.addEventListener("click", function () {
        traiterCandidature("accepter");
    });

    boutonRefuser.addEventListener("click", function () {
        traiterCandidature("refuser");
    });

    carte.appendChild(boutonAccepter);
    carte.appendChild(boutonRefuser);
}

liste.appendChild(carte);

        });

    } catch (erreur) {

    // Ignorer les erreurs des anciennes sessions
    if (
        !clientIdAuDepart ||
        utilisateurConnecte?.id !== clientIdAuDepart ||
        versionSession !== versionAuDepart
    ) {
        return;
    }

    console.error(
        "Erreur candidatures client :",
        erreur.message
    );

    message.textContent =
        "Erreur lors du chargement des candidatures.";
}
}


// ==================================================
// CRÉATION D'UNE CARTE PROJET
// ==================================================

function afficherProjetSauvegarde(projet) {

    projetsGrid.appendChild(creerCarteProjet(projet));

}



// ==================================================
// ACTIVE LES CANDIDATURES DES PROJETS HTML
// ==================================================

document
    .querySelectorAll("#projetsGrid article")
    .forEach(function(carteProjet) {

        // Les cartes dynamiques ont déjà été activées.
        // On active seulement les cartes HTML.
      if (
    !carteProjet.querySelector(
        ".btn-supprimer"
    )
) {

const projetExemple = JSON.parse(
    localStorage.getItem(
        "projetExemple-" +
        carteProjet.querySelector("h3").textContent.trim()
    )
) || {
    candidatures: 0,
    listeCandidatures: [],
    cleSauvegarde:
        "projetExemple-" +
        carteProjet.querySelector("h3").textContent.trim()
};


activerCandidature(
    carteProjet,
    projetExemple
);
}

    });

// ==================================================
// FORMULAIRE DE CONTACT PRINCIPAL
// ==================================================
formulaire.addEventListener("submit", async function(event) {

    event.preventDefault();

    const nomUtilisateur = nom.value.trim();
    const emailUtilisateur = email.value.trim();
    const messageUtilisateur = message.value.trim();

    const boutonEnvoyer =
        formulaire.querySelector('button[type="submit"]');

    // Fonction d'affichage des messages
    function afficherMessage(texte, type) {
        messageErreur.textContent = texte;
        messageErreur.classList.remove("erreur", "succes");
        messageErreur.classList.add(type);
    }

    // Validation du nom
    if (!nomUtilisateur || nomUtilisateur.length > 100) {
        afficherMessage(
            "Veuillez saisir un nom valide.",
            "erreur"
        );
        return;
    }

    // Validation de l'email
    const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
        emailUtilisateur.length > 254 ||
        !regexEmail.test(emailUtilisateur)
    ) {
        afficherMessage(
            "Veuillez saisir une adresse email valide.",
            "erreur"
        );
        return;
    }

    // Validation du message
    if (!messageUtilisateur || messageUtilisateur.length > 3000) {
        afficherMessage(
            "Votre message doit contenir entre 1 et 3000 caractères.",
            "erreur"
        );
        return;
    }

    // Empêcher les envois multiples
    if (formulaire.dataset.envoiEnCours === "true") {
        return;
    }

    formulaire.dataset.envoiEnCours = "true";

    if (boutonEnvoyer) {
        boutonEnvoyer.disabled = true;
    }

    messageErreur.classList.remove("erreur", "succes");
    messageErreur.textContent = "Envoi en cours...";

    try {

        const reponse = await fetch("/contact", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                nom: nomUtilisateur,
                email: emailUtilisateur,
                message: messageUtilisateur
            })
        });

        const resultat = await reponse.json();

        if (!reponse.ok) {
            afficherMessage(
                resultat.erreur || "Impossible d'envoyer votre message.",
                "erreur"
            );
            return;
        }

                afficherMessage(
            resultat.message,
            "succes"
        );

        formulaire.reset();

        // Effacer le message de réussite après 5 secondes
        setTimeout(() => {

            if (
                messageErreur.classList.contains("succes") &&
                messageErreur.textContent === resultat.message
            ) {
                messageErreur.textContent = "";
                messageErreur.classList.remove("succes");
            }

        }, 5000);

    } catch (erreur) {

        afficherMessage(
            "Impossible de contacter le serveur. Veuillez réessayer.",
            "erreur"
        );

    } finally {

        formulaire.dataset.envoiEnCours = "false";

        if (boutonEnvoyer) {
            boutonEnvoyer.disabled = false;
        }
    }
});
// ==================================================
// OUVERTURE DU FORMULAIRE PROJET
// ==================================================

publierProjet.addEventListener(
    "click",
    function(event) {

        event.preventDefault();

        // Vérifier que l'utilisateur est un client
        if (utilisateurConnecte?.role !== "client") {
            return;
        }

        formProjet.hidden = false;

        messageProjet.textContent = "";
    }
);
// =====================================
// AFFICHAGE DE LA DATE DE DÉBUT
// =====================================

const debutMissionProjet = document.getElementById("debutMissionProjet");
const blocDatePrecise = document.getElementById("blocDatePrecise");
const datePreciseProjet = document.getElementById("datePreciseProjet");

debutMissionProjet.addEventListener("change", function () {

    if (debutMissionProjet.value === "À une date précise") {
        blocDatePrecise.hidden = false;
    } else {
        blocDatePrecise.hidden = true;
        datePreciseProjet.value = "";
    }

});

// ==================================================
// TYPE DE DONNEUR DE MISSION
// ==================================================

const typeDonneurProjet =
    document.getElementById("typeDonneurProjet");

const nomDonneurProjet =
    document.getElementById("nomDonneurProjet");

const labelNomDonneurProjet =
    document.getElementById("labelNomDonneurProjet");

function actualiserLibelleDonneur() {

    if (typeDonneurProjet.value === "particulier") {

        labelNomDonneurProjet.textContent =
            "Prénom et nom *";

        nomDonneurProjet.placeholder =
            "Ex : Mamadou Diop";

    } else if (typeDonneurProjet.value === "organisation") {

        labelNomDonneurProjet.textContent =
            "Nom de l'entreprise ou de l'organisation *";

        nomDonneurProjet.placeholder =
            "Ex : Dakar Digital";

    } else {

        labelNomDonneurProjet.textContent =
            "Nom du donneur de mission *";

        nomDonneurProjet.placeholder =
            "Votre nom ou celui de votre organisation";
    }
}

typeDonneurProjet.addEventListener(
    "change",
    actualiserLibelleDonneur
);

formProjet.addEventListener("reset", function() {
    setTimeout(actualiserLibelleDonneur, 0);
});

actualiserLibelleDonneur();

// ==================================================
// PUBLICATION D'UN PROJET
// ==================================================

formProjet.addEventListener(
    "submit",
    async function(event) {

        event.preventDefault();
        console.log("TEST KTT : formulaire déclenché !");

        // Récupérer les informations du donneur de mission
const typeDonneur =
    document.getElementById("typeDonneurProjet").value;

const nomDonneur =
    document.getElementById("nomDonneurProjet").value.trim();
    const telephoneDonneur = document.getElementById("telephoneDonneurProjet").value.trim();


        const titre =
            titreProjet.value;

        const description =
            descriptionProjet.value;

        const budget =
            budgetProjet.value;
            const devise =
    document.getElementById("deviseProjet").value;

        const categorie =
            categorieProjet.value;
            console.log(
    "CATÉGORIE ENVOYÉE AU SERVEUR :",
    JSON.stringify(categorie)
    );
     const localisation =
    document.getElementById("localisationProjet").value.trim();
    const langues =
    document.getElementById("languesProjet").value.trim();

// =========================
// DATE DE DÉBUT DE LA MISSION
// =========================

const debutMission = debutMissionProjet.value;

const datePrecise = datePreciseProjet.value;

        let formulaireValide = true;
        // VALIDATION DU DONNEUR DE MISSION

if (!["particulier", "organisation"].includes(typeDonneur)) {
    alert("Veuillez choisir un type de donneur de mission valide.");
    formulaireValide = false;
}

if (nomDonneur === "" || nomDonneur.length > 150) {
    alert("Veuillez renseigner un nom valide de 150 caractères maximum.");
    formulaireValide = false;
}


        // Efface les anciennes erreurs
        erreurTitre.textContent = "";
        erreurDescription.textContent = "";
        erreurBudget.textContent = "";
        erreurCategorie.textContent = "";

        // =========================
// VALIDATION DATE DE DÉBUT
// =========================

datePreciseProjet.setCustomValidity("");

if (
    debutMission === "À une date précise" &&
    datePrecise === ""
) {
    datePreciseProjet.setCustomValidity(
        "Veuillez choisir une date de début."
    );

    datePreciseProjet.reportValidity();

    formulaireValide = false;
}


        // Titre
        if (titre.trim() === "") {

            erreurTitre.textContent =
                "Veuillez saisir un titre.";

            erreurTitre.classList.add(
                "erreur"
            );

            formulaireValide = false;
        }


        // Description
        if (
            description.trim() === ""
        ) {

            erreurDescription.textContent =
                "Veuillez saisir une description.";

            erreurDescription.classList.add(
                "erreur"
            );

            formulaireValide = false;
        }


       // Budget facultatif
if (
    budgetProjet.validity.badInput ||
    (
        budget.trim() !== "" &&
        (
            !Number.isFinite(Number(budget)) ||
            Number(budget) < 1
        )
    )
) {

    erreurBudget.textContent =
        "Veuillez saisir un budget valide.";

    erreurBudget.classList.add(
        "erreur"
    );

    formulaireValide = false;
}
        // Catégorie
        if (categorie === "") {

            erreurCategorie.textContent =
                "Veuillez choisir une catégorie.";

            erreurCategorie.classList.add(
                "erreur"
            );

            formulaireValide = false;
        }


        if (!formulaireValide) {
            return;
        }

const projetAPI = {
    titre: titre.trim(),
    description: description.trim(),
    budget: budget.trim() === "" ? null : Number(budget),
    devise: devise,
    categorie: categorie,
    localisation: localisation,
    langues: langues || null,

    // DONNEUR DE MISSION
    type_donneur: typeDonneur,
    nom_donneur: nomDonneur,
    telephone_donneur: telephoneDonneur || null,

    // DATE DE DÉBUT
    debutMission: debutMission,
    datePrecise: datePrecise,
    statut: "Ouvert"
};


// Création de l'objet projet
const projet = {
    id: null,
    titre: titre.trim(),
    description: description.trim(),
    budget: projetAPI.budget,
    categorie: categorie,
    localisation: localisation,
    type_donneur: typeDonneur,
    nom_donneur: nomDonneur,
    debut_mission: debutMission,
    date_precise: datePrecise,
    statut: "Ouvert",
    candidatures: 0
};

try {

   await fetch("/projets", {
    method: "POST",

    // Envoyer le cookie de session au serveur
    credentials: "include",

    headers: {
        "Content-Type": "application/json"
    },

    body: JSON.stringify(projetAPI)
})


.then(async function(response) {

    const data = await response.json();

    if (!response.ok) {
        console.error("Code HTTP :", response.status);
        console.error("Réponse API :", data);

        throw new Error(
            data.erreur || "Erreur lors de la publication du projet"
        );
    }

    return data;
})

.then(async function(data) {
    console.log("Réponse du serveur :", data);
    console.log("ID SQLite du projet :", data.id);

    // Récupérer l'identifiant du projet enregistré
    projet.id = data.id;

    // Identifier le propriétaire pour l'affichage
    projet.client_id = utilisateurConnecte.id;

    // Actualiser les compteurs du tableau de bord client
    await chargerStatistiquesClient();
});
} catch (erreur) {
    console.error("Erreur API :", erreur);

    messageProjet.textContent =
        "Impossible de publier le projet. Veuillez réessayer.";

    messageProjet.classList.remove("succes");
    messageProjet.classList.add("erreur");

    return;
}

        // Création de l'objet projet



        // Sauvegarde
        /*
        projetsSauvegardes.push(
            projet
        );

        localStorage.setItem(
            "projets",
            JSON.stringify(
                projetsSauvegardes
            )
        );
        */


    // Recharger les missions depuis SQLite
await chargerProjets();
        // ==================================================
// CHARGEMENT DES PROJETS SAUVEGARDÉS
// ==================================================


        // Réinitialisation
        formProjet.reset();
        formProjet.hidden = true;


            // Succès
        messageProjet.textContent =
            "Votre projet a bien été publié !";

        messageProjet.classList.remove("erreur");

        messageProjet.classList.add("succes");

        // Masquer le message après 5 secondes
        setTimeout(function () {
            if (
                messageProjet.textContent ===
                "Votre projet a bien été publié !"
            ) {
                messageProjet.textContent = "";
            }
        }, 5000);

        filtrerProjets();
    }
);


// ==================================================
// COMPTEUR GLOBAL DES MISSIONS
// ==================================================

function filtrerProjets() {

    const nombreTotal = toutesLesMissions.length;

    compteurProjets.textContent =
        nombreTotal === 1
            ? "1 mission disponible"
            : nombreTotal + " missions disponibles";

    aucunProjet.hidden = nombreTotal !== 0;

    // Actualiser le lien vers l'annuaire
    const lienAnnuaire =
        document.getElementById("voirToutesMissions");

    if (lienAnnuaire) {

        lienAnnuaire.textContent =
            "Voir toutes les missions (" + nombreTotal + ") →";

    }

}

// ==================================================
// CHARGEMENT INITIAL DES FREELANCES
// ==================================================


// =========================
// CHARGEMENT DES PROJETS
// =========================
// Aperçu des missions sur la page d'accueil
// =========================
// GESTION DES BOUTONS PROJETS
// =========================

function actualiserBoutonsSuppression() {

    publierProjet.hidden = !(
        utilisateurConnecte?.role === "client"
    );

    if (utilisateurConnecte?.role !== "client") {
        formProjet.hidden = true;
    }

    const sectionProfil = document.querySelector("#monProfilFreelance");
    const formulaireProfil = document.querySelector("#formProfilFreelance");
    const messageProfil = document.querySelector("#messageProfilFreelance");

    const estFreelanceConnecte =
        utilisateurConnecte?.role === "freelance";

    sectionProfil.hidden = !estFreelanceConnecte;

    if (!estFreelanceConnecte) {
        formulaireProfil.reset();
        messageProfil.textContent = "";
    }

    actualiserBoutonsMissions();

}

const LIMITE_MISSIONS_ACCUEIL = 3;

let toutesLesMissions = [];

async function chargerProjets() {

    try {

        const reponse = await fetch("/projets");

        if (!reponse.ok) {
            throw new Error("Impossible de charger les projets.");
        }

        const projets = await reponse.json();

        // Conserver toutes les missions
        toutesLesMissions = projets;

        // Vider les anciennes cartes
        projetsGrid.replaceChildren();

        // Afficher trois missions maximum
        projets.slice(0, LIMITE_MISSIONS_ACCUEIL)
            .forEach((projet) => {

                projet.candidatures =
                    Number(projet.candidatures) || 0;

                projetsGrid.appendChild(
                    creerCarteProjet(projet)
                );

            });

        // Actualiser les boutons
        actualiserBoutonsSuppression();

        // Appliquer les filtres
        filtrerProjets();

    } catch (erreur) {

        console.error(
            "Erreur de chargement des projets :",
            erreur.message
        );

    }
}

// Charger les projets au démarrage de la page
chargerProjets();

// =====================================
// NOTIFICATIONS DES NOUVELLES MISSIONS
// =====================================

const notificationsFreelance = document.getElementById(
    "notificationsFreelance"
);

const formNotificationsMissions = document.getElementById(
    "formNotificationsMissions"
);

const notificationsMissions = document.getElementById(
    "notificationsMissions"
);

const enregistrerNotifications = document.getElementById(
    "enregistrerNotifications"
);

const messageNotificationsMissions = document.getElementById(
    "messageNotificationsMissions"
);

// Charger la préférence enregistrée

async function chargerNotificationsMissions() {

    if (utilisateurConnecte?.role !== "freelance") {
        return;
    }

    const versionAuDepart = versionSession;

    notificationsFreelance.hidden = false;
    notificationsMissions.checked = false;
    notificationsMissions.disabled = true;
    enregistrerNotifications.disabled = true;

    messageNotificationsMissions.textContent = "Chargement...";
    messageNotificationsMissions.style.color = "#4B5563";

    try {

        const reponse = await fetch("/notifications-missions", {
            credentials: "include",
            cache: "no-store"
        });

        const resultat = await reponse.json();

        if (versionAuDepart !== versionSession) {
            return;
        }

        if (!reponse.ok) {
            throw new Error(resultat.erreur);
        }

        notificationsMissions.checked =
            resultat.notifications_missions === 1;

        notificationsMissions.disabled = false;
        enregistrerNotifications.disabled = false;

        messageNotificationsMissions.textContent = "";

    } catch (erreur) {

        if (versionAuDepart !== versionSession) {
            return;
        }

        messageNotificationsMissions.textContent =
            "Impossible de charger vos préférences.";

        messageNotificationsMissions.style.color = "red";
    }
}

// Enregistrer la préférence

formNotificationsMissions.addEventListener("submit", async function (event) {

    event.preventDefault();

    if (
        utilisateurConnecte?.role !== "freelance" ||
        enregistrerNotifications.disabled
    ) {
        return;
    }

    const versionAuDepart = versionSession;

    const preference = notificationsMissions.checked ? 1 : 0;

    notificationsMissions.disabled = true;
    enregistrerNotifications.disabled = true;

    messageNotificationsMissions.textContent = "Enregistrement...";
    messageNotificationsMissions.style.color = "#4B5563";

    try {

        const reponse = await fetch("/notifications-missions", {
            method: "PUT",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                notifications_missions: preference
            })
        });

        const resultat = await reponse.json();

        if (versionAuDepart !== versionSession) {
            return;
        }

        if (!reponse.ok) {
            throw new Error(resultat.erreur);
        }

        notificationsMissions.checked =
            resultat.notifications_missions === 1;
messageNotificationsMissions.textContent = resultat.message;
messageNotificationsMissions.style.color = "green";

// Annuler le minuteur précédent
clearTimeout(minuterieNotifications);

// Effacer le message après 5 secondes
minuterieNotifications = setTimeout(() => {

    if (versionAuDepart === versionSession) {
        messageNotificationsMissions.textContent = "";
    }

}, 5000);

    } catch (erreur) {

        if (versionAuDepart !== versionSession) {
            return;
        }
         clearTimeout(minuterieNotifications);
        messageNotificationsMissions.textContent =
            erreur.message || "Impossible d'enregistrer vos préférences.";

        messageNotificationsMissions.style.color = "red";

    } finally {

        if (versionAuDepart === versionSession) {

            notificationsMissions.disabled = false;
            enregistrerNotifications.disabled = false;

        }
    }

});

/* ==========================================
   CHARGEMENT DU PROFIL PROFESSIONNEL
========================================== */
let minuterieNotifications = null;
async function chargerMonProfil() {

    // Vérifier le rôle du compte connecté
    if (utilisateurConnecte?.role !== "freelance") {
        return;
    }

    // Mémoriser la session actuelle
    const freelanceIdAuDepart = utilisateurConnecte.id;
    const versionAuDepart = versionSession;

    const formulaire = document.getElementById("formProfilFreelance");
    const message = document.getElementById("messageProfilFreelance");

    // Vérifier que la session n'a pas changé
    function sessionToujoursValide() {
        return (
            versionSession === versionAuDepart &&
            utilisateurConnecte?.role === "freelance" &&
            Number(utilisateurConnecte.id) === Number(freelanceIdAuDepart)
        );
    }

    // Réinitialiser et désactiver le formulaire
    formulaire.reset();

    const champs = formulaire.querySelectorAll(
        "input, textarea, button"
    );

    champs.forEach(champ => {
        champ.disabled = true;
    });

    message.textContent = "Chargement de votre profil...";
    message.style.color = "#6B7280";

    try {

        const reponse = await fetch("/mon-profil", {
            method: "GET",
            credentials: "include",
            cache: "no-store"
        });

        const donnees = await reponse.json();

        // Ignorer la réponse si la session a changé
        if (!sessionToujoursValide()) {
            return;
        }

        if (!reponse.ok) {
            throw new Error(
                donnees.erreur || "Impossible de charger votre profil."
            );
        }

        const profil = donnees.profil;

        // Remplir le formulaire si un profil existe
        if (profil) {

            // Informations professionnelles
            document.getElementById("specialiteProfil").value =
                profil.specialite || "";

            document.getElementById("competencesProfil").value =
                profil.competences || "";

            document.getElementById("presentationProfil").value =
                profil.presentation || "";

            document.getElementById("localisationProfil").value =
                profil.localisation || "";

            // Liens professionnels V1.1
            document.getElementById("portfolioProfil").value =
                profil.portfolio || "";

            document.getElementById("linkedinProfil").value =
                profil.linkedin || "";

            document.getElementById("githubProfil").value =
                profil.github || "";

            // Coordonnées professionnelles
            document.getElementById("emailProfessionnelProfil").value =
                profil.email_professionnel || "";

            document.getElementById("telephoneProfil").value =
                profil.telephone || "";

            // Autorisations de publication V1.1
            document.getElementById("emailPublic").checked =
                Number(profil.email_public) === 1;

            document.getElementById("telephonePublic").checked =
                Number(profil.telephone_public) === 1;

            // Visibilité générale du profil
            document.getElementById("profilPublic").checked =
                Number(profil.profil_public) === 1;
        }

        message.textContent = "";

        // Réactiver le formulaire après un chargement réussi
        champs.forEach(champ => {
            champ.disabled = false;
        });

    } catch (erreur) {

        if (!sessionToujoursValide()) {
            return;
        }

        message.textContent = erreur.message;
        message.style.color = "#DC2626";

        console.error("Erreur chargement profil :", erreur);
    }
}
/* ==========================================
   ENREGISTREMENT DU PROFIL PROFESSIONNEL
========================================== */

document.getElementById("formProfilFreelance")
    .addEventListener("submit", async function(event) {

    event.preventDefault();

    // Vérifier le rôle du compte connecté
    if (utilisateurConnecte?.role !== "freelance") {
        return;
    }

    const formulaire = this;
    const message = document.getElementById("messageProfilFreelance");
    const bouton = document.getElementById("enregistrerProfil");

    // Empêcher les enregistrements multiples
    if (bouton.disabled) {
        return;
    }

    // Mémoriser la session actuelle
    const freelanceIdAuDepart = utilisateurConnecte.id;
    const versionAuDepart = versionSession;

    function sessionToujoursValide() {
        return (
            versionSession === versionAuDepart &&
            utilisateurConnecte?.role === "freelance" &&
            Number(utilisateurConnecte.id) === Number(freelanceIdAuDepart)
        );
    }

    // Récupérer les informations du formulaire
    const profil = {

        specialite:
            document.getElementById("specialiteProfil").value.trim(),

        competences:
            document.getElementById("competencesProfil").value.trim(),

        presentation:
            document.getElementById("presentationProfil").value.trim(),

        localisation:
            document.getElementById("localisationProfil").value.trim(),

        // Liens professionnels V1.1
        portfolio:
            document.getElementById("portfolioProfil").value.trim(),

        linkedin:
            document.getElementById("linkedinProfil").value.trim(),

        github:
            document.getElementById("githubProfil").value.trim(),

        // Coordonnées professionnelles
        email_professionnel:
            document.getElementById("emailProfessionnelProfil").value.trim(),

        telephone:
            document.getElementById("telephoneProfil").value.trim(),

        // Autorisations de publication V1.1
        email_public:
            document.getElementById("emailPublic").checked ? 1 : 0,

        telephone_public:
            document.getElementById("telephonePublic").checked ? 1 : 0,

        // Visibilité générale
        profil_public:
            document.getElementById("profilPublic").checked ? 1 : 0
    };

    // Vérifier les champs obligatoires
    if (
        !profil.specialite ||
        !profil.competences ||
        !profil.presentation ||
        !profil.localisation
    ) {
        message.textContent =
            "Veuillez renseigner tous les champs obligatoires.";

        message.style.color = "#DC2626";
        return;
    }

    // Vérifier l'autorisation de publication de l'email
    if (profil.email_public === 1 && !profil.email_professionnel) {

        message.textContent =
            "Renseignez votre email professionnel avant de le rendre public.";

        message.style.color = "#DC2626";

        document.getElementById("emailProfessionnelProfil").focus();

        return;
    }

    // Vérifier l'autorisation de publication du téléphone
    if (profil.telephone_public === 1 && !profil.telephone) {

        message.textContent =
            "Renseignez votre téléphone avant de le rendre public.";

        message.style.color = "#DC2626";

        document.getElementById("telephoneProfil").focus();

        return;
    }

    // Désactiver les champs pendant l'enregistrement
    const champs = formulaire.querySelectorAll(
        "input, textarea, button"
    );

    champs.forEach(champ => {
        champ.disabled = true;
    });

    message.textContent = "Enregistrement de votre profil...";
    message.style.color = "#6B7280";

    try {

        const reponse = await fetch("/mon-profil", {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "include",
            body: JSON.stringify(profil)
        });

        const donnees = await reponse.json();

        // Ignorer la réponse si la session a changé
        if (!sessionToujoursValide()) {
            return;
        }

        if (!reponse.ok) {
            throw new Error(
                donnees.erreur || "Impossible d'enregistrer votre profil."
            );
        }

        message.textContent =
            "Votre profil a bien été enregistré !";

        message.style.color = "#047857";

        // Actualiser les profils publics
        await chargerFreelances();

        // Effacer le message après 5 secondes
        setTimeout(() => {

            if (
                sessionToujoursValide() &&
                message.textContent ===
                    "Votre profil a bien été enregistré !"
            ) {
                message.textContent = "";
            }

        }, 5000);

    } catch (erreur) {

        if (!sessionToujoursValide()) {
            return;
        }

        message.textContent = erreur.message;
        message.style.color = "#DC2626";

        console.error("Erreur enregistrement profil :", erreur);

    } finally {

        // Réactiver les champs uniquement si la session est valide
        if (sessionToujoursValide()) {

            champs.forEach(champ => {
                champ.disabled = false;
            });

        }
    }

});
/* ==========================================
   TABLEAU DE BORD - MES CANDIDATURES
========================================== */

async function chargerMesCandidatures() {
        // Vérifier le rôle du compte connecté
    if (utilisateurConnecte?.role !== "freelance") {
        return;
    }

    // Mémoriser la session au lancement de la requête
    const freelanceIdAuDepart = utilisateurConnecte.id;
    const versionAuDepart = versionSession;



    const section = document.getElementById("mesCandidatures");
    const liste = document.getElementById("listeMesCandidatures");
    const message = document.getElementById("messageMesCandidatures");

    // Afficher la section freelance
    section.hidden = false;

   // Réinitialiser l'affichage
liste.replaceChildren();
message.textContent = "Chargement des candidatures...";

// Désactiver temporairement l'accès aux candidatures
candidaturesFreelanceChargees = false;
actualiserBoutonsSuppression();

    try {

        const reponse = await fetch(
            "/mes-candidatures",
            {
                method: "GET",
                credentials: "include"
            }
        );

                const candidatures = await reponse.json();

        // Ignorer la réponse si la session a changé
        if (
            versionSession !== versionAuDepart ||
            utilisateurConnecte?.role !== "freelance" ||
            Number(utilisateurConnecte?.id) !== Number(freelanceIdAuDepart)
        ) {
            return;
        }

           if (!reponse.ok) {
            throw new Error(
                candidatures.erreur || "Impossible de charger les candidatures."
            );
        }

        // Mémoriser les candidatures du freelance connecté
candidaturesFreelance = candidatures;

// Confirmer que les candidatures sont chargées
candidaturesFreelanceChargees = true;

// Actualiser les boutons des missions
actualiserBoutonsSuppression();

message.textContent = "";

if (candidatures.length === 0) {
            message.textContent = "Vous n'avez pas encore de candidature.";
            return;
        }

        candidatures.forEach(function(candidature) {

            const carte = document.createElement("article");
            carte.classList.add("carte-candidature");

            const titre = document.createElement("h3");
            titre.textContent = candidature.projet_titre;

            const texte = document.createElement("p");
            texte.textContent = "Message : " + candidature.message;

            const statut = document.createElement("p");

statut.textContent = "Statut : " + candidature.statut;

if (candidature.statut === "En attente") {
    statut.classList.add("statut-attente");

} else if (candidature.statut === "Acceptée") {
    statut.classList.add("statut-acceptee");

} else if (candidature.statut === "Refusée") {
    statut.classList.add("statut-refusee");
}



            // Création du paragraphe de date
const date = document.createElement("p");

// Récupération de la date SQLite
const dateOriginale = candidature.date_candidature;

// Séparation de la date et de l'heure
const [jourComplet, heureComplete] = dateOriginale.split(" ");

// Récupération de l'année, du mois et du jour
const [annee, mois, jour] = jourComplet.split("-").map(Number);

// Création de la date JavaScript
const dateJS = new Date(annee, mois - 1, jour);

// Formatage en français
const dateFormatee = dateJS.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric"
});

// Récupération de l'heure et des minutes
const heure = heureComplete.slice(0, 5);

// Affichage final
date.textContent = `Date : ${dateFormatee} à ${heure}`;

            carte.appendChild(titre);
            carte.appendChild(texte);
            carte.appendChild(statut);
            carte.appendChild(date);
            // ==========================================
// AFFICHAGE DU MESSAGE DE REFUS
// ==========================================

if (
    candidature.statut === "Refusée" &&
    candidature.publication_admin === 0 &&
    typeof candidature.message_refus === "string" &&
    candidature.message_refus.trim() !== ""
) {

    const blocRefus = document.createElement("div");
    blocRefus.classList.add("bloc-message-refus");

    const titreRefus = document.createElement("strong");
    titreRefus.textContent = "Message de l'entreprise";

    const texteRefus = document.createElement("p");
    texteRefus.textContent = candidature.message_refus;

    blocRefus.append(titreRefus, texteRefus);

    carte.appendChild(blocRefus);
}
// ==========================================
// GESTION DU CONSENTEMENT DE TRANSMISSION
// ==========================================

const missionAdministrative =
    candidature.publication_admin === 1 &&
    candidature.client_id === null;

if (missionAdministrative) {

    const blocConsentement = document.createElement("div");

    blocConsentement.classList.add("bloc-consentement-freelance");

    const statutConsentement = document.createElement("p");

    statutConsentement.classList.add("statut-consentement-freelance");

    const boutonConsentement = document.createElement("button");

    boutonConsentement.type = "button";

    boutonConsentement.classList.add("bouton-consentement-freelance");

    const messageConsentement = document.createElement("p");

    messageConsentement.classList.add("message-consentement-freelance");

    messageConsentement.setAttribute("role", "status");

    const transmissionAutorisee =
        candidature.consentement_transmission === 1 &&
        Boolean(candidature.date_consentement) &&
        Number.isFinite(Date.parse(candidature.date_consentement));

    if (transmissionAutorisee) {

        statutConsentement.textContent =
            "✓ Transmission autorisée";

        statutConsentement.classList.add("transmission-autorisee");

        boutonConsentement.textContent =
            "Retirer mon autorisation";

    } else {

        statutConsentement.textContent =
            "Transmission non autorisée";

        statutConsentement.classList.add("transmission-non-autorisee");

        boutonConsentement.textContent =
            "Autoriser la transmission";

    }

    const informationConsentement = document.createElement("p");

    informationConsentement.textContent =
        "Cette autorisation permet à KërTech Talent de transmettre votre nom et votre message de candidature à l'entreprise concernée. Son retrait s'applique aux futures transmissions.";

    informationConsentement.classList.add(
        "information-consentement-freelance"
    );
// Modifier le consentement du freelance
boutonConsentement.addEventListener("click", async () => {

    function sessionValide() {
        return (
            versionSession === versionAuDepart &&
            utilisateurConnecte?.role === "freelance" &&
            Number(utilisateurConnecte?.id) ===
                Number(freelanceIdAuDepart)
        );
    }

    if (!sessionValide() || boutonConsentement.disabled) {
        return;
    }

    const nouveauConsentement = transmissionAutorisee ? 0 : 1;

    boutonConsentement.disabled = true;

    messageConsentement.textContent = "Enregistrement...";

    try {

        const reponse = await fetch(
            `/candidatures/${candidature.id}/consentement`,
            {
                method: "PATCH",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    consentement_transmission: nouveauConsentement
                })
            }
        );

        const resultat = await reponse.json();

        if (!sessionValide()) {
            return;
        }

        if (reponse.status === 401) {
            messageConsentement.textContent =
                "Votre session a expiré. Veuillez vous reconnecter.";
            return;
        }

        if (!reponse.ok) {
            messageConsentement.textContent =
                resultat.erreur ||
                "Impossible de modifier votre autorisation.";
            return;
        }

        // Recharger les candidatures depuis le serveur
        await chargerMesCandidatures();

        if (!sessionValide()) {
            return;
        }

        // Afficher la confirmation
        message.textContent = resultat.message;

    } catch (erreur) {

        if (!sessionValide()) {
            return;
        }

        messageConsentement.textContent =
            "Impossible de confirmer la modification. Actualisez vos candidatures avant de réessayer.";

    } finally {

        if (sessionValide()) {
            boutonConsentement.disabled = false;
        }

    }

});
    blocConsentement.append(
        statutConsentement,
        informationConsentement,
        boutonConsentement,
        messageConsentement
    );

    carte.appendChild(blocConsentement);

}
            liste.appendChild(carte);

        });
    } catch (erreur) {

        // Ignorer les erreurs provenant d'une ancienne session
        if (
            versionSession !== versionAuDepart ||
            utilisateurConnecte?.role !== "freelance" ||
            Number(utilisateurConnecte?.id) !== Number(freelanceIdAuDepart)
        ) {
            return;
        }

        console.error("Erreur mes candidatures :", erreur);
        message.textContent = erreur.message;

    }
}

// Sélection du bouton de déconnexion
const btnDeconnexion = document.querySelector("#btnDeconnexion");
// Vérifier la session au chargement de la page
fetch("/session", {
    method: "GET",
    credentials: "include",
    cache: "no-store"
})

.then(response => response.json())
.then(data => {

    // Vérifier si l'utilisateur est connecté
if (data.connecte === true && data.utilisateur) {

    // Masquer les liens d'accès au compte si la session est active
document.getElementById("accesCompte").hidden = true;

// Adapter le lien de navigation
const lienNavigationConnexion = document.getElementById(
    "lienNavigationConnexion"
);

lienNavigationConnexion.textContent = "Mon espace";
lienNavigationConnexion.href = "#connexion";

    // Mémoriser l'utilisateur après actualisation
    utilisateurConnecte = data.utilisateur;

console.log("Session restaurée :", utilisateurConnecte);
actualiserBoutonsSuppression();

        // Récupérer les éléments HTML
        const espaceUtilisateur = document.getElementById("espaceUtilisateur");
        const bienvenueUtilisateur = document.getElementById("bienvenueUtilisateur");
        const roleUtilisateur = document.getElementById("roleUtilisateur");

        // Afficher le bouton de déconnexion
        btnDeconnexion.hidden = false;

        // Afficher le nom de l'utilisateur
        bienvenueUtilisateur.textContent =
            "Bonjour " + data.utilisateur.nom + " 👋";

        // Personnaliser l'espace selon le rôle


        // Personnaliser l'espace selon le rôle
        if (data.utilisateur.role === "freelance") {

            roleUtilisateur.textContent =
                "Espace Freelance : bienvenue sur KërTech Talent !";

            // Afficher les candidatures après actualisation
chargerMesCandidatures();

// Charger le profil professionnel après actualisation
chargerMonProfil();
// Charger les préférences de notification
chargerNotificationsMissions();



} else if (data.utilisateur.role === "client") {

    roleUtilisateur.textContent =
        "Espace Client : gérez vos projets sur KërTech Talent !";

    // Masquer le tableau de bord freelance
    document.getElementById("mesCandidatures").hidden = true;

    // Afficher le tableau de bord client
    document.getElementById("dashboardClient").hidden = false;

// Charger les statistiques du client
chargerStatistiquesClient();

console.log("TEST : chargement automatique des candidatures client");
// Charger les candidatures du client
chargerCandidaturesClient();

}



        else {

            roleUtilisateur.textContent =
                "Votre rôle : " + data.utilisateur.role;

            document.getElementById("mesCandidatures").hidden = true;

        }

        // Afficher l'espace personnel
        espaceUtilisateur.hidden = false;

        // Redirection vers l'espace personnel après restauration de la session
        const ancre = window.location.hash;

        let destination = null;

        if (
            ancre === "#espaceUtilisateur" &&
            data.utilisateur.role === "freelance"
        ) {

            destination = espaceUtilisateur;

        } else if (
            ancre === "#dashboardClient" &&
            data.utilisateur.role === "client"
        ) {

            destination = document.getElementById("dashboardClient");

        }

        if (destination) {

            requestAnimationFrame(function () {

                destination.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });

            });

        }

    }

})
.catch(error => {
    console.error("Erreur de vérification de session :", error);
})
.finally(() => {
    chargerFreelances();
});

// Déconnexion au clic
btnDeconnexion.addEventListener("click", async function () {

    try {
        const reponse = await fetch("/deconnexion", {
            method: "POST",
            credentials: "include"
        });

        const resultat = await reponse.json();

        if (!reponse.ok) {
    throw new Error(
        resultat.erreur || "La déconnexion a échoué."
    );
}
 // Effacer l'utilisateur connecté
 utilisateurConnecte = null;
 // Invalider les anciens chargements
versionSession++;
// Invalider les anciens chargements des freelances
versionChargementFreelances++;

// Effacer immédiatement les anciennes cartes
freelancesGrid.replaceChildren();

// Recharger les profils sans les coordonnées protégées
chargerFreelances();

// Effacer les candidatures du freelance déconnecté
candidaturesFreelance = [];
candidaturesFreelanceChargees = false;

// Effacer les candidatures ouvertes dans les cartes des projets
document.querySelectorAll(".liste-candidatures").forEach(function (liste) {
    liste.replaceChildren();
    liste.hidden = true;
});
 // Actualiser les autorisations des projets
 actualiserBoutonsSuppression();

 // Masquer également l'espace freelance
 document.getElementById("mesCandidatures").hidden = true;
 // Masquer et réinitialiser les notifications
notificationsFreelance.hidden = true;
notificationsMissions.checked = false;
notificationsMissions.disabled = true;
enregistrerNotifications.disabled = true;
messageNotificationsMissions.textContent = "";
// Réafficher les liens d'accès au compte
document.getElementById("accesCompte").hidden = false;
// Masquer le bouton de déconnexion
btnDeconnexion.hidden = true;

// Restaurer le lien de navigation
const lienNavigationConnexion = document.getElementById(
    "lienNavigationConnexion"
);

lienNavigationConnexion.textContent = "Connexion";
lienNavigationConnexion.href = "connexion.html";

// Masquer l'espace personnel
document.querySelector("#espaceUtilisateur").hidden = true;
// Masquer le tableau de bord client
document.getElementById("dashboardClient").hidden = true;

// Effacer les anciennes candidatures du client
document.getElementById("listeCandidaturesClient").replaceChildren();

// Effacer l'ancien message
document.getElementById("messageCandidaturesClient").textContent = "";

// Afficher le message de déconnexion
const messageDeconnexion = document.querySelector("#messageConnexion");

messageDeconnexion.textContent = resultat.message;
messageDeconnexion.style.color = "green";

// Effacer le message après 5 secondes
setTimeout(function() {

    if (messageDeconnexion.textContent === resultat.message) {
        messageDeconnexion.textContent = "";
    }

}, 5000);
    } catch (erreur) {
        console.error("Erreur :", erreur);

        document.querySelector("#messageConnexion").textContent =
            "Impossible de se déconnecter.";
    }

});

// =========================
// MENU BURGER RESPONSIVE
// =========================

const menuBurger = document.querySelector("#menuBurger");
const navigationPrincipale = document.querySelector("#navigationPrincipale");

if (menuBurger && navigationPrincipale) {

    menuBurger.addEventListener("click", function () {

        const estOuvert = navigationPrincipale.classList.toggle("ouvert");

        menuBurger.setAttribute("aria-expanded", String(estOuvert));

        menuBurger.setAttribute(
            "aria-label",
            estOuvert ? "Fermer le menu" : "Ouvrir le menu"
        );

    });

}
// Fermer le menu burger après un clic sur un lien

document.querySelectorAll("#navigationPrincipale a").forEach(function(lien) {

    lien.addEventListener("click", function() {

        navigationPrincipale.classList.remove("ouvert");

        menuBurger.setAttribute("aria-expanded", "false");

        menuBurger.setAttribute("aria-label", "Ouvrir le menu");

    });

});
