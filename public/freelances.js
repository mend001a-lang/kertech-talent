// ==========================================
// KTT V1.2 - ANNUAIRE DES FREELANCES
// ==========================================

const freelancesGrid =
    document.querySelector("#freelancesGrid");

const rechercheFreelance =
    document.querySelector("#rechercheFreelance");

const filtreSpecialite =
    document.querySelector("#filtreSpecialite");

const filtreLocalisation =
    document.querySelector("#filtreLocalisation");

const compteurFreelances =
    document.querySelector("#compteurFreelances");

const aucunFreelance =
    document.querySelector("#aucunFreelance");

const reinitialiserFiltres =
    document.querySelector("#reinitialiserFiltres");

const paginationFreelances =
    document.querySelector("#paginationFreelances");

const pagePrecedente =
    document.querySelector("#pagePrecedente");

const pageSuivante =
    document.querySelector("#pageSuivante");

const numeroPage =
    document.querySelector("#numeroPage");


// ==========================================
// DONNÉES ET PAGINATION
// ==========================================

let tousLesFreelances = [];

let pageActuelle = 1;

let chargementReussi = false;
let roleVisiteur = null;

let versionChargementFreelances = 0;

const PROFILS_PAR_PAGE = 12;


// ==========================================
// NORMALISATION DE LA RECHERCHE
// ==========================================

function normaliserTexte(texte) {

    return String(texte ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();

}


// ==========================================
// REMPLIR LES FILTRES DYNAMIQUEMENT
// ==========================================

function remplirFiltre(select, propriete) {

    const valeurs = new Map();

    tousLesFreelances.forEach(function(freelance) {

        const valeur =
            String(freelance[propriete] ?? "").trim();

        const cle = normaliserTexte(valeur);

        if (cle && !valeurs.has(cle)) {

            valeurs.set(cle, valeur);

        }

    });

    const options = Array.from(valeurs.values())
        .sort(function(a, b) {

            return a.localeCompare(b, "fr");

        });

    // Conserver uniquement la première option
    select.length = 1;

    options.forEach(function(valeur) {

        const option =
            document.createElement("option");

        option.value = normaliserTexte(valeur);

        option.textContent = valeur;

        select.appendChild(option);

    });

}


// ==========================================
// FILTRER LES FREELANCES
// ==========================================

function obtenirFreelancesFiltres() {

    const recherche =
        normaliserTexte(rechercheFreelance.value);

    const specialite = filtreSpecialite.value;

    const localisation = filtreLocalisation.value;

    return tousLesFreelances.filter(function(freelance) {

        const texte = normaliserTexte(

            [
                freelance.nom,
                freelance.competences,
                freelance.specialite,
                freelance.localisation
            ].join(" ")

        );

        const motsRecherche =
            recherche.split(/\s+/).filter(Boolean);

        const correspondRecherche =
            motsRecherche.every(function(mot) {

                return texte.includes(mot);

            });

        const correspondSpecialite =
            specialite === "" ||
            normaliserTexte(freelance.specialite)
                === specialite;

        const correspondLocalisation =
            localisation === "" ||
            normaliserTexte(freelance.localisation)
                === localisation;

        return correspondRecherche &&
               correspondSpecialite &&
               correspondLocalisation;

    });

}


// ==========================================
// AFFICHAGE ET PAGINATION
// ==========================================

function afficherFreelances() {

    if (!chargementReussi) {

        return;

    }

    const resultats = obtenirFreelancesFiltres();

    const total = resultats.length;

    const nombrePages = Math.max(
        1,
        Math.ceil(total / PROFILS_PAR_PAGE)
    );

    pageActuelle = Math.max(
        1,
        Math.min(pageActuelle, nombrePages)
    );

    const debut =
        (pageActuelle - 1) * PROFILS_PAR_PAGE;

    const fin = debut + PROFILS_PAR_PAGE;

    const profilsVisibles =
        resultats.slice(debut, fin);

    freelancesGrid.replaceChildren();

    profilsVisibles.forEach(function(freelance) {

       const carte = creerCarteFreelance(
    freelance,
    roleVisiteur
);

        freelancesGrid.appendChild(carte);

    });

    // Compteur

    compteurFreelances.textContent =
        total === 1
            ? "1 freelance trouvé"
            : total + " freelances trouvés";

    // Message si aucun résultat

    aucunFreelance.hidden = total !== 0;

    // Pagination

    paginationFreelances.hidden = nombrePages <= 1;

    numeroPage.textContent =
        "Page " + pageActuelle + " sur " + nombrePages;

    pagePrecedente.disabled = pageActuelle <= 1;

    pageSuivante.disabled =
        pageActuelle >= nombrePages;

}


// ==========================================
// CHARGEMENT DEPUIS L'API
// ==========================================

async function chargerFreelances() {

    const versionAuDepart = ++versionChargementFreelances;

    chargementReussi = false;

    roleVisiteur = null;

    tousLesFreelances = [];

    freelancesGrid.replaceChildren();

    compteurFreelances.textContent =
        "Chargement des freelances...";

    try {

        // Vérifier la session du visiteur
        const reponseSession = await fetch("/session", {

            method: "GET",
            credentials: "include",
            cache: "no-store"

        });

        if (versionAuDepart !== versionChargementFreelances) {
            return;
        }

        if (reponseSession.ok) {

            const session = await reponseSession.json();

            if (versionAuDepart !== versionChargementFreelances) {
                return;
            }

            if (session.connecte === true) {

                roleVisiteur =
                    session.utilisateur?.role ?? null;

            }

        }

        // Récupérer les profils publics
        const reponse = await fetch("/freelances", {

            method: "GET",
            credentials: "include",
            cache: "no-store"

        });

        if (!reponse.ok) {

            throw new Error(
                "Impossible de charger les freelances."
            );

        }

        const donnees = await reponse.json();

        // Ignorer les anciennes réponses
        if (versionAuDepart !== versionChargementFreelances) {
            return;
        }

        if (!Array.isArray(donnees)) {

            throw new Error("Réponse API invalide.");

        }

        tousLesFreelances = donnees;

        remplirFiltre(filtreSpecialite, "specialite");

        remplirFiltre(filtreLocalisation, "localisation");

        pageActuelle = 1;

        chargementReussi = true;

        afficherFreelances();

    } catch (erreur) {

        if (versionAuDepart !== versionChargementFreelances) {
            return;
        }

        roleVisiteur = null;

        tousLesFreelances = [];

        freelancesGrid.replaceChildren();

        aucunFreelance.hidden = true;

        paginationFreelances.hidden = true;

        compteurFreelances.textContent =
            "Impossible de charger les freelances.";

        console.error(
            "Erreur annuaire freelances :",
            erreur
        );

    }

}

// ==========================================
// ÉVÉNEMENTS DES FILTRES
// ==========================================

function actualiserRecherche() {

    pageActuelle = 1;

    afficherFreelances();

}

rechercheFreelance.addEventListener(
    "input",
    actualiserRecherche
);

filtreSpecialite.addEventListener(
    "change",
    actualiserRecherche
);

filtreLocalisation.addEventListener(
    "change",
    actualiserRecherche
);


// ==========================================
// RÉINITIALISER LES FILTRES
// ==========================================

reinitialiserFiltres.addEventListener(
    "click",
    function() {

        rechercheFreelance.value = "";

        filtreSpecialite.value = "";

        filtreLocalisation.value = "";

        actualiserRecherche();

    }
);


// ==========================================
// BOUTONS DE PAGINATION
// ==========================================

pagePrecedente.addEventListener(
    "click",
    function() {

        if (pageActuelle > 1) {

            pageActuelle--;

            afficherFreelances();

            compteurFreelances.scrollIntoView({
                block: "start"
            });

        }

    }
);

pageSuivante.addEventListener(
    "click",
    function() {

        const nombrePages = Math.ceil(
            obtenirFreelancesFiltres().length /
            PROFILS_PAR_PAGE
        );

        if (pageActuelle < nombrePages) {

            pageActuelle++;

            afficherFreelances();

            compteurFreelances.scrollIntoView({
                block: "start"
            });

        }

    }
);


// ==========================================
// INITIALISATION
// ==========================================

chargerFreelances();

// Actualiser après un retour via le navigateur
window.addEventListener("pageshow", function(event) {

    if (event.persisted) {

        chargerFreelances();

    }

});
// ==========================================
// MENU BURGER - NAVIGATION MOBILE
// ==========================================

const menuBurger =
    document.querySelector("#menuBurger");

const navigationPrincipale =
    document.querySelector("#navigationPrincipale");

if (menuBurger && navigationPrincipale) {

    menuBurger.addEventListener("click", function() {

        const estOuvert =
            navigationPrincipale.classList.toggle("ouvert");

        menuBurger.setAttribute(
            "aria-expanded",
            String(estOuvert)
        );

        menuBurger.setAttribute(
            "aria-label",
            estOuvert
                ? "Fermer le menu"
                : "Ouvrir le menu"
        );

    });

    navigationPrincipale.querySelectorAll("a")
        .forEach(function(lien) {

            lien.addEventListener("click", function() {

                navigationPrincipale.classList.remove("ouvert");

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

}