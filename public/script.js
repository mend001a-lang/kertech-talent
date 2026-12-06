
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
const filtreCategorie = document.querySelector("#filtreCategorie");
const rechercheProjet = document.querySelector("#rechercheProjet");
const aucunProjet = document.querySelector("#aucunProjet");
const compteurProjets = document.querySelector("#compteurProjets");

// Freelances
const boutonsProfil = document.querySelectorAll(".voir-profil");
const rechercheFreelance = document.querySelector("#rechercheFreelance");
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

// ==================================================
// AFFICHAGE DES PROFILS PUBLICS DES FREELANCES
// ==================================================

function creerCarteFreelance(freelance) {

    const carte = document.createElement("article");
    carte.classList.add("carte-freelance");

    // Nom du freelance
    const nom = document.createElement("h3");
    nom.textContent = freelance.nom;

    // Spécialité
    const specialite = document.createElement("p");
    specialite.classList.add("specialite-freelance");
    specialite.textContent = freelance.specialite;

    // Compétences
    const competences = document.createElement("p");
    competences.classList.add("competences-freelance");
    competences.textContent =
        "Compétences : " + freelance.competences;

    // Présentation professionnelle
    const presentation = document.createElement("p");
    presentation.classList.add("presentation-freelance");
    presentation.textContent = freelance.presentation;

    // Localisation
    const localisation = document.createElement("p");
    localisation.classList.add("localisation-freelance");
    localisation.textContent =
        "📍 " + freelance.localisation;

    // Construire la carte
    carte.appendChild(nom);
    carte.appendChild(specialite);
    carte.appendChild(competences);
    carte.appendChild(presentation);
    carte.appendChild(localisation);

    // ==========================================
    // LIENS PROFESSIONNELS V1.1
    // ==========================================

    const blocLiens = document.createElement("div");
    blocLiens.classList.add("liens-freelance");

    const titreLiens = document.createElement("h4");
    titreLiens.textContent = "Liens professionnels";

    const listeLiens = document.createElement("div");
    listeLiens.classList.add("liste-liens-freelance");

    // Créer un lien professionnel sécurisé
    function ajouterLien(libelle, adresse, domaine = null) {

        if (!adresse || typeof adresse !== "string") {
            return;
        }

        try {

            const url = new URL(adresse);

            if (
                url.protocol !== "https:" ||
                url.username ||
                url.password ||
                url.port
            ) {
                return;
            }

            if (
                domaine &&
                url.hostname !== domaine &&
                !url.hostname.endsWith("." + domaine)
            ) {
                return;
            }

            const lien = document.createElement("a");

            lien.href = url.href;
            lien.textContent = libelle;
            lien.target = "_blank";
            lien.rel = "noopener noreferrer";

            lien.classList.add("lien-professionnel");

            listeLiens.appendChild(lien);

        } catch {
            // Ignorer les liens invalides
        }
    }

    ajouterLien("🌐 Portfolio", freelance.portfolio);

    ajouterLien(
        "LinkedIn",
        freelance.linkedin,
        "linkedin.com"
    );

    ajouterLien(
        "GitHub",
        freelance.github,
        "github.com"
    );

    // Afficher uniquement si un lien existe
    if (listeLiens.childElementCount > 0) {

        blocLiens.appendChild(titreLiens);
        blocLiens.appendChild(listeLiens);

        carte.appendChild(blocLiens);
    }

    // ==========================================
    // COORDONNÉES PUBLIQUES V1.1
    // ==========================================

    const blocContact = document.createElement("div");
    blocContact.classList.add("contact-freelance");

    const titreContact = document.createElement("h4");
    titreContact.textContent = "Contacter le freelance";

    const listeContact = document.createElement("div");
    listeContact.classList.add("liste-contact-freelance");

    // Email professionnel autorisé
    if (
        typeof freelance.email_professionnel === "string" &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
            freelance.email_professionnel
        )
    ) {

        const email = document.createElement("a");

        email.href =
            "mailto:" + encodeURIComponent(
                freelance.email_professionnel
            );

        email.textContent =
            "✉️ " + freelance.email_professionnel;

        email.classList.add("lien-contact");

        listeContact.appendChild(email);
    }

    // Téléphone autorisé
    if (
        typeof freelance.telephone === "string" &&
        /^\+?[0-9]{7,15}$/.test(freelance.telephone)
    ) {

        const telephone = document.createElement("a");

        telephone.href = "tel:" + freelance.telephone;

        telephone.textContent =
            "📞 " + freelance.telephone;

        telephone.classList.add("lien-contact");

        listeContact.appendChild(telephone);
    }

    // Afficher uniquement si une coordonnée existe
    if (listeContact.childElementCount > 0) {

        blocContact.appendChild(titreContact);
        blocContact.appendChild(listeContact);

        carte.appendChild(blocContact);
    }

    return carte;
}

// ==================================================
// CHARGEMENT DES FREELANCES DEPUIS L'API
// ==================================================

let versionChargementFreelances = 0;

async function chargerFreelances() {

    const versionAuDepart = ++versionChargementFreelances;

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

        // Créer les cartes des profils publics
        freelances.forEach(function(freelance) {

            const carte = creerCarteFreelance(freelance);

            freelancesGrid.appendChild(carte);

        });

        // Actualiser la recherche et le compteur
        filtrerFreelances();

    } catch (erreur) {

        if (versionAuDepart !== versionChargementFreelances) {
            return;
        }

        freelancesGrid.replaceChildren();

        compteurFreelances.textContent =
            "Impossible de charger les freelances.";

        aucunFreelance.hidden = true;

        console.error("Erreur chargement freelances :", erreur);

    }
}

// ==================================================
// RECHERCHE DES FREELANCES
// ==================================================

function filtrerFreelances() {
    const cartesFreelances = freelancesGrid.querySelectorAll("article");

    const texteRecherche =
        rechercheFreelance.value
            .toLowerCase()
            .trim();

    let nombreFreelancesVisibles = 0;

    cartesFreelances.forEach(function(carte) {

        const nomFreelance =
            carte.querySelector("h3")
                .textContent
                .toLowerCase();

        const paragraphes =
            carte.querySelectorAll("p");

        const competencesFreelance =
            paragraphes[1]
                .textContent
                .toLowerCase();

        const correspondRecherche =
            nomFreelance.includes(texteRecherche) ||
            competencesFreelance.includes(
                texteRecherche
            );

        if (correspondRecherche) {

            carte.style.display = "";
            nombreFreelancesVisibles++;

        } else {

            carte.style.display = "none";

        }

    });


    compteurFreelances.textContent =
        nombreFreelancesVisibles === 1
            ? "1 freelance trouvé"
            : nombreFreelancesVisibles
                + " freelances trouvés";


    aucunFreelance.hidden =
        nombreFreelancesVisibles !== 0;
}


rechercheFreelance.addEventListener(
    "input",
    filtrerFreelances
);


// ==================================================
// CANDIDATURE AUX PROJETS
// ==================================================
function activerCandidature(carteProjet, projet) {

    const formulaireCandidature =
        carteProjet.querySelector(
            ".form-candidature"
        );

    const bouton =
        carteProjet.querySelector(
            ".postuler-projet"
        );

    const messageCandidature =
        carteProjet.querySelector(
            ".message-candidature"
        );

    const envoyerCandidature =
        carteProjet.querySelector(
            ".envoyer-candidature"
        );

    const messageSuccesCandidature =
        carteProjet.querySelector(
            ".message-succes-candidature"
        );


    // Sécurité
    if (
        bouton === null ||
        formulaireCandidature === null ||
        messageCandidature === null ||
        envoyerCandidature === null ||
        messageSuccesCandidature === null
    ) {
        return;
    }
// Vérifier si le projet accepte les candidatures
const statutProjet = (projet.statut || "")
    .trim()
    .toLowerCase();

if (statutProjet !== "ouvert") {

    // Désactiver le bouton de candidature
    bouton.disabled = true;

    // Masquer le formulaire
    formulaireCandidature.hidden = true;

    // Adapter le texte du bouton
    bouton.textContent =
        statutProjet === "terminé" || statutProjet === "termine"
            ? "Projet terminé"
            : "Candidatures closes";

    return;
}

    // Ouvrir / fermer
    bouton.addEventListener(
        "click",
        function() {

            formulaireCandidature.hidden =
                !formulaireCandidature.hidden;

            bouton.textContent =
                formulaireCandidature.hidden
                    ? "Postuler"
                    : "Fermer";
        }
    );

 // Détecter la saisie dans le champ de candidature
messageCandidature.addEventListener(
    "input",
    function() {
        console.log("TEST KTT : événement input déclenché !");
    }
);


    // Envoyer candidature
    // =====================================
// ENVOYER UNE CANDIDATURE À SQLITE
// =====================================


envoyerCandidature.addEventListener("click", async function(event) {

    event.preventDefault();

    // Vérifier les droits de candidature
    if (
        utilisateurConnecte?.role !== "freelance" ||
        !candidaturesFreelanceChargees ||
        bouton.disabled ||
        envoyerCandidature.disabled ||
        formulaireCandidature.hidden
    ) {
        return;
    }

    // Mémoriser la session actuelle
    const versionAuDepart = versionSession;
    const freelanceIdAuDepart = utilisateurConnecte.id;

    function sessionValide() {
        return (
            versionSession === versionAuDepart &&
            utilisateurConnecte?.role === "freelance" &&
            Number(utilisateurConnecte.id) ===
                Number(freelanceIdAuDepart)
        );
    }

    const messageUtilisateur = messageCandidature.value.trim();

    // Vérifier le message
    if (messageUtilisateur === "") {
        messageSuccesCandidature.textContent =
            "Veuillez écrire un message de candidature.";
        return;
    }

    // Vérifier le projet
    if (!projet.id) {
        messageSuccesCandidature.textContent =
            "Impossible d'identifier ce projet.";
        return;
    }

    const candidatureAPI = {
        projet_id: Number(projet.id),
        message: messageUtilisateur
    };

    try {

        envoyerCandidature.disabled = true;

        const reponse = await fetch("/candidatures", {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(candidatureAPI)
        });

        const resultat = await reponse.json();

        // Ignorer les réponses des anciennes sessions
        if (!sessionValide()) {
            return;
        }

        if (!reponse.ok) {

            messageSuccesCandidature.textContent =
                resultat.erreur || "Erreur lors de la candidature.";

            if (reponse.status === 409) {
                bouton.disabled = true;
                await chargerMesCandidatures();
            }

            return;
        }

        // Bloquer immédiatement une nouvelle candidature
        bouton.disabled = true;
        bouton.textContent = "Candidature : En attente";

        // Vider et fermer le formulaire
        messageCandidature.value = "";
        formulaireCandidature.hidden = true;
        messageSuccesCandidature.textContent = "";

        // Actualiser le compteur
        projet.candidatures =
            (Number(projet.candidatures) || 0) + 1;

        const compteur = carteProjet.querySelector(
            ".compteur-candidatures"
        );

        if (compteur) {
            compteur.textContent =
                "Candidatures : " + projet.candidatures;
        }

        // Actualiser les candidatures depuis SQLite
        await chargerMesCandidatures();

        if (!sessionValide()) {
            return;
        }

        // Afficher temporairement la confirmation
        const messageConfirmation =
            document.getElementById("messageMesCandidatures");

        const confirmation =
            "Candidature enregistrée avec succès !";

        if (candidaturesFreelanceChargees) {

            messageConfirmation.textContent = confirmation;

            setTimeout(function() {
                if (
                    sessionValide() &&
                    messageConfirmation.textContent === confirmation
                ) {
                    messageConfirmation.textContent = "";
                }
            }, 2000);
        }

    } catch (erreur) {

        if (!sessionValide()) {
            return;
        }

        console.error("Erreur candidature :", erreur);

        messageSuccesCandidature.textContent =
            "Impossible de contacter le serveur.";

        } finally {

        envoyerCandidature.disabled = false;
    }

});
}

// ==================================================
// AJOUT DU BOUTON POSTULER À UNE CARTE DYNAMIQUE
// ==================================================

function ajouterCandidature(carteProjet, projet) {

    const boutonPostuler =
        document.createElement("button");

    boutonPostuler.textContent = "Postuler";

    boutonPostuler.classList.add(
        "postuler-projet"
    );
// Masquer le bouton tant que les droits ne sont pas vérifiés
boutonPostuler.hidden = true;

// Identifier ce bouton pour notre actualisation
boutonPostuler.dataset.actionRole = "freelance";
boutonPostuler.dataset.projetId = projet.id;
boutonPostuler.dataset.statut = projet.statut;
   if (
    projet.statut === "En cours" ||
    projet.statut === "Terminé"
) {
    boutonPostuler.disabled = true;
}


    const formulaireCandidature =
        document.createElement("div");

    formulaireCandidature.classList.add(
        "form-candidature"
    );

    formulaireCandidature.hidden = true;


    formulaireCandidature.innerHTML = `
        <textarea
            class="message-candidature"
            placeholder="Présentez votre candidature..."
        ></textarea>

       <button type="button" class="envoyer-candidature">
    Envoyer ma candidature
</button>

        <p class="message-succes-candidature"></p>
    `;


    carteProjet.appendChild(
        boutonPostuler
    );

    carteProjet.appendChild(
        formulaireCandidature
    );
    const compteurExemple =
    carteProjet.querySelector(
        ".compteur-candidatures"
    );

compteurExemple.textContent =
    "Candidatures : " + projet.candidatures;

activerCandidature(
    carteProjet,
    projet
);
}

// ==================================================
// SUPPRESSION D'UN PROJET SAUVEGARDÉ
// ==================================================

function ajouterSuppression(
    carteProjet,
    projet
) {

    const boutonSupprimer =
        document.createElement("button");

    boutonSupprimer.textContent =
        "Supprimer";

    boutonSupprimer.classList.add(
        "btn-supprimer"
    );
    // Vérifier si l'utilisateur est propriétaire du projet
const estProprietaire =
    utilisateurConnecte?.role === "client" &&
    Number(utilisateurConnecte.id) === Number(projet.client_id);

// Masquer le bouton si l'utilisateur n'est pas propriétaire
boutonSupprimer.hidden =
    !estProprietaire ||
    projet.statut?.trim().toLowerCase() !== "ouvert" ||
    Number(projet.candidatures) !== 0;
// Conserver les identifiants nécessaires à l'actualisation
boutonSupprimer.dataset.clientId = projet.client_id;
boutonSupprimer.dataset.statut = projet.statut;
boutonSupprimer.dataset.candidatures =
    Number(projet.candidatures);


    boutonSupprimer.addEventListener(
    "click",
    async function() {

            const confirmation =
                confirm(
                    "Voulez-vous vraiment supprimer ce projet ?"
                );

            if (!confirmation) {
                return;
            }
            try {

const reponse = await fetch(
    `/projets/${projet.id}`,
    {
        method: "DELETE",
        credentials: "include"
    }
);
if (!reponse.ok) {
    messageProjet.textContent =
        "Erreur lors de la suppression du projet.";

    messageProjet.classList.remove("succes");
    messageProjet.classList.add("erreur");

    return;
}

carteProjet.remove();

// Afficher le message de confirmation
messageProjet.textContent =
    "Le projet a bien été supprimé.";

messageProjet.classList.remove("erreur");
messageProjet.classList.add("succes");

// Masquer le message après 5 secondes
setTimeout(function () {
    if (
        messageProjet.textContent ===
        "Le projet a bien été supprimé."
    ) {
        messageProjet.textContent = "";
    }
}, 5000);

// Actualiser la liste des projets
filtrerProjets();

// Actualiser les statistiques du client
await chargerStatistiquesClient();
            } catch (erreur) {
    console.error(erreur);
    messageProjet.textContent =
        "Impossible de contacter le serveur.";
    messageProjet.classList.remove("succes");
    messageProjet.classList.add("erreur");
} } );
    carteProjet.appendChild(
        boutonSupprimer
    );
}



/* =====================================
   STATISTIQUES DU TABLEAU DE BORD CLIENT
===================================== */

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

        const confirmation = confirm(
            `Voulez-vous vraiment ${action} cette candidature ?`
        );

        if (!confirmation) return;

        boutonAccepter.disabled = true;
        boutonRefuser.disabled = true;

        try {
            const reponse = await fetch(
                `/candidatures/${candidature.id}/${action}`,
                {
                    method: "PATCH",
                    credentials: "include"
                }
            );

            const resultat = await reponse.json();
            if (!reponse.ok) {
                throw new Error(
                    resultat.erreur || "Impossible de traiter la candidature."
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

alert("Statut de la candidature mis à jour !");

        } catch (erreur) {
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

function creerCarteProjet(projet) {
    console.log("Projet :", projet.id);
console.log("Propriétaire :", projet.client_id);
console.log("Utilisateur connecté :", utilisateurConnecte);

    const nouvelleCarte =
        document.createElement("article");


    // =========================
    // TITRE
    // =========================

    const nouveauTitre =
        document.createElement("h3");

    nouveauTitre.textContent =
        projet.titre;
// =========================
// DONNEUR DE MISSION
// =========================

const nouveauDonneur = document.createElement("p");

nouveauDonneur.classList.add("donneur-projet");

if (projet.nom_donneur && projet.nom_donneur.trim() !== "") {

    const typeDonneur =
        projet.type_donneur === "organisation"
            ? "Entreprise / Organisation"
            : "Particulier";

    nouveauDonneur.textContent =
        "Publié par : " + projet.nom_donneur + " (" + typeDonneur + ")";
}

    // =========================
    // DESCRIPTION
    // =========================

    const nouvelleDescription =
        document.createElement("p");

    nouvelleDescription.textContent =
        projet.description;


    // =========================
// BUDGET
// =========================
const nouveauBudget = document.createElement("p");

nouveauBudget.textContent =
    "Budget : " +
    (projet.budget == null
        ? "À discuter"
        : Number(projet.budget).toLocaleString("fr-FR") + " FCFA");

        // =========================
// LOCALISATION
// =========================

const nouvelleLocalisation = document.createElement("p");

if (projet.localisation && projet.localisation.trim() !== "") {
    nouvelleLocalisation.textContent =
        "📍 Localisation : " + projet.localisation;
}

// =========================
// DATE DE DÉBUT DE MISSION
// =========================

const nouvelleDateDebut = document.createElement("p");

if (projet.debut_mission === "À une date précise" && projet.date_precise) {

    const [annee, mois, jour] = projet.date_precise.split("-");

    nouvelleDateDebut.textContent =
        "📅 Début de mission : " + jour + "/" + mois + "/" + annee;

} else if (projet.debut_mission) {

    nouvelleDateDebut.textContent =
        "📅 Début de mission : " + projet.debut_mission;
}
    // =========================
    // CATÉGORIE
    // =========================

    const nouvelleCategorie =
        document.createElement("p");

    nouvelleCategorie.textContent =
        "Catégorie : "
        + projet.categorie;

    nouvelleCategorie.classList.add(
        "categorie-projet"
    );


    // =========================
    // STATUT
    // =========================

    const nouveauStatut =
        document.createElement("p");

        console.log("Statut reçu par la carte :", projet.id, projet.statut);

    nouveauStatut.textContent =
    "Statut : " + (projet.statut || "Ouvert");

    nouveauStatut.classList.add(
        "statut-projet"
    );
    const compteurCandidatures =
    document.createElement("p");

compteurCandidatures.textContent =
    "Candidatures : " + (projet.candidatures || 0);

compteurCandidatures.classList.add(
    "compteur-candidatures"
);
const boutonVoirCandidatures =
    document.createElement("button");

boutonVoirCandidatures.textContent =
    "Voir les candidatures";

boutonVoirCandidatures.classList.add(
    "voir-candidatures"
);
const listeCandidatures =
    document.createElement("div");

listeCandidatures.classList.add(
    "liste-candidatures"
);

listeCandidatures.hidden = true;
    // =========================
// BOUTON CHANGER LE STATUT
// =========================

const boutonStatut =
    document.createElement("button");

boutonStatut.textContent =
    "Terminer la mission";

boutonStatut.classList.add(
    "changer-statut"
);


    // =========================
    // AJOUT DU CONTENU
    // =========================

    nouvelleCarte.appendChild(
        nouveauTitre
    );
    if (nouveauDonneur.textContent !== "") {
    nouvelleCarte.appendChild(nouveauDonneur);
}

    nouvelleCarte.appendChild(
        nouvelleDescription
    );

   nouvelleCarte.appendChild(
    nouveauBudget
);

// =========================
// AJOUT DE LA LOCALISATION
// =========================

if (projet.localisation && projet.localisation.trim() !== "") {
    nouvelleCarte.appendChild(
        nouvelleLocalisation
    );
}

// Afficher la date de début si elle est renseignée
if (nouvelleDateDebut.textContent !== "") {
    nouvelleCarte.appendChild(nouvelleDateDebut);
}

nouvelleCarte.appendChild(
    nouvelleCategorie
);

    nouvelleCarte.appendChild(
        nouveauStatut
    );
    nouvelleCarte.appendChild(
    compteurCandidatures
);
nouvelleCarte.appendChild(
    boutonVoirCandidatures
);
// Identifier le propriétaire du projet
boutonVoirCandidatures.dataset.clientId = projet.client_id;

// Masquer le bouton en attendant la vérification des droits
boutonVoirCandidatures.hidden = true;

nouvelleCarte.appendChild(
    listeCandidatures
);
ajouterCandidature(
    nouvelleCarte,
    projet
);


const boutonPostuler =
    nouvelleCarte.querySelector(".postuler-projet");


boutonVoirCandidatures.addEventListener("click", async function () {
    const versionAuDepart = versionSession;
    const clientIdAuDepart = utilisateurConnecte?.id;

    if (!listeCandidatures.hidden) {
        listeCandidatures.hidden = true;
        return;
    }

    listeCandidatures.hidden = false;
    listeCandidatures.textContent = "Chargement des candidatures...";

    try {
        const reponse = await fetch(
            `/projets/${projet.id}/candidatures`,
            {
                method: "GET",
                credentials: "include"
            }
        );

        if (!reponse.ok) {
            throw new Error("Erreur HTTP : " + reponse.status);
        }


const candidatures = await reponse.json();

// Ignorer une réponse provenant d'une ancienne session
if (
    versionSession !== versionAuDepart ||
    utilisateurConnecte?.id !== clientIdAuDepart ||
    utilisateurConnecte?.role !== "client" ||
    Number(utilisateurConnecte?.id) !== Number(projet.client_id)
) {
    return;
}

// Actualiser le nombre de candidatures du projet
projet.candidatures = candidatures.length;

// Actualiser les données du bouton Supprimer
const boutonSuppression =
    nouvelleCarte.querySelector(".btn-supprimer");

if (boutonSuppression) {
    boutonSuppression.dataset.candidatures = candidatures.length;
}

// Actualiser la visibilité des boutons
actualiserBoutonsSuppression();

// Vider la liste avant son affichage
listeCandidatures.replaceChildren();

if (candidatures.length === 0) {
    listeCandidatures.textContent =
        "Aucune candidature pour ce projet.";
    return;
}

        candidatures.forEach(function (candidature) {
            const bloc = document.createElement("div");
            bloc.classList.add("carte-candidature");

            const nom = document.createElement("h4");
            nom.textContent =
                candidature.freelance_nom || "Freelance";

            const message = document.createElement("p");
            message.textContent =
                "Message : " + candidature.message;




const texte = document.createElement("p");
texte.textContent = "Message : " + candidature.message;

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



statut.classList.add("statut-candidature");

if (candidature.statut === "Acceptée") {
    statut.classList.add("statut-acceptee");
} else if (candidature.statut === "Refusée") {
    statut.classList.add("statut-refusee");
} else if (candidature.statut === "En attente") {
    statut.classList.add("statut-attente");
}

statut.classList.add("statut-candidature");

if (candidature.statut === "Acceptée") {
    statut.classList.add("statut-acceptee");
} else if (candidature.statut === "Refusée") {
    statut.classList.add("statut-refusee");
} else if (candidature.statut === "En attente") {
    statut.classList.add("statut-attente");
}

const date = document.createElement("p");
date.classList.add("date-candidature");
date.textContent = "Date : " + candidature.date_candidature;

bloc.appendChild(nom);
bloc.appendChild(message);
bloc.appendChild(statut);
bloc.appendChild(date);


            // ================================
// BOUTON ACCEPTER UNE CANDIDATURE
// ================================

if (candidature.statut === "En attente") {

    const boutonAccepter = document.createElement("button");

    boutonAccepter.textContent = "Accepter";
    boutonAccepter.classList.add("btn-accepter");

    boutonAccepter.addEventListener("click", async function () {

        const confirmation = confirm(
            "Voulez-vous accepter cette candidature ?"
        );

        if (!confirmation) {
            return;
        }

        boutonAccepter.disabled = true;

        try {
            const reponse = await fetch(
                `/candidatures/${candidature.id}/accepter`,
                {
                    method: "PATCH",
                    credentials: "include"
                }
            );

            const resultat = await reponse.json();

            if (!reponse.ok) {
                throw new Error(
                    resultat.erreur || "Impossible d'accepter la candidature."
                );
            }


            candidature.statut = resultat.statut;
afficherStatut();
boutonAccepter.remove();

// Supprimer également le bouton Refuser
const boutonRefus = bloc.querySelector(".btn-refuser");

if (boutonRefus) {
    boutonRefus.remove();
}


// Actualiser le statut du projet
projet.statut = resultat.statut_projet;

// Actualiser le texte affiché
nouveauStatut.textContent = "Statut : " + projet.statut;
console.log("Statut après acceptation :", projet.id, nouveauStatut.textContent);
console.log("Élément présent dans la page :", nouveauStatut.isConnected);

boutonStatut.dataset.statut = projet.statut;
boutonPostuler.dataset.statut = projet.statut;

// Actualiser la visibilité des boutons
actualiserBoutonsSuppression();

// Actualiser les statistiques du client
chargerStatistiquesClient();


            alert("Candidature acceptée avec succès !");

        } catch (erreur) {
            console.error("Erreur acceptation :", erreur);
            alert(erreur.message);
            boutonAccepter.disabled = false;
        }
    });

    bloc.appendChild(boutonAccepter);
}

if (candidature.statut === "En attente") {

    const boutonRefuser = document.createElement("button");

    boutonRefuser.textContent = "Refuser";
    boutonRefuser.classList.add("btn-refuser");

    boutonRefuser.addEventListener("click", async function () {

        const confirmation = confirm(
            "Voulez-vous vraiment refuser cette candidature ?"
        );

        if (!confirmation) {
            return;
        }

        boutonRefuser.disabled = true;

        try {
            const reponse = await fetch(
                `/candidatures/${candidature.id}/refuser`,
                {
                    method: "PATCH",
                    credentials: "include"
                }
            );

            const resultat = await reponse.json();

            if (!reponse.ok) {
                throw new Error(
                    resultat.erreur || "Impossible de refuser la candidature."
                );
            }

            candidature.statut = resultat.statut;
            statut.textContent = "Statut : " + resultat.statut;

            // Retirer les deux boutons après le refus
            bloc.querySelector(".btn-accepter")?.remove();
            boutonRefuser.remove();

            alert("Candidature refusée avec succès !");

        } catch (erreur) {
            console.error("Erreur refus :", erreur);
            alert(erreur.message);
            boutonRefuser.disabled = false;
        }
    });

    bloc.appendChild(boutonRefuser);
}


            listeCandidatures.appendChild(bloc);
        });

       } catch (erreur) {
        // Ignorer les erreurs provenant d'une ancienne session
        if (
            versionSession !== versionAuDepart ||
            utilisateurConnecte?.id !== clientIdAuDepart ||
            utilisateurConnecte?.role !== "client" ||
            Number(utilisateurConnecte?.id) !== Number(projet.client_id)
        ) {
            return;
        }

        console.error("Erreur candidatures :", erreur);

        listeCandidatures.textContent =
            "Impossible de charger les candidatures. Vérifiez votre connexion et vos autorisations.";
    }
});

// Identifier le propriétaire du projet
boutonStatut.dataset.clientId = projet.client_id;
boutonStatut.dataset.statut = projet.statut;

// Masquer le bouton par défaut
boutonStatut.hidden = true;

// Ajouter le bouton à la carte du projet
nouvelleCarte.appendChild(boutonStatut);

boutonStatut.addEventListener("click", async function() {

// Vérifier le statut actuel du projet
const statutActuel = projet.statut.trim().toLowerCase();

// Seul un projet en cours peut être terminé manuellement
if (statutActuel !== "en cours") {
    return;
}
// Demander confirmation avant de terminer le projet
const confirmation = window.confirm(
    "Voulez-vous vraiment marquer ce projet comme terminé ?"
);

if (!confirmation) {
    return;
}
// Préparer le nouveau statut
const prochainStatut = "terminé";
console.log("Statut à envoyer à SQLite :", prochainStatut);
    try {
const response = await fetch(`/projets/${projet.id}`, {
    method: "PATCH",
    credentials: "include",
    headers: {
        "Content-Type": "application/json"
    },
    body: JSON.stringify({
        statut: prochainStatut
    })
});

if (!response.ok) {
    throw new Error("Impossible de modifier le statut du projet");
}
projet.statut = prochainStatut;
nouveauStatut.textContent = "Statut : " + prochainStatut;
boutonStatut.dataset.statut = prochainStatut;
boutonPostuler.dataset.statut = prochainStatut;
actualiserBoutonsSuppression();
boutonPostuler.disabled = true;
nouvelleCarte.querySelector(".form-candidature").hidden = true;
// Actualiser automatiquement les compteurs du client
chargerStatistiquesClient();
} catch (erreur) {
    console.error("Erreur lors du changement de statut :", erreur);
    alert("Impossible de modifier le statut. Veuillez réessayer.");
}
});



    // =========================
    // BOUTON SUPPRIMER
    // =========================

    ajouterSuppression(
        nouvelleCarte,
        projet
    );


    // =========================
    // CANDIDATURE
    // =========================




    // =========================
    // AJOUT À LA PAGE
    // =========================

    projetsGrid.appendChild(
        nouvelleCarte
    );
}
function afficherProjetSauvegarde(projet) {

    creerCarteProjet(projet);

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

        const categorie =
            categorieProjet.value;
            console.log(
    "CATÉGORIE ENVOYÉE AU SERVEUR :",
    JSON.stringify(categorie)
    );
     const localisation =
    document.getElementById("localisationProjet").value.trim();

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
    categorie: categorie,
    localisation: localisation,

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


      // Affichage de la carte
creerCarteProjet(projet);

// Actualiser les droits d'affichage des boutons
actualiserBoutonsSuppression();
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
// RECHERCHE ET FILTRE DES PROJETS
// ==================================================

function filtrerProjets() {

    const texteRecherche =
        rechercheProjet.value
            .toLowerCase()
            .trim();

    const categorieChoisie =
        filtreCategorie.value;

    const cartesProjets =
        projetsGrid.querySelectorAll(
            "article"
        );

    let nombreProjetsVisibles = 0;


    cartesProjets.forEach(
        function(carte) {

            const titreElement =
                carte.querySelector("h3");

            const categorieCarte =
                carte.querySelector(
                    ".categorie-projet"
                );


            if (
                titreElement === null ||
                categorieCarte === null
            ) {
                return;
            }


            const titreCarte =
                titreElement.textContent
                    .toLowerCase();


            const categorieCarteTexte =
                categorieCarte.textContent
                    .replace(
                        "Catégorie : ",
                        ""
                    )
                    .trim();


            const correspondRecherche =
                titreCarte.includes(
                    texteRecherche
                );


            const correspondCategorie =
                categorieChoisie === "tous" ||
                categorieChoisie ===
                    categorieCarteTexte;


            if (
                correspondRecherche &&
                correspondCategorie
            ) {

                carte.style.display = "";
                nombreProjetsVisibles++;

            } else {

                carte.style.display = "none";

            }

        }
    );


    compteurProjets.textContent =
        nombreProjetsVisibles === 1
            ? "1 projet trouvé"
            : nombreProjetsVisibles
                + " projets trouvés";


    aucunProjet.hidden =
        nombreProjetsVisibles !== 0;
}


// Recherche projet
rechercheProjet.addEventListener(
    "input",
    filtrerProjets
);


// Filtre catégorie
filtreCategorie.addEventListener(
    "change",
    filtrerProjets
);


// ==================================================
// AFFICHAGE INITIAL DES COMPTEURS
// ==================================================

chargerFreelances();
filtrerProjets();

// =========================
// GESTION DES BOUTONS PROJETS
// =========================

function actualiserBoutonsSuppression() {

    // Publication réservée aux clients connectés
    publierProjet.hidden = !(
        utilisateurConnecte?.role === "client"
    );
    // Fermer le formulaire si l'utilisateur n'est pas client
    if (utilisateurConnecte?.role !== "client") {
        formProjet.hidden = true;
    }
    // Profil professionnel réservé aux freelances connectés
const sectionProfil = document.querySelector("#monProfilFreelance");
const formulaireProfil = document.querySelector("#formProfilFreelance");
const messageProfil = document.querySelector("#messageProfilFreelance");

const estFreelanceConnecte =
    utilisateurConnecte?.role === "freelance";

sectionProfil.hidden = !estFreelanceConnecte;

// Réinitialiser le profil en cas de déconnexion
// ou de connexion avec un compte client
if (!estFreelanceConnecte) {
    formulaireProfil.reset();
    messageProfil.textContent = "";
}

    // Boutons réservés au client propriétaire
    const boutonsClient = document.querySelectorAll(
        ".btn-supprimer[data-client-id], " +
        ".changer-statut[data-client-id], " +
        ".voir-candidatures[data-client-id]"
    );

    boutonsClient.forEach(function(bouton) {

        const estProprietaire =
            utilisateurConnecte?.role === "client" &&
            Number(utilisateurConnecte.id) ===
            Number(bouton.dataset.clientId);

        // Vérifier si c'est le bouton Changer le statut
if (bouton.classList.contains("changer-statut")) {

    const statutProjet =
        bouton.dataset.statut?.trim().toLowerCase();

    bouton.hidden = !(
        estProprietaire &&
        statutProjet === "en cours"
    );

} else if (bouton.classList.contains("btn-supprimer")) {

    const statutProjet =
        bouton.dataset.statut?.trim().toLowerCase();

    const nombreCandidatures =
        Number(bouton.dataset.candidatures);

    bouton.hidden = !(
        estProprietaire &&
        statutProjet === "ouvert" &&
        nombreCandidatures === 0
    );

} else {

    bouton.hidden = !estProprietaire;

}

    });

    // Boutons réservés aux freelances
    const boutonsPostuler = document.querySelectorAll(
        ".postuler-projet[data-action-role='freelance']"
    );
boutonsPostuler.forEach(function(bouton) {

    const estFreelance =
        utilisateurConnecte?.role === "freelance";

    bouton.hidden = !estFreelance;

   if (!estFreelance || !candidaturesFreelanceChargees) {

    bouton.hidden = true;

    const formulaire = bouton.closest("article")
        ?.querySelector(".form-candidature");

    if (formulaire) {
        formulaire.hidden = true;

        formulaire.querySelectorAll("textarea").forEach(function(champ) {
            champ.value = "";
        });
    }

    return;
}

    // Rechercher une candidature pour cette mission
    const candidature = candidaturesFreelance.find(
        function(candidature) {
            return Number(candidature.projet_id) ===
                Number(bouton.dataset.projetId);
        }
    );

       // Vérifier le statut de la mission
    const statutProjet = (bouton.dataset.statut || "")
        .trim()
        .toLowerCase();

    // Bloquer une nouvelle candidature
    if (candidature) {
        bouton.disabled = true;
        bouton.textContent = "Candidature : " + candidature.statut;

    } else if (
        statutProjet === "terminé" ||
        statutProjet === "termine"
    ) {
        bouton.disabled = true;
        bouton.textContent = "Projet terminé";

    } else if (statutProjet !== "ouvert") {
        bouton.disabled = true;
        bouton.textContent = "Candidatures closes";

    } else {
        bouton.disabled = false;
        bouton.textContent = "Postuler";
    }

});



}

// =========================
// CHARGEMENT DES PROJETS
// =========================

// =========================
// CHARGEMENT DES PROJETS
// =========================

async function chargerProjets() {

    try {

        const reponse = await fetch("/projets");

        if (!reponse.ok) {
            throw new Error("Impossible de charger les projets.");
        }

        const projets = await reponse.json();

        // Vider les anciennes cartes pour éviter les doublons
        projetsGrid.replaceChildren();

        projets.forEach((projet) => {

            projet.candidatures =
                Number(projet.candidatures) || 0;

            creerCarteProjet(projet);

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




    // =========================
// INSCRIPTION KËRTECH TALENT
// =========================

const formInscription = document.getElementById("formInscription");
formInscription.addEventListener("submit", function(event) {

    event.preventDefault();
    const nomUtilisateur = document.getElementById("nomInscription").value.trim();
    const emailUtilisateur = document.getElementById("emailInscription").value.trim();
    const motDePasseUtilisateur = document.getElementById("motDePasseInscription").value;
    const roleUtilisateur = document.getElementById("roleInscription").value;
    // Vérification du format de l'adresse email
const emailValide = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

if (!emailValide.test(emailUtilisateur)) {
    const messageInscription = document.getElementById("messageInscription");

    messageInscription.textContent = "Veuillez saisir une adresse email valide.";
    messageInscription.style.color = "red";

    return;
}

console.log("Nom saisi :", nomUtilisateur);
console.log("Email saisi :", emailUtilisateur);
console.log("Mot de passe récupéré :", motDePasseUtilisateur.length, "caractères");
console.log("Rôle choisi :", roleUtilisateur);
const donneesInscription = {
    nom: nomUtilisateur,
    email: emailUtilisateur,
    mot_de_passe: motDePasseUtilisateur,
    role: roleUtilisateur
};
fetch("/inscription", {
    method: "POST",
    headers: {
        "Content-Type": "application/json"
    },
    body: JSON.stringify(donneesInscription)
})
.then(async function(response) {
    const resultat = await response.json();

    if (!response.ok) {
        throw new Error(resultat.erreur || "Erreur lors de l'inscription.");
    }

    return resultat;
})

.then(function(resultat) {
    const messageInscription = document.getElementById("messageInscription");

    messageInscription.textContent = resultat.message;
    messageInscription.style.color = "green";

    formInscription.reset();

    // Effacer le message après 5 secondes
    setTimeout(function() {

        console.log("TEST : délai de 5 secondes terminé");

        if (messageInscription.textContent === resultat.message) {
            messageInscription.textContent = "";
        }

    }, 5000);

})
.catch(function(erreur) {

    const messageInscription = document.getElementById("messageInscription");

    messageInscription.textContent = erreur.message;
    messageInscription.style.color = "red";

});

});
// =========================
// CONNEXION KËRTECH TALENT
// =========================

const formConnexion = document.getElementById("formConnexion");
formConnexion.addEventListener("submit", function(event) {
    event.preventDefault();
    const emailConnexion = document.getElementById("emailConnexion").value.trim();
    const motDePasseConnexion = document.getElementById("motDePasseConnexion").value;
    const donneesConnexion = {
    email: emailConnexion,
    mot_de_passe: motDePasseConnexion
};
fetch("/connexion", {
    method: "POST",
    credentials: "include",
    headers: {
        "Content-Type": "application/json"
    },
    body: JSON.stringify(donneesConnexion)
})
.then(response => response.json())
.then(data => {
    const messageConnexion = document.getElementById("messageConnexion");

    messageConnexion.textContent = data.message || data.erreur;
    messageConnexion.style.color = data.erreur ? "red" : "green";

   // Si la connexion est réussie
if (data.utilisateur && !data.erreur) {

    // Vérifier que le masquage est exécuté
    console.log("Connexion réussie : masquage du formulaire");

    formConnexion.hidden = true;

    console.log("Formulaire masqué :", formConnexion.hidden);

    btnDeconnexion.hidden = false;

// Récupérer les éléments HTML
const espaceUtilisateur = document.getElementById("espaceUtilisateur");
const bienvenueUtilisateur = document.getElementById("bienvenueUtilisateur");
const roleUtilisateur = document.getElementById("roleUtilisateur");

// Afficher l'espace utilisateur
espaceUtilisateur.hidden = false;

// Afficher le nom de l'utilisateur
bienvenueUtilisateur.textContent =
    "Bonjour " + data.utilisateur.nom + " 👋";


 // Mémoriser l'utilisateur connecté
 utilisateurConnecte = data.utilisateur;
 versionSession++;

 // Réinitialiser les candidatures de la session précédente
candidaturesFreelance = [];
candidaturesFreelanceChargees = false;

 // Actualiser les boutons selon le nouvel utilisateur
 actualiserBoutonsSuppression();

 // Vérification temporaire
 console.log("Utilisateur connecté :", utilisateurConnecte);


// Personnaliser l'espace selon le rôle
if (data.utilisateur.role === "freelance") {

    roleUtilisateur.textContent =
        "Espace Freelance : bienvenue sur KërTech Talent !";

    // Afficher les candidatures
    document.getElementById("mesCandidatures").hidden = false;

    // Masquer le tableau de bord client
    document.getElementById("dashboardClient").hidden = true;

   // Charger les candidatures du freelance
chargerMesCandidatures();

// Charger le profil professionnel du freelance
chargerMonProfil();

} else if (data.utilisateur.role === "client") {

    roleUtilisateur.textContent =
        "Espace Client : gérez vos projets sur KërTech Talent !";

    // Masquer les candidatures freelance
    document.getElementById("mesCandidatures").hidden = true;

    // Afficher le tableau de bord client
    document.getElementById("dashboardClient").hidden = false;

    // Charger les statistiques du client
    chargerStatistiquesClient();

    // Charger les candidatures reçues du client
    chargerCandidaturesClient();
}
    // Rendre l'espace personnel visible
    espaceUtilisateur.hidden = false;
}
})
.catch(error => {
    console.error("Erreur réseau :", error);

    const messageConnexion = document.getElementById("messageConnexion");
    messageConnexion.textContent = "Impossible de contacter le serveur.";
    messageConnexion.style.color = "red";
});

    console.log("Formulaire de connexion détecté !");
});

/* ==========================================
   CHARGEMENT DU PROFIL PROFESSIONNEL
========================================== */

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
    credentials: "include"
})

.then(response => response.json())
.then(data => {

    // Vérifier si l'utilisateur est connecté
if (data.connecte === true && data.utilisateur) {

    // Masquer le formulaire si la session est active
    document.getElementById("formConnexion").hidden = true;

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
    }

})
.catch(error => {
    console.error("Erreur de vérification de session :", error);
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


        // Masquer le bouton de déconnexion
btnDeconnexion.hidden = true;
// Réafficher le formulaire de connexion
document.getElementById("formConnexion").hidden = false;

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
