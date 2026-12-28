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
    // Consentement pour les missions administratives
const missionAdministrative =
    projet.publication_admin === 1 &&
    projet.client_id === null;

const consentementTransmission =
    document.createElement("input");

consentementTransmission.type = "checkbox";
consentementTransmission.checked = false;

if (missionAdministrative) {

    const labelConsentement =
        document.createElement("label");

    labelConsentement.classList.add(
        "consentement-transmission"
    );

    labelConsentement.append(
        consentementTransmission,
        document.createTextNode(
            " J'autorise KërTech Talent à transmettre mon nom et mon message de candidature à l'entreprise concernée par cette mission."
        )
    );

    envoyerCandidature.before(labelConsentement);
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

// Réinitialiser le consentement à la fermeture
if (formulaireCandidature.hidden) {
    consentementTransmission.checked = false;
}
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
    message: messageUtilisateur,
    consentement_transmission:
        missionAdministrative &&
        consentementTransmission.checked ? 1 : 0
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
consentementTransmission.checked = false;
formulaireCandidature.hidden = true;

// Afficher la confirmation en dehors du formulaire
formulaireCandidature.after(messageSuccesCandidature);

messageSuccesCandidature.textContent =
    resultat.message || "Candidature envoyée avec succès !";

messageSuccesCandidature.style.color = "#065F46";
// Effacer la confirmation après 5 secondes
setTimeout(() => {

    if (!sessionValide()) {
        return;
    }

    messageSuccesCandidature.textContent = "";

}, 5000);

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
    document.getElementById("messageMesCandidatures") ||
    document.getElementById("messageProjet");

        const confirmation =
            "Candidature enregistrée avec succès !";

       if (candidaturesFreelanceChargees && messageConfirmation) {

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

// Actualiser les missions depuis SQLite
await chargerProjets();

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




function creerCarteProjet(projet) {
    console.log("Projet :", projet.id);
console.log("Propriétaire :", projet.client_id);
console.log("Utilisateur connecté :", utilisateurConnecte);

   const nouvelleCarte =
    document.createElement("article");

nouvelleCarte.classList.add("carte-mission");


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

    if (projet.publication_admin === 1) {

        nouveauDonneur.textContent =
            "Mission proposée par : " + projet.nom_donneur +
            " (" + typeDonneur + ")";

        const mentionKTT = document.createElement("span");

        mentionKTT.classList.add("mention-publication-ktt");

        mentionKTT.textContent =
            "Mission publiée par KërTech Talent pour le compte de l'entreprise.";

        nouveauDonneur.appendChild(mentionKTT);

    } else {

        nouveauDonneur.textContent =
            "Publié par : " + projet.nom_donneur +
            " (" + typeDonneur + ")";
    }
}
// ========================================
// BADGE ENTREPRISE VERIFIEE
// ========================================

if (
    projet.entreprise_verifiee === 1 &&
    projet.type_donneur === "organisation"
) {

    const badgeEntreprise = document.createElement("span");

    badgeEntreprise.className = "badge-entreprise-verifiee";

    badgeEntreprise.textContent = "✓ Entreprise vérifiée";

    badgeEntreprise.title =
        "Identité professionnelle vérifiée par KërTech Talent. " +
        "Cette vérification ne constitue pas une garantie de paiement.";

    nouveauDonneur.appendChild(badgeEntreprise);

}
    // =========================
    // DESCRIPTION
    // =========================

  const nouvelleDescription =
    document.createElement("p");

nouvelleDescription.classList.add(
    "description-mission",
    "description-apercu"
);

nouvelleDescription.textContent =
    projet.description;

// Description complète de la mission
const detailsMission = document.createElement("details");

detailsMission.classList.add("details-mission");

const boutonDetails = document.createElement("summary");

boutonDetails.classList.add("btn-details-mission");

boutonDetails.textContent =
    "Voir les détails de la mission →";

const descriptionComplete = document.createElement("p");

descriptionComplete.classList.add("description-complete-mission");

descriptionComplete.textContent = projet.description;

detailsMission.appendChild(boutonDetails);
detailsMission.appendChild(descriptionComplete);

detailsMission.addEventListener("toggle", () => {

    boutonDetails.textContent = detailsMission.open
        ? "Réduire les détails ↑"
        : "Voir les détails de la mission →";

    nouvelleDescription.hidden = detailsMission.open;

});


    // =========================
// BUDGET
// =========================
const nouveauBudget = document.createElement("p");

nouveauBudget.classList.add("budget-mission");

nouveauBudget.textContent =
    "Budget : " +
    (projet.budget == null
        ? "À discuter"
      : Number(projet.budget).toLocaleString("fr-FR") +
    (projet.devise === "EUR" ? " €" : " FCFA"));

        // =========================
// LOCALISATION
// =========================

const nouvelleLocalisation = document.createElement("p");

if (projet.localisation && projet.localisation.trim() !== "") {
    nouvelleLocalisation.textContent =
        "📍 Localisation : " + projet.localisation;
}
// =========================
// LANGUES REQUISES
// =========================

const nouvellesLangues = document.createElement("p");

if (projet.langues && projet.langues.trim() !== "") {
    nouvellesLangues.textContent =
        "🌐 Langue(s) requise(s) : " + projet.langues;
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

  nouveauStatut.classList.add("statut-projet");

function afficherStatutMission() {

    const statut = String(projet.statut || "")
        .trim()
        .toLowerCase();

    nouveauStatut.classList.remove(
        "mission-ouverte",
        "mission-en-cours",
        "mission-terminee"
    );

    if (statut === "ouvert") {

        nouveauStatut.textContent = "Ouverte";
        nouveauStatut.classList.add("mission-ouverte");

    } else if (statut === "en cours") {

        nouveauStatut.textContent = "En cours";
        nouveauStatut.classList.add("mission-en-cours");

    } else if (
        statut === "terminé" ||
        statut === "termine"
    ) {

        nouveauStatut.textContent = "Terminée";
        nouveauStatut.classList.add("mission-terminee");

    } else {

        nouveauStatut.textContent =
            projet.statut || "Statut non renseigné";

    }

}

afficherStatutMission();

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
nouvelleCarte.appendChild(detailsMission);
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
afficherStatutMission();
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

    if (boutonRefuser.disabled) return;

    // 1. Demander un message facultatif
    const saisie = window.prompt(
        "Message au freelance (facultatif, 500 caractères maximum).\n\nLaissez vide pour refuser sans message.",
        ""
    );

    if (saisie === null) return;

    const messageRefus = saisie.trim();

    if (messageRefus.length > 500) {
        alert("Le message ne doit pas dépasser 500 caractères.");
        return;
    }

    // 2. Confirmer le refus
    const confirmation = confirm(
        "Voulez-vous vraiment refuser cette candidature ?"
    );

    if (!confirmation) return;

    boutonRefuser.disabled = true;

    const boutonAccepterAssocie =
        bloc.querySelector(".btn-accepter");

    if (boutonAccepterAssocie) {
        boutonAccepterAssocie.disabled = true;
    }

    try {

        // 3. Envoyer le refus et le message
        const reponse = await fetch(
            `/candidatures/${candidature.id}/refuser`,
            {
                method: "PATCH",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    message_refus: messageRefus
                })
            }
        );

        const resultat = await reponse.json();

        if (!bloc.isConnected) return;

        if (!reponse.ok) {
            throw new Error(
                resultat.erreur ||
                "Impossible de refuser la candidature."
            );
        }

        // 4. Actualiser le statut
        candidature.statut = resultat.statut;
        statut.textContent = "Statut : " + resultat.statut;

        boutonAccepterAssocie?.remove();
        boutonRefuser.remove();

        alert("Candidature refusée avec succès !");

    } catch (erreur) {

        if (!bloc.isConnected) return;

        console.error("Erreur refus :", erreur);
        alert(erreur.message);

        boutonRefuser.disabled = false;

        if (boutonAccepterAssocie) {
            boutonAccepterAssocie.disabled = false;
        }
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
afficherStatutMission();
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
// RETOURNER LA CARTE CRÉÉE
// =========================

return nouvelleCarte;
}
// ==================================================
// GESTION DES DROITS D'AFFICHAGE DES CARTES MISSIONS
// ==================================================

function actualiserBoutonsMissions() {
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
