const formulaire = document.querySelector("#formNouveauMotDePasse");

const nouveauMotDePasse = document.querySelector("#nouveauMotDePasse");

const confirmationMotDePasse = document.querySelector("#confirmationMotDePasse");

const bouton = document.querySelector("#btnNouveauMotDePasse");

const message = document.querySelector("#messageNouveauMotDePasse");


// Récupération du jeton depuis le lien reçu par email

const parametres = new URLSearchParams(
    window.location.hash.substring(1)
);

const jeton = parametres.get("jeton");


// Retirer le jeton de la barre d'adresse

window.history.replaceState(
    null,
    "",
    window.location.pathname
);


// Fonction d'affichage des messages

function afficherMessage(texte, succes = false) {

    message.textContent = texte;

    message.className = succes
        ? "message-reinitialisation-succes"
        : "message-reinitialisation-erreur";

}


// Vérification du format du jeton

const jetonValide = /^[a-f0-9]{64}$/.test(jeton || "");

if (!jetonValide) {

    formulaire.hidden = true;

    afficherMessage(
        "Lien de réinitialisation invalide. Demandez un nouveau lien."
    );

}


let envoiEnCours = false;
let reinitialisationTerminee = false;


// Soumission du formulaire

formulaire.addEventListener("submit", async function (event) {

    event.preventDefault();

    if (!jetonValide || envoiEnCours || reinitialisationTerminee) {
        return;
    }

    const motDePasse = nouveauMotDePasse.value;

    const confirmation = confirmationMotDePasse.value;


    // Vérification de la longueur

    if (motDePasse.length < 12 || !motDePasse.trim()) {

        afficherMessage(
            "Le mot de passe doit contenir au minimum 12 caractères."
        );

        return;

    }


    // Vérification de la limite bcrypt

    if (new TextEncoder().encode(motDePasse).length > 72) {

        afficherMessage(
            "Le mot de passe est trop long."
        );

        return;

    }


    // Vérification de la confirmation

    if (motDePasse !== confirmation) {

        afficherMessage(
            "Les deux mots de passe ne correspondent pas."
        );

        return;

    }


    envoiEnCours = true;

    bouton.disabled = true;

    bouton.textContent = "Réinitialisation en cours...";

    message.textContent = "";


    try {

        const reponse = await fetch("/reinitialiser-mot-de-passe", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                jeton: jeton,
                mot_de_passe: motDePasse
            })

        });

        const resultat = await reponse.json();

        if (!reponse.ok) {

            throw new Error(
                resultat.erreur || "Impossible de réinitialiser le mot de passe."
            );

        }

        reinitialisationTerminee = true;

        formulaire.reset();

        formulaire.hidden = true;

        afficherMessage(resultat.message, true);


    } catch (erreur) {

        afficherMessage(erreur.message);


    } finally {

        envoiEnCours = false;

        bouton.disabled = reinitialisationTerminee;

        bouton.textContent = "Réinitialiser mon mot de passe";

    }

});