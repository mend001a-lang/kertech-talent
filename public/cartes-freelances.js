
function creerCarteFreelance(freelance, roleVisiteur = null) {

    const carte = document.createElement("article");
    carte.classList.add("carte-freelance");

    // Nom du freelance
    const nom = document.createElement("h3");
    nom.textContent = freelance.nom;

    // Spécialité
    const specialite = document.createElement("p");
    specialite.classList.add("specialite-freelance");
    specialite.textContent = freelance.specialite;

    // ==========================================
    // COMPÉTENCES SOUS FORME D'ÉTIQUETTES
    // ==========================================

    const toutesLesCompetences =
        String(freelance.competences ?? "")
            .split(/[,;\n]+/)
            .map(competence => competence.trim())
            .filter(Boolean);

    const competences = document.createElement("div");
    competences.classList.add("competences-etiquettes");

    const limiteCompetences = 5;

    toutesLesCompetences
        .slice(0, limiteCompetences)
        .forEach(competence => {

            const etiquette = document.createElement("span");

            etiquette.classList.add("etiquette-competence");
            etiquette.textContent = competence;

            competences.appendChild(etiquette);

        });

    if (toutesLesCompetences.length > limiteCompetences) {

        const supplement = document.createElement("span");

        supplement.classList.add("etiquette-competence");

        supplement.textContent =
            "+" +
            (toutesLesCompetences.length - limiteCompetences);

        competences.appendChild(supplement);

    }

    // ==========================================
    // APERÇU DE LA PRÉSENTATION
    // ==========================================

    const presentation = document.createElement("p");

    presentation.classList.add(
        "presentation-freelance",
        "presentation-apercu"
    );

    presentation.textContent = freelance.presentation;

    // Localisation
    const localisation = document.createElement("p");

    localisation.classList.add("localisation-freelance");

    localisation.textContent =
        "📍 " + freelance.localisation;

    // Construire l'aperçu de la carte
    carte.appendChild(nom);
    carte.appendChild(specialite);
    carte.appendChild(competences);
    carte.appendChild(presentation);
    carte.appendChild(localisation);

    // ==========================================
    // PROFIL COMPLET
    // ==========================================

    const details = document.createElement("details");

    details.classList.add("details-freelance");

    const boutonDetails = document.createElement("summary");

    boutonDetails.classList.add("btn-details-freelance");

    boutonDetails.textContent = "Voir le profil complet →";

    details.appendChild(boutonDetails);

    const contenuDetails = document.createElement("div");

    contenuDetails.classList.add("contenu-details-freelance");

    // Toutes les compétences
    const titreCompetences = document.createElement("h4");

    titreCompetences.textContent = "Toutes les compétences";

    const competencesCompletes = document.createElement("p");

    competencesCompletes.classList.add("competences-freelance");

    competencesCompletes.textContent = freelance.competences;

    contenuDetails.appendChild(titreCompetences);
    contenuDetails.appendChild(competencesCompletes);

    // Présentation complète
    const titrePresentation = document.createElement("h4");

    titrePresentation.textContent = "Présentation professionnelle";

    const presentationComplete = document.createElement("p");

    presentationComplete.classList.add("presentation-freelance");

    presentationComplete.textContent = freelance.presentation;

    contenuDetails.appendChild(titrePresentation);
    contenuDetails.appendChild(presentationComplete);

    // ==========================================
    // LIENS PROFESSIONNELS V1.1
    // ==========================================

    const blocLiens = document.createElement("div");
    blocLiens.classList.add("liens-freelance");

    const titreLiens = document.createElement("h4");
    titreLiens.textContent = "Liens professionnels";

    const listeLiens = document.createElement("div");
    listeLiens.classList.add("liste-liens-freelance");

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

    if (listeLiens.childElementCount > 0) {

        blocLiens.appendChild(titreLiens);
        blocLiens.appendChild(listeLiens);

        contenuDetails.appendChild(blocLiens);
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

  if (listeContact.childElementCount > 0) {

    blocContact.appendChild(titreContact);
    blocContact.appendChild(listeContact);

} else {

    const messageContact = document.createElement("p");

    if (roleVisiteur === "client") {

        messageContact.textContent =
            "Ce freelance n'a pas communiqué ses coordonnées.";

    } else if (roleVisiteur === "freelance") {

        messageContact.textContent =
            "Les coordonnées sont réservées aux donneurs de missions connectés.";

    } else {

        messageContact.textContent =
            "Connectez-vous ou inscrivez-vous en tant que donneur de missions pour accéder aux coordonnées autorisées.";

    }

    blocContact.appendChild(titreContact);
    blocContact.appendChild(messageContact);

    if (!roleVisiteur) {

        const lienConnexion = document.createElement("a");

        lienConnexion.href = "connexion.html";
        lienConnexion.textContent = "Se connecter";
        lienConnexion.classList.add("lien-contact");

        const lienInscription = document.createElement("a");

        lienInscription.href = "inscription.html";
        lienInscription.textContent = "S'inscrire";
        lienInscription.classList.add("lien-contact");

        listeContact.appendChild(lienConnexion);
        listeContact.appendChild(lienInscription);

        blocContact.appendChild(listeContact);
    }
}

contenuDetails.appendChild(blocContact);

    // Ajouter le contenu complet
    details.appendChild(contenuDetails);

    carte.appendChild(details);

    // Adapter le libellé à l'ouverture et à la fermeture
    details.addEventListener("toggle", () => {

        boutonDetails.textContent = details.open
            ? "Réduire le profil ↑"
            : "Voir le profil complet →";

        presentation.hidden = details.open;

    });

    return carte;
}
