// =========================
// INSCRIPTION KËRTECH TALENT
// =========================

const formInscription = document.getElementById("formInscription");
const btnInscription = document.getElementById("btnInscription");
const messageInscription = document.getElementById("messageInscription");

let inscriptionEnCours = false;
let minuterieMessage;

// Activer le bouton lorsque le JavaScript est chargé

btnInscription.disabled = false;


// Fonction d'affichage des messages

function afficherMessage(texte, succes = false) {

    clearTimeout(minuterieMessage);

    messageInscription.textContent = texte;

    messageInscription.className = succes
        ? "message-reinitialisation-succes"
        : "message-reinitialisation-erreur";

}


// Soumission du formulaire

formInscription.addEventListener("submit", async function (event) {

    event.preventDefault();

    if (inscriptionEnCours) return;

    const nomUtilisateur = document.getElementById("nomInscription").value.trim();

    const emailUtilisateur = document.getElementById("emailInscription").value.trim();

    const motDePasseUtilisateur = document.getElementById("motDePasseInscription").value;

    const roleUtilisateur = document.getElementById("roleInscription").value;


    // Vérification du nom

    if (!nomUtilisateur) {

        afficherMessage("Veuillez saisir votre prénom et votre nom.");

        return;

    }


    // Vérification de l'adresse email

    const emailValide = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailValide.test(emailUtilisateur)) {

        afficherMessage("Veuillez saisir une adresse email valide.");

        return;

    }


    // Vérification du mot de passe

    if (motDePasseUtilisateur.length < 12 || !motDePasseUtilisateur.trim()) {

        afficherMessage(
            "Votre mot de passe doit contenir au minimum 12 caractères."
        );

        return;

    }


    if (new TextEncoder().encode(motDePasseUtilisateur).length > 72) {

        afficherMessage("Votre mot de passe est trop long.");

        return;

    }


    // Vérification du rôle

    if (!["freelance", "client"].includes(roleUtilisateur)) {

        afficherMessage("Veuillez choisir votre profil.");

        return;

    }


    // Préparation des données

    const donneesInscription = {

        nom: nomUtilisateur,

        email: emailUtilisateur,

        mot_de_passe: motDePasseUtilisateur,

        role: roleUtilisateur

    };


    // Protection contre les envois multiples

    inscriptionEnCours = true;

    btnInscription.disabled = true;

    btnInscription.textContent = "Création en cours...";

    afficherMessage("");


    try {

        const reponse = await fetch("/inscription", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(donneesInscription)

        });


        const resultat = await reponse.json();


        if (!reponse.ok) {

            throw new Error(
                resultat.erreur || "Erreur lors de l'inscription."
            );

        }


        afficherMessage(resultat.message, true);

        formInscription.reset();


        // Effacer le message après 5 secondes

        minuterieMessage = setTimeout(function () {

            messageInscription.textContent = "";

        }, 5000);


    } catch (erreur) {

        afficherMessage(erreur.message);


    } finally {

        inscriptionEnCours = false;

        btnInscription.disabled = false;

        btnInscription.textContent = "Créer mon compte";

    }

});