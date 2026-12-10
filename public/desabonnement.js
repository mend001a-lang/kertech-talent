const bouton = document.querySelector("#confirmerDesabonnement");
const message = document.querySelector("#messageDesabonnement");

// Récupération des paramètres du lien
const parametres = new URLSearchParams(window.location.search);

const valeurAbonnement = parametres.get("valeurAbonnement");
const jeton = parametres.get("jeton");

// Vérification du format des paramètres
const formatValide = /^[a-f0-9]{64}$/;

if (
    !valeurAbonnement ||
    !jeton ||
    !formatValide.test(valeurAbonnement) ||
    !formatValide.test(jeton)
) {

    message.textContent = "Lien de désabonnement invalide.";
    message.style.color = "#B91C1C";

} else {

    bouton.disabled = false;

    // Retrait des paramètres sensibles de l'URL affichée
    window.history.replaceState(
        null,
        "",
        window.location.pathname
    );

    bouton.addEventListener("click", async () => {

        bouton.disabled = true;

        message.textContent = "Désabonnement en cours...";
        message.style.color = "#1F2937";

        try {

            const reponse = await fetch(
                "/notifications-missions/desabonnement",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        valeurAbonnement,
                        jeton
                    })
                }
            );

            const resultat = await reponse.json();

            if (!reponse.ok) {

                message.textContent =
                    resultat.erreur ||
                    "Impossible de vous désabonner.";

                message.style.color = "#B91C1C";

                bouton.disabled = false;

                return;
            }

            message.textContent = resultat.message;
            message.style.color = "#047857";

            bouton.textContent = "Désabonnement confirmé";

        } catch (erreur) {

            message.textContent =
                "Erreur de connexion. Veuillez réessayer.";

            message.style.color = "#B91C1C";

            bouton.disabled = false;
        }
    });
}