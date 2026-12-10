// =========================
// CONNEXION KËRTECH TALENT
// =========================

const formConnexion = document.getElementById("formConnexion");
const btnConnexion = document.getElementById("btnConnexion");
const messageConnexion = document.getElementById("messageConnexion");

let connexionEnCours = false;

// Activer le bouton

btnConnexion.disabled = false;


// Fonction d'affichage des messages

function afficherMessage(texte, succes = false) {

    messageConnexion.textContent = texte;

    messageConnexion.className = succes
        ? "message-reinitialisation-succes"
        : "message-reinitialisation-erreur";

}


// Soumission du formulaire

formConnexion.addEventListener("submit", async function (event) {

    event.preventDefault();

    if (connexionEnCours) return;

    const emailConnexion = document.getElementById("emailConnexion").value.trim();

    const motDePasseConnexion = document.getElementById("motDePasseConnexion").value;


    // Vérification des champs

    if (!emailConnexion || !motDePasseConnexion) {

        afficherMessage("Veuillez renseigner tous les champs.");

        return;

    }


    const donneesConnexion = {

        email: emailConnexion,

        mot_de_passe: motDePasseConnexion

    };


    // Protection contre les doubles clics

    connexionEnCours = true;

    btnConnexion.disabled = true;

    btnConnexion.textContent = "Connexion en cours...";

    afficherMessage("");


    try {

        const reponse = await fetch("/connexion", {

            method: "POST",

            credentials: "include",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(donneesConnexion)

        });


        const data = await reponse.json();


        if (!reponse.ok || !data.utilisateur) {

            throw new Error(
                data.erreur || "Impossible de vous connecter."
            );

        }


        // Connexion réussie

        afficherMessage("Connexion réussie !", true);

        formConnexion.reset();


        // Redirection selon le rôle

        if (data.utilisateur.role === "client") {

            window.location.replace("/#dashboardClient");

        } else if (data.utilisateur.role === "freelance") {

            window.location.replace("/#espaceUtilisateur");

        } else {

            window.location.replace("/");

        }

        return;


    } catch (erreur) {

        afficherMessage(erreur.message);

        connexionEnCours = false;

        btnConnexion.disabled = false;

        btnConnexion.textContent = "Se connecter";

    }

});