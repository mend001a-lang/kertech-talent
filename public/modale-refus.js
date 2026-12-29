function demanderMessageRefus() {

    const modale = document.getElementById("modaleRefus");
    const textarea = document.getElementById("messageRefus");
    const compteur = document.getElementById("compteurMessageRefus");
    const boutonAnnuler = document.getElementById("annulerRefus");
    const boutonConfirmer = document.getElementById("confirmerRefus");

    return new Promise((resolve) => {

        textarea.value = "";
        compteur.textContent = "0 / 1500 caractères";
        modale.hidden = false;
        textarea.focus();

        function actualiserCompteur() {
            compteur.textContent =
                `${textarea.value.length} / 1500 caractères`;
        }

        function terminer(valeur) {

            modale.hidden = true;

            textarea.removeEventListener("input", actualiserCompteur);
            boutonAnnuler.removeEventListener("click", annuler);
            boutonConfirmer.removeEventListener("click", confirmer);

            resolve(valeur);
        }

        function annuler() {
            terminer(null);
        }

        function confirmer() {
            terminer(textarea.value.trim());
        }

        textarea.addEventListener("input", actualiserCompteur);
        boutonAnnuler.addEventListener("click", annuler);
        boutonConfirmer.addEventListener("click", confirmer);
    });
}