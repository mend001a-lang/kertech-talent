const formulaire = document.querySelector("#formMotDePasseOublie");
const email = document.querySelector("#emailReinitialisation");
const bouton = document.querySelector("#btnReinitialisation");
const message = document.querySelector("#messageReinitialisation");

let envoiEnCours = false;

formulaire.addEventListener("submit", async function (event) {

    event.preventDefault();

    if (envoiEnCours) return;

    envoiEnCours = true;
    bouton.disabled = true;
    bouton.textContent = "Envoi en cours...";

    message.textContent = "";
    message.className = "";

    try {

        const reponse = await fetch("/mot-de-passe-oublie", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: email.value.trim()
            })
        });

        const resultat = await reponse.json();

        if (!reponse.ok) {
            throw new Error(
                resultat.erreur || "Impossible d'envoyer la demande."
            );
        }

        message.textContent = resultat.message;
        message.className = "message-reinitialisation-succes";

        formulaire.reset();

    } catch (erreur) {

        message.textContent = erreur.message;
        message.className = "message-reinitialisation-erreur";

    } finally {

        envoiEnCours = false;
        bouton.disabled = false;
        bouton.textContent = "Envoyer le lien";

    }

});