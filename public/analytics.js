/* =========================
   CONSENTEMENT AUX COOKIES
========================== */

const CLE_CONSENTEMENT = "ktt_consentement_analytics";
const ID_ANALYTICS = "G-E3PM365EZM";

let analyticsCharge = false;

function obtenirProvenanceSecurisee() {

    if (!document.referrer) {
        return "";
    }

    try {

        const provenance = new URL(document.referrer);

        return provenance.origin;

    } catch (erreur) {

        return "";
    }
}
/* =========================
   SECURISATION DES URL
========================== */

function obtenirUrlSecurisee() {

    const url = new URL(window.location.href);

    return url.origin + url.pathname;
}
/* =========================
   CHARGEMENT GOOGLE ANALYTICS
========================== */

/* =========================
   CHARGEMENT GOOGLE ANALYTICS
========================== */

function chargerAnalytics() {

    if (analyticsCharge || lireConsentement() !== "accepte") {
        return;
    }

    // Exclure les tests locaux
    if (window.location.origin !==
        "https://kertech-talent-1.onrender.com") {
        return;
    }

    // Pages autorisées
    const pagesAutorisees = [
    "/",
    "/index.html",
    "/missions.html",
    "/freelances.html"
];

    if (!pagesAutorisees.includes(window.location.pathname)) {
        return;
    }

    analyticsCharge = true;

    window["ga-disable-" + ID_ANALYTICS] = false;

    window.dataLayer = window.dataLayer || [];

    window.gtag = function () {
        window.dataLayer.push(arguments);
    };

    // Informations sécurisées
    const urlSecurisee = obtenirUrlSecurisee();
    const provenance = obtenirProvenanceSecurisee();

   const titresPages = {
    "/": "Accueil - KërTech Talent",
    "/index.html": "Accueil - KërTech Talent",
    "/missions.html": "Missions - KërTech Talent",
    "/freelances.html": "Freelances - KërTech Talent"
};

   const configuration = {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_expires: 15552000,
    cookie_update: false,
    cookie_domain: "none",
    page_location: urlSecurisee,
    page_referrer: provenance,
    page_title: titresPages[window.location.pathname]
};

    // Campagne LinkedIn autorisée
    const parametres = new URLSearchParams(
        window.location.search
    );

    if (
        parametres.get("utm_source") === "linkedin" &&
        parametres.get("utm_medium") === "social" &&
        parametres.get("utm_campaign") === "prospection_rh"
    ) {

        configuration.campaign_source = "linkedin";
        configuration.campaign_medium = "social";
        configuration.campaign_name = "prospection_rh";
    }

    gtag("js", new Date());

    gtag("config", ID_ANALYTICS, configuration);

    // Mesure personnalisée de la page vue
    gtag("event", "page_view", {
        page_location: urlSecurisee,
        page_referrer: provenance,
        page_title: titresPages[window.location.pathname]
    });

    // Chargement du script Google
    const script = document.createElement("script");

    script.async = true;

    script.referrerPolicy = "no-referrer";

    script.src =
        "https://www.googletagmanager.com/gtag/js?id="
        + ID_ANALYTICS;

    document.head.appendChild(script);
}
/* =========================
   ARRET GOOGLE ANALYTICS
========================== */

function arreterAnalytics() {

    // Désactiver la collecte
    window["ga-disable-" + ID_ANALYTICS] = true;

    // Supprimer les cookies Google Analytics
    document.cookie.split(";").forEach(function (cookie) {

        const nom = cookie.split("=")[0].trim();

        if (nom === "_ga" || nom.startsWith("_ga_")) {

            document.cookie =
                nom + "=; Max-Age=0; path=/";

            document.cookie =
                nom + "=; Max-Age=0; path=/; domain="
                + window.location.hostname;
        }

    });

    // Recharger la page si Analytics était actif
    if (analyticsCharge && lireConsentement() !== "accepte") {
    window.location.reload();
}
}
function creerBandeauCookies() {

    const bandeau = document.createElement("section");

    bandeau.id = "bandeauCookies";
    bandeau.setAttribute("aria-labelledby", "titreCookies");

    bandeau.innerHTML = `
        <h2 id="titreCookies">
            Votre confidentialité compte
        </h2>

        <p>
            Avec votre accord, KërTech Talent utilise
            Google Analytics et des cookies statistiques
            pour mesurer son audience et améliorer
            la plateforme.
        </p>

        <p>
            Vous pouvez accepter ou refuser ces cookies
            et modifier votre choix à tout moment.
        </p>
<p>
    Consultez notre
    <a href="confidentialite.html">
        politique de confidentialité
    </a>
    pour en savoir plus.
</p>
        <div class="boutonsCookies">
            <button type="button" id="refuserCookies">
                Tout refuser
            </button>

            <button type="button" id="accepterCookies">
                Tout accepter
            </button>
        </div>
    `;

    document.body.appendChild(bandeau);
}

/* =========================
   GESTION DU CONSENTEMENT
========================== */

function enregistrerConsentement(choix) {

    const consentement = {
        choix: choix,
        date: Date.now()
    };

    try {

        localStorage.setItem(
            CLE_CONSENTEMENT,
            JSON.stringify(consentement)
        );

        document.querySelector("#bandeauCookies").hidden = true;

    } catch (erreur) {

        window["ga-disable-" + ID_ANALYTICS] = true;

        alert("Impossible de mémoriser votre choix. Les statistiques restent désactivées.");

        return false;
    }

    return true;
}
function lireConsentement() {

    try {

        const consentement = JSON.parse(
            localStorage.getItem(CLE_CONSENTEMENT)
        );

        if (!consentement) {
            return null;
        }

        const dureeValidite = 180 * 24 * 60 * 60 * 1000;

        if (
            !Number.isFinite(consentement.date) ||
            consentement.date > Date.now() ||
            Date.now() - consentement.date >= dureeValidite
        ) {
            localStorage.removeItem(CLE_CONSENTEMENT);
            return null;
        }

        if (
            consentement.choix !== "accepte" &&
            consentement.choix !== "refuse"
        ) {
            return null;
        }

        return consentement.choix;

    } catch (erreur) {

        return null;
    }
}
/* =========================
   SUIVI DES CLICS STRATEGIQUES
========================== */

function suivreClicsStrategiques() {

    const actions = [
        {
            selecteur: 'a[href="inscription.html"]',
            evenement: "clic_inscription"
        },
        {
            selecteur: "#publierProjet",
            evenement: "clic_publication"
        },
        {
            selecteur: 'a[href="missions.html"]',
            evenement: "clic_missions"
        },
        {
            selecteur: 'a[href="freelances.html"]',
            evenement: "clic_freelances"
        }
    ];

    document.addEventListener("click", function (event) {

        if (
            !analyticsCharge ||
            lireConsentement() !== "accepte" ||
            typeof window.gtag !== "function"
        ) {
            return;
        }

        for (const action of actions) {

            if (event.target.closest(action.selecteur)) {

                window.gtag("event", action.evenement, {
                    page_location: obtenirUrlSecurisee(),
                    page_referrer: obtenirProvenanceSecurisee(),
                    transport_type: "beacon"
                });

                break;
            }
        }
    });
}
document.addEventListener("DOMContentLoaded", function () {

    creerBandeauCookies();
    suivreClicsStrategiques();

    const bandeau = document.querySelector("#bandeauCookies");

    const consentement = lireConsentement();
if (consentement === "accepte") {

    bandeau.hidden = true;

    window["ga-disable-" + ID_ANALYTICS] = false;

    chargerAnalytics();

} else if (consentement === "refuse") {

    bandeau.hidden = true;

    arreterAnalytics();

} else {

    arreterAnalytics();
}

   document.querySelector("#accepterCookies")
    .addEventListener("click", function () {

        if (!enregistrerConsentement("accepte")) {
    arreterAnalytics();
    return;
}

        window["ga-disable-" + ID_ANALYTICS] = false;

        chargerAnalytics();
    });

   document.querySelector("#refuserCookies")
    .addEventListener("click", function () {

        enregistrerConsentement("refuse");

        arreterAnalytics();
    });
        const boutonGererCookies = document.querySelector("#gererCookies");

if (boutonGererCookies) {

    boutonGererCookies.addEventListener("click", function () {

        bandeau.hidden = false;

    });
}
window.addEventListener("storage", function (event) {

    if (
        event.key === CLE_CONSENTEMENT ||
        event.key === null
    ) {

        if (lireConsentement() !== "accepte") {
            arreterAnalytics();
        }
    }
});
});