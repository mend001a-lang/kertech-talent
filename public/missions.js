
// ==================================================
// ÉLÉMENTS HTML
// ==================================================

const projetsGrid =
    document.getElementById("projetsGrid");

const rechercheProjet =
    document.getElementById("rechercheProjet");

const filtreCategorie =
    document.getElementById("filtreCategorie");

const filtreLocalisation =
    document.getElementById("filtreLocalisation");

const compteurProjets =
    document.getElementById("compteurProjets");

const aucunProjet =
    document.getElementById("aucunProjet");

const messageProjet =
    document.getElementById("messageProjet");

const publierProjet =
    document.getElementById("publierProjet");

const reinitialiserFiltres =
    document.getElementById("reinitialiserFiltres");

const paginationMissions =
    document.getElementById("paginationMissions");

const pagePrecedente =
    document.getElementById("pagePrecedente");

const pageSuivante =
    document.getElementById("pageSuivante");

const numeroPage =
    document.getElementById("numeroPage");


// ==================================================
// VARIABLES
// ==================================================

let toutesLesMissions = [];

let pageActuelle = 1;

let chargementReussi = false;

let versionChargementMissions = 0;

const MISSIONS_PAR_PAGE = 12;


// ==================================================
// SESSION UTILISATEUR
// ==================================================

let utilisateurConnecte = null;

let versionSession = 0;

let candidaturesFreelance = [];

let candidaturesFreelanceChargees = false;


// ==================================================
// NORMALISATION DU TEXTE
// ==================================================

function normaliserTexte(texte) {

    return String(texte ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();

}


// ==================================================
// REMPLISSAGE DES FILTRES
// ==================================================

function remplirFiltre(select, propriete) {

    const ancienneValeur = select.value;

    const valeurs = new Map();

    toutesLesMissions.forEach((mission) => {

        const valeur =
            String(mission[propriete] ?? "").trim();

        if (valeur) {

            valeurs.set(
                normaliserTexte(valeur),
                valeur
            );

        }

    });

    select.length = 1;

    const valeursTriees =
        [...valeurs.values()].sort(
            (a, b) => a.localeCompare(b, "fr")
        );

    valeursTriees.forEach((valeur) => {

        const option =
            document.createElement("option");

        option.value = normaliserTexte(valeur);

        option.textContent = valeur;

        select.appendChild(option);

    });

    select.value = ancienneValeur;

    if (select.selectedIndex === -1) {
        select.selectedIndex = 0;
    }

}


// ==================================================
// RECHERCHE ET FILTRAGE
// ==================================================

function obtenirMissionsFiltrees() {

    const motsRecherche =
        normaliserTexte(rechercheProjet.value)
            .split(/\s+/)
            .filter(Boolean);

    const categorieChoisie =
        filtreCategorie.value;

    const localisationChoisie =
        filtreLocalisation.value;

    return toutesLesMissions.filter((mission) => {

        const texteMission = normaliserTexte([

            mission.titre,
            mission.description,
            mission.categorie,
            mission.localisation,
            mission.nom_donneur

        ].join(" "));

        const correspondRecherche =
            motsRecherche.every(
                (mot) => texteMission.includes(mot)
            );

        const correspondCategorie =
            !categorieChoisie ||
            normaliserTexte(mission.categorie) ===
                categorieChoisie;

        const correspondLocalisation =
            !localisationChoisie ||
            normaliserTexte(mission.localisation) ===
                localisationChoisie;

        return (
            correspondRecherche &&
            correspondCategorie &&
            correspondLocalisation
        );

    });

}


// ==================================================
// ACTUALISATION DES DROITS D'AFFICHAGE
// ==================================================

function actualiserBoutonsSuppression() {

    publierProjet.hidden =
        utilisateurConnecte?.role !== "client";

    actualiserBoutonsMissions();

}


// ==================================================
// AFFICHAGE ET PAGINATION
// ==================================================

function afficherMissions() {

    if (!chargementReussi) {
        return;
    }

    const missionsFiltrees =
        obtenirMissionsFiltrees();

    const nombreTotal =
        missionsFiltrees.length;

    const nombrePages = Math.max(

        1,

        Math.ceil(
            nombreTotal / MISSIONS_PAR_PAGE
        )

    );

    pageActuelle = Math.max(
        1,
        Math.min(pageActuelle, nombrePages)
    );

    const debut =
        (pageActuelle - 1) * MISSIONS_PAR_PAGE;

    const missionsPage =
        missionsFiltrees.slice(
            debut,
            debut + MISSIONS_PAR_PAGE
        );

    projetsGrid.replaceChildren();

    missionsPage.forEach((mission) => {

        mission.candidatures =
            Number(mission.candidatures) || 0;

        projetsGrid.appendChild(
            creerCarteProjet(mission)
        );

    });

    compteurProjets.textContent =
        nombreTotal === 1
            ? "1 mission trouvée"
            : nombreTotal + " missions trouvées";

    aucunProjet.hidden = nombreTotal !== 0;

    paginationMissions.hidden =
        nombrePages <= 1;

    numeroPage.textContent =
        "Page " + pageActuelle +
        " sur " + nombrePages;

    pagePrecedente.disabled =
        pageActuelle <= 1;

    pageSuivante.disabled =
        pageActuelle >= nombrePages;

    actualiserBoutonsSuppression();

}


// ==================================================
// COMPATIBILITÉ AVEC LES CARTES PARTAGÉES
// ==================================================

function filtrerProjets() {

    afficherMissions();

}

async function chargerStatistiquesClient() {

    // Le tableau de bord client se trouve sur l'accueil.
    // Ses statistiques seront rechargées à son ouverture.

}


// ==================================================
// CHARGEMENT DES MISSIONS DEPUIS L'API
// ==================================================

async function chargerProjets() {

    const versionActuelle =
        ++versionChargementMissions;

    try {

        const reponse = await fetch("/projets", {

            credentials: "include",

            cache: "no-store"

        });

        if (!reponse.ok) {

            throw new Error(
                "Impossible de charger les missions."
            );

        }

        const missions = await reponse.json();

        if (
            versionActuelle !==
            versionChargementMissions
        ) {
            return;
        }

        if (!Array.isArray(missions)) {

            throw new Error(
                "Format des missions invalide."
            );

        }

        toutesLesMissions = missions;

        remplirFiltre(
            filtreCategorie,
            "categorie"
        );

        remplirFiltre(
            filtreLocalisation,
            "localisation"
        );

        chargementReussi = true;

        afficherMissions();

    } catch (erreur) {

        if (
            versionActuelle !==
            versionChargementMissions
        ) {
            return;
        }

        chargementReussi = false;

        projetsGrid.replaceChildren();

        paginationMissions.hidden = true;

        aucunProjet.hidden = true;

        compteurProjets.textContent =
            "Impossible de charger les missions.";

        console.error(erreur);

    }

}


// ==================================================
// CHARGEMENT DES CANDIDATURES DU FREELANCE
// ==================================================

async function chargerMesCandidatures() {

    if (utilisateurConnecte?.role !== "freelance") {
        return;
    }

    const versionAuDepart = versionSession;

    const utilisateurAuDepart =
        utilisateurConnecte.id;

    candidaturesFreelanceChargees = false;

    actualiserBoutonsSuppression();

    try {

        const reponse =
            await fetch("/mes-candidatures", {

                credentials: "include",

                cache: "no-store"

            });

        if (!reponse.ok) {

            throw new Error(
                "Impossible de charger les candidatures."
            );

        }

        const candidatures =
            await reponse.json();

        if (

            versionAuDepart !== versionSession ||

            utilisateurConnecte?.id !==
                utilisateurAuDepart

        ) {
            return;
        }

        if (!Array.isArray(candidatures)) {

            throw new Error(
                "Format des candidatures invalide."
            );

        }

        candidaturesFreelance = candidatures;

        candidaturesFreelanceChargees = true;

        actualiserBoutonsSuppression();

    } catch (erreur) {

        if (versionAuDepart !== versionSession) {
            return;
        }

        candidaturesFreelance = [];

        candidaturesFreelanceChargees = false;

        actualiserBoutonsSuppression();

        messageProjet.textContent =
            "Impossible de vérifier vos candidatures.";

        console.error(erreur);

    }

}


// ==================================================
// RESTAURATION DE LA SESSION
// ==================================================

async function restaurerSession() {

    const versionActuelle = ++versionSession;

    utilisateurConnecte = null;

    candidaturesFreelance = [];

    candidaturesFreelanceChargees = false;

    projetsGrid.replaceChildren();

    actualiserBoutonsSuppression();

    try {

        const reponse = await fetch("/session", {

            credentials: "include",

            cache: "no-store"

        });

        if (!reponse.ok) {
            return;
        }

        const resultat = await reponse.json();

        if (versionActuelle !== versionSession) {
            return;
        }

        if (resultat.connecte && resultat.utilisateur) {

            utilisateurConnecte =
                resultat.utilisateur;

            if (
                utilisateurConnecte.role === "freelance"
            ) {

                await chargerMesCandidatures();

            }

        }

        actualiserBoutonsSuppression();

    } catch (erreur) {

        console.error(
            "Erreur de restauration de session :",
            erreur
        );

    }

}


// ==================================================
// ÉVÉNEMENTS DES FILTRES
// ==================================================

rechercheProjet.addEventListener("input", () => {

    pageActuelle = 1;

    afficherMissions();

});

filtreCategorie.addEventListener("change", () => {

    pageActuelle = 1;

    afficherMissions();

});

filtreLocalisation.addEventListener("change", () => {

    pageActuelle = 1;

    afficherMissions();

});

reinitialiserFiltres.addEventListener("click", () => {

    rechercheProjet.value = "";

    filtreCategorie.value = "";

    filtreLocalisation.value = "";

    pageActuelle = 1;

    afficherMissions();

});


// ==================================================
// BOUTONS DE PAGINATION
// ==================================================

pagePrecedente.addEventListener("click", () => {

    pageActuelle--;

    afficherMissions();

    compteurProjets.scrollIntoView({

        behavior: "smooth",

        block: "start"

    });

});

pageSuivante.addEventListener("click", () => {

    pageActuelle++;

    afficherMissions();

    compteurProjets.scrollIntoView({

        behavior: "smooth",

        block: "start"

    });

});


// ==================================================
// MENU BURGER
// ==================================================

const menuBurger =
    document.getElementById("menuBurger");

const navigationPrincipale =
    document.getElementById("navigationPrincipale");

menuBurger.addEventListener("click", () => {

    const menuOuvert =
        navigationPrincipale.classList.toggle("ouvert");

    menuBurger.setAttribute(
        "aria-expanded",
        String(menuOuvert)
    );

    menuBurger.setAttribute(
        "aria-label",
        menuOuvert
            ? "Fermer le menu"
            : "Ouvrir le menu"
    );

});

navigationPrincipale
    .querySelectorAll("a")
    .forEach((lien) => {

        lien.addEventListener("click", () => {

            navigationPrincipale
                .classList.remove("ouvert");

            menuBurger.setAttribute(
                "aria-expanded",
                "false"
            );

            menuBurger.setAttribute(
                "aria-label",
                "Ouvrir le menu"
            );

        });

    });


// ==================================================
// INITIALISATION DE L'ANNUAIRE
// ==================================================

async function initialiserAnnuaire() {

    chargementReussi = false;

    paginationMissions.hidden = true;

    compteurProjets.textContent =
        "Chargement des missions...";

    await restaurerSession();

    await chargerProjets();

}

initialiserAnnuaire();


// Actualiser les données lors d'un retour sur la page

window.addEventListener("pageshow", (event) => {

    if (event.persisted) {

        initialiserAnnuaire();

    }

});
