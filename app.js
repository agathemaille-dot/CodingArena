/* ============================================================
   app.js — Logique de LilleAsso
   ------------------------------------------------------------
   Sommaire :
   1.  Stockage (localStorage), Supabase et état de l'application
   2.  Outils (dates, texte, filtres)
   3.  Navigation (onglets, tiroir)
   4.  Onboarding : création de compte, QCM, récapitulatif
   5.  Onglet Calendrier
   6.  Fiche événement (fenêtre modale) et favoris
   7.  Onglet Carte (Leaflet)
   8.  Onglet Profil
   9.  Espace Organisateur : abonnement, paiement, publication
   10. Vérification anti-abus (simulée)
   11. Modale, toast et démarrage
   Les données (événements, filtres, quartiers) sont dans data.js.
   ============================================================ */
"use strict";

/* ============================================================
   1. STOCKAGE, SUPABASE ET ÉTAT
   ============================================================ */

/* Clés utilisées dans le localStorage du navigateur */
const CLES = {
  profil:     "lilleasso.profil",
  filtres:    "lilleasso.filtres",
  favoris:    "lilleasso.favoris",
  abonnement: "lilleasso.abonnement",
  evenements: "lilleasso.evenementsAjoutes",
  prefs:      "lilleasso.preferences"
};

/* Réglages modifiables */
const CONFIG = {
  centreLille: [50.6292, 3.0573],   // centre de la carte
  zoomInitial: 13,
  themesConseilles: 2,              // au-delà : avertissement anti-abus
  themesMax: 3,                     // au-delà : publication bloquée
  delaiVerifMs: 700,                // durée de chaque étape de vérification simulée
  delaiPaiementMs: 1500             // durée du paiement simulé
};

/* ------------------------------------------------------------
   SUPABASE : base de données partagée des événements
   - La clé "publishable" est faite pour être publique : la sécurité
     repose sur les règles d'accès (RLS) définies dans supabase.sql.
   - Ne JAMAIS mettre ici la clé secrète (sb_secret_...).
   ------------------------------------------------------------ */
const SUPABASE_URL = "https://fijrkqncwuarvsqkxmmf.supabase.co";
const SUPABASE_KEY = "sb_publishable_OrCvfaPIl7sB117jmwp8Pg_EikRQtKw";
const TABLE_EVENEMENTS = "evenements";
const COLONNES_EVENEMENT = "id, titre, asso, description, date, lieu, quartier, zone, lat, lng, prix, themes, engagement, lien, owner_id, created_at";

/* Si la bibliothèque Supabase n'a pas pu se charger (CDN, hors ligne),
   le site continue de fonctionner, sans les événements partagés. */
const supabaseClient = (window.supabase && typeof window.supabase.createClient === "function")
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
  : null;

/* Messages d'erreur compréhensibles à partir des codes Supabase / PostgreSQL */
function messageErreurSupabase(error, action) {
  const code = error && error.code;
  const texte = String((error && error.message) || "").toLowerCase();
  if (code === "23505") return "Un événement portant ce titre existe déjà ce jour-là.";
  if (code === "23514") return "Événement refusé par la base : un champ ne respecte pas les règles (thématiques, lien, date, longueur).";
  if (code === "42501") return action === "publier"
    ? "Publication refusée : date passée ou trop d'événements publiés en 24 h."
    : "Action refusée : vous n'avez pas les droits.";
  if (texte.includes("anonymous")) return "La connexion anonyme est désactivée dans Supabase (Authentication).";
  if (texte.includes("fetch") || texte.includes("network")) return "Connexion à la base impossible. Vérifiez votre connexion internet.";
  return action === "publier" ? "Impossible de publier l'événement." : "Impossible de supprimer l'événement.";
}

/* Identifiant de l'utilisateur Supabase de ce navigateur (sans réseau : lu dans la session enregistrée) */
async function lireUtilisateurSupabase() {
  if (!supabaseClient) return null;
  try {
    const { data } = await supabaseClient.auth.getSession();
    return (data && data.session && data.session.user) ? data.session.user.id : null;
  } catch (e) {
    return null;
  }
}

/* Garantit une session (connexion anonyme) avant de publier.
   La session est conservée par Supabase dans ce navigateur : c'est elle
   qui permet ensuite à l'auteur de supprimer ses propres événements. */
async function assurerSessionSupabase() {
  const id = await lireUtilisateurSupabase();
  if (id) return { id };
  const { data, error } = await supabaseClient.auth.signInAnonymously();
  if (error) return { error };
  return { id: data.user.id };
}

/* Charge les événements à venir depuis Supabase.
   Renvoie { evenements: [...] } ou { erreur: "message" } */
async function fetchEvents() {
  if (!supabaseClient) return { erreur: "La base de données n'a pas pu être chargée." };
  try {
    const { data, error } = await supabaseClient
      .from(TABLE_EVENEMENTS)
      .select(COLONNES_EVENEMENT)
      .gte("date", cleJour(new Date()))
      .order("date", { ascending: true });
    if (error) {
      console.error("Erreur chargement événements :", error);
      return { erreur: "Impossible de charger les événements." };
    }
    return { evenements: (data || []).map(normaliserEvenement) };
  } catch (e) {
    console.error("Erreur chargement événements :", e);
    return { erreur: "Connexion à la base impossible." };
  }
}

/* Uniformise une ligne de la base (types et valeurs par défaut) */
function normaliserEvenement(ligne) {
  return Object.assign({}, ligne, {
    id: String(ligne.id),
    prix: Number(ligne.prix) || 0,
    lat: Number(ligne.lat),
    lng: Number(ligne.lng),
    themes: Array.isArray(ligne.themes) ? ligne.themes : []
  });
}

/* Publie un nouvel événement. Renvoie { evenement } ou { erreur } */
async function addEventToSupabase(eventObj) {
  if (!supabaseClient) return { erreur: "La base de données n'a pas pu être chargée." };
  try {
    const session = await assurerSessionSupabase();
    if (session.error) {
      console.error("Erreur connexion anonyme :", session.error);
      return { erreur: messageErreurSupabase(session.error, "publier") };
    }
    etat.utilisateurId = session.id;

    // owner_id et id sont remplis par la base (valeurs par défaut)
    const { data, error } = await supabaseClient
      .from(TABLE_EVENEMENTS)
      .insert([eventObj])
      .select(COLONNES_EVENEMENT)
      .single();
    if (error) {
      console.error("Erreur publication événement :", error);
      return { erreur: messageErreurSupabase(error, "publier") };
    }
    return { evenement: normaliserEvenement(data) };
  } catch (e) {
    console.error("Erreur publication événement :", e);
    return { erreur: "Connexion à la base impossible." };
  }
}

/* Supprime un événement. La RLS n'autorise que son auteur :
   si aucune ligne n'est supprimée, c'est qu'on n'en avait pas le droit. */
async function deleteEventFromSupabase(eventId) {
  if (!supabaseClient) return { erreur: "La base de données n'a pas pu être chargée." };
  try {
    const { data, error } = await supabaseClient
      .from(TABLE_EVENEMENTS)
      .delete()
      .eq("id", eventId)
      .select("id");
    if (error) {
      console.error("Erreur suppression événement :", error);
      return { erreur: messageErreurSupabase(error, "supprimer") };
    }
    if (!data || data.length === 0) return { erreur: "Suppression refusée : seul l'auteur de l'événement peut le supprimer." };
    return { ok: true };
  } catch (e) {
    console.error("Erreur suppression événement :", e);
    return { erreur: "Connexion à la base impossible." };
  }
}

/* ---------- Administration ----------
   Un administrateur est un compte Supabase (e-mail + mot de passe)
   déclaré dans la table `admins` (voir supabase.sql, étape 8).
   La vraie protection est la règle RLS de suppression : ce code ne
   fait qu'afficher les boutons. */

/* Utilisateur Supabase actuellement connecté dans ce navigateur */
async function lireSessionUtilisateur() {
  if (!supabaseClient) return null;
  try {
    const { data } = await supabaseClient.auth.getSession();
    return (data && data.session && data.session.user) ? data.session.user : null;
  } catch (e) {
    return null;
  }
}

/* Demande à la base si l'utilisateur connecté est administrateur */
async function verifierAdmin() {
  if (!supabaseClient || !etat.utilisateurId) return false;
  try {
    const { data, error } = await supabaseClient.rpc("est_admin");
    if (error) {
      console.error("Erreur vérification admin :", error);
      return false;
    }
    return data === true;
  } catch (e) {
    return false;
  }
}

/* Connexion administrateur. Renvoie { ok } ou { erreur } */
async function connexionAdmin(email, motDePasse) {
  if (!supabaseClient) return { erreur: "La base de données n'a pas pu être chargée." };
  try {
    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password: motDePasse });
    if (error) {
      console.error("Erreur connexion admin :", error);
      return { erreur: "E-mail ou mot de passe incorrect." };
    }
    etat.utilisateurId = data.user.id;
    etat.adminEmail = data.user.email || email;
    etat.estAdmin = await verifierAdmin();
    if (!etat.estAdmin) {
      await deconnexionAdmin();
      return { erreur: "Ce compte n'est pas déclaré comme administrateur." };
    }
    return { ok: true };
  } catch (e) {
    return { erreur: "Connexion à la base impossible." };
  }
}

/* Quitte le mode administrateur (ferme la session Supabase de ce navigateur) */
async function deconnexionAdmin() {
  if (supabaseClient) {
    try { await supabaseClient.auth.signOut(); } catch (e) { /* sans effet */ }
  }
  etat.utilisateurId = null;
  etat.estAdmin = false;
  etat.adminEmail = null;
}

/* Lit une valeur JSON dans le localStorage (ou renvoie la valeur par défaut) */
function lire(cle, defaut) {
  try {
    const brut = localStorage.getItem(cle);
    return brut === null ? defaut : JSON.parse(brut);
  } catch (e) {
    return defaut;
  }
}

/* Écrit une valeur JSON dans le localStorage */
function ecrire(cle, valeur) {
  try {
    localStorage.setItem(cle, JSON.stringify(valeur));
  } catch (e) {
    console.warn("Impossible d'enregistrer dans le localStorage :", e);
  }
}

/* Tous les filtres cochés (valeur de départ avant le QCM) */
function filtresParDefaut() {
  const f = {};
  Object.keys(FILTRES).forEach(cat => {
    f[cat] = FILTRES[cat].options.map(o => o.id);
  });
  return f;
}

/* État de l'application en mémoire */
const etat = {
  profil: lire(CLES.profil, null),
  filtres: lire(CLES.filtres, filtresParDefaut()),
  favoris: lire(CLES.favoris, []),
  abonnement: lire(CLES.abonnement, null),
  ajoutes: [],                // événements de la base Supabase (chargés au démarrage)
  utilisateurId: null,        // identifiant Supabase de ce navigateur (auteur)
  estAdmin: false,            // compte administrateur connecté ?
  adminEmail: null,
  chargement: true,           // chargement des événements en cours
  erreurChargement: null,     // message si la base n'a pas répondu
  prefs: Object.assign({ parDate: 3, tiroirReplie: false }, lire(CLES.prefs, {})),
  onglet: "calendrier",
  toutVoir: false,
  datesDepliees: new Set(),   // dates dont la liste "Montrer plus" est ouverte
  orgaEtape: null,            // "offre" | "paiement" | "tableau"
  formule: null               // formule d'abonnement choisie
};

/* Formules d'abonnement organisateur */
const FORMULES = {
  mensuel: { id: "mensuel", nom: "Mensuel", prix: 2,  periode: "mois", libelle: "2 € / mois" },
  annuel:  { id: "annuel",  nom: "Annuel",  prix: 24, periode: "an",   libelle: "24 € / an" }
};

/* ============================================================
   2. OUTILS
   ============================================================ */

/* Échappe le texte avant de l'insérer dans le HTML (protège contre l'injection) */
function esc(texte) {
  return String(texte ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));

/* "AAAA-MM-JJTHH:MM" -> Date (heure locale) */
function dateDe(texte) {
  const [j, h = "00:00"] = String(texte).split("T");
  const [a, m, d] = j.split("-").map(Number);
  const [hh, mm] = h.split(":").map(Number);
  return new Date(a, m - 1, d, hh || 0, mm || 0);
}

/* Date -> "AAAA-MM-JJ" (clé d'un jour) */
function cleJour(date) {
  const a = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${a}-${m}-${d}`;
}

/* Date -> "AAAA-MM-JJTHH:MM" (format des champs datetime-local) */
function versChampDate(date) {
  const h = String(date.getHours()).padStart(2, "0");
  const mn = String(date.getMinutes()).padStart(2, "0");
  return `${cleJour(date)}T${h}:${mn}`;
}

function debutAujourdhui() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/* Nombre de jours entre aujourd'hui et une date (0 = aujourd'hui) */
function joursDepuisAujourdhui(date) {
  const j = new Date(date);
  j.setHours(0, 0, 0, 0);
  return Math.round((j - debutAujourdhui()) / 86400000);
}

function formatHeure(date) {
  return `${String(date.getHours()).padStart(2, "0")}h${String(date.getMinutes()).padStart(2, "0")}`;
}

function formatDateLongue(date) {
  const jour = date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return `${jour.charAt(0).toUpperCase()}${jour.slice(1)} à ${formatHeure(date)}`;
}

function formatDateCourte(date) {
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

function formatPrix(prix) {
  const p = Number(prix) || 0;
  return p <= 0 ? "Gratuit" : `${p.toLocaleString("fr-FR")} €`;
}

function budgetDe(evt) {
  return Number(evt.prix) > 0 ? "payant" : "gratuit";
}

/* Retrouve la définition d'une option de filtre */
function optionFiltre(cat, id) {
  return FILTRES[cat].options.find(o => o.id === id);
}

/* Domaine d'un lien (ex. "www.restosducoeur.org") */
function domaineDe(lien) {
  try { return new URL(lien).hostname; } catch (e) { return ""; }
}

function lienValide(lien) {
  try {
    const u = new URL(lien);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch (e) {
    return false;
  }
}

/* Tous les événements (départ + Supabase), y compris passés */
function catalogue() {
  return [...EVENEMENTS_INITIAUX, ...etat.ajoutes];
}

function evenementParId(id) {
  return catalogue().find(e => String(e.id) === String(id));
}

/* Événements à venir (à partir d'aujourd'hui), triés par date */
function evenementsAVenir() {
  const debut = debutAujourdhui();
  return catalogue()
    .filter(e => dateDe(e.date) >= debut)
    .sort((a, b) => dateDe(a.date) - dateDe(b.date));
}

/* L'événement correspond-il aux filtres de l'utilisateur ? */
function correspondAuxFiltres(evt) {
  const f = etat.filtres;
  const ok = (cat, valeurs) => {
    const sel = f[cat];
    if (!Array.isArray(sel) || sel.length === 0) return true; // aucune restriction
    return valeurs.some(v => sel.includes(v));
  };
  return ok("themes", evt.themes || [])
    && ok("engagement", [evt.engagement])
    && ok("budget", [budgetDe(evt)])
    && ok("zone", [evt.zone]);
}

/* Événements affichés dans le calendrier et sur la carte */
function evenementsVisibles() {
  const liste = evenementsAVenir();
  return etat.toutVoir ? liste : liste.filter(correspondAuxFiltres);
}

function estFavori(id) {
  return etat.favoris.some(f => String(f) === String(id));
}

/* Petites pastilles (thématiques + prix) d'un événement */
function badgesHTML(evt) {
  const themes = (evt.themes || []).map(t => {
    const o = optionFiltre("themes", t);
    return o ? `<span class="chip"><i class="fa-solid ${o.icone}"></i>${esc(o.label)}</span>` : "";
  }).join("");
  const prix = `<span class="chip ${budgetDe(evt) === "gratuit" ? "chip-vert" : "chip-ambre"}">${esc(formatPrix(evt.prix))}</span>`;
  return themes + prix;
}

/* ============================================================
   3. NAVIGATION
   ============================================================ */

function afficherOnglet(nom) {
  etat.onglet = nom;
  $$(".vue").forEach(v => v.classList.toggle("active", v.id === `vue-${nom}`));
  // L'espace organisateur dépend de l'onglet Profil dans la navigation
  const ongletNav = nom === "organisateur" ? "profil" : nom;
  $$(".nav-btn").forEach(b => b.classList.toggle("actif", b.dataset.onglet === ongletNav));
  window.scrollTo(0, 0);

  if (nom === "calendrier") renderCalendrier();
  if (nom === "profil") renderProfil();
  if (nom === "organisateur") renderOrga();
  if (nom === "carte") {
    initCarte();
    // Leaflet doit recalculer sa taille quand son conteneur devient visible
    setTimeout(() => {
      if (carte) { carte.invalidateSize(); renderCarte(); }
    }, 60);
  }
}

function appliquerTiroir() {
  $("#app").classList.toggle("tiroir-replie", !!etat.prefs.tiroirReplie);
  // La carte change de largeur avec le tiroir
  setTimeout(() => { if (carte) carte.invalidateSize(); }, 300);
}

/* ============================================================
   4. ONBOARDING : COMPTE, QCM, RÉCAPITULATIF
   ============================================================ */

const ob = {
  mode: "creation",   // "creation" (premier passage) ou "relance" (depuis le profil)
  etapes: [],
  index: 0,
  compte: { prenom: "", email: "" },
  reponses: {}
};

function demarrerOnboarding(mode) {
  ob.mode = mode;
  ob.etapes = mode === "creation" ? ["compte", ...ORDRE_QCM, "recap"] : [...ORDRE_QCM, "recap"];
  ob.index = 0;
  ob.compte = { prenom: etat.profil?.prenom || "", email: etat.profil?.email || "" };
  // On part des filtres actuels (relance) ou de rien (création)
  ob.reponses = {};
  Object.keys(FILTRES).forEach(cat => {
    ob.reponses[cat] = mode === "relance" ? [...(etat.filtres[cat] || [])] : [];
  });
  $("#app").hidden = true;
  $("#onboarding").hidden = false;
  renderOnboarding();
}

function renderOnboarding() {
  const etape = ob.etapes[ob.index];
  $("#onboarding-progression").innerHTML = ob.etapes
    .map((_, i) => `<span class="${i <= ob.index ? "fait" : ""}"></span>`).join("");

  const zone = $("#onboarding-contenu");

  if (etape === "compte") {
    zone.innerHTML = `
      <h2>Bienvenue sur ${esc(APP_NAME)} !</h2>
      <p class="intro">Trouvez un événement ponctuel ou un engagement régulier qui a du sens, près de chez vous à Lille et dans la métropole. Créez votre compte en 30 secondes.</p>
      <form id="form-compte" novalidate>
        <div class="champ">
          <label for="ob-prenom">Prénom</label>
          <input id="ob-prenom" type="text" maxlength="40" autocomplete="given-name" value="${esc(ob.compte.prenom)}" required />
        </div>
        <div class="champ">
          <label for="ob-email">E-mail <small>(facultatif)</small></label>
          <input id="ob-email" type="email" maxlength="80" autocomplete="email" value="${esc(ob.compte.email)}" />
          <small>Compte de démonstration : les données restent dans ce navigateur.</small>
        </div>
        <div class="actions-onboarding">
          <span></span>
          <div class="droite">
            <button class="btn btn-principal" type="submit">Commencer le questionnaire <i class="fa-solid fa-arrow-right"></i></button>
          </div>
        </div>
      </form>`;
    $("#ob-prenom").focus();
    return;
  }

  if (etape === "recap") {
    zone.innerHTML = `
      <span class="etape-num">Dernière étape</span>
      <h2>Vérifiez vos filtres</h2>
      <p class="intro">Voici les filtres déduits de vos réponses. Cochez ou décochez avant d'accéder au site (vous pourrez les modifier à tout moment dans votre profil).</p>
      <div class="recap">${groupesFiltresHTML(ob.reponses, "ob")}</div>
      <p id="ob-erreur" class="msg-erreur" style="color: var(--rouge)" hidden>Gardez au moins une option cochée dans chaque catégorie.</p>
      <div class="actions-onboarding">
        <button class="btn btn-lien" type="button" data-ob="precedent"><i class="fa-solid fa-arrow-left"></i> Précédent</button>
        <div class="droite">
          <button class="btn btn-principal" type="button" data-ob="valider"><i class="fa-solid fa-check"></i> Valider et accéder au site</button>
        </div>
      </div>`;
    return;
  }

  // Étape question : etape = clé de catégorie (themes, engagement, budget, zone)
  const cat = FILTRES[etape];
  const numQuestion = ORDRE_QCM.indexOf(etape) + 1;
  const choix = ob.reponses[etape];
  zone.innerHTML = `
    <span class="etape-num">Question ${numQuestion} / ${ORDRE_QCM.length}</span>
    <h2>${esc(cat.question)}</h2>
    <p class="intro">Plusieurs réponses possibles.</p>
    <div class="options-qcm">
      ${cat.options.map(o => `
        <button type="button" class="option-qcm ${choix.includes(o.id) ? "choisie" : ""}" data-ob-option="${esc(o.id)}" aria-pressed="${choix.includes(o.id)}">
          <span class="icone-option"><i class="fa-solid ${o.icone}"></i></span>
          <span>${esc(o.label)}</span>
        </button>`).join("")}
    </div>
    <div class="actions-onboarding">
      ${ob.index > 0
        ? `<button class="btn btn-lien" type="button" data-ob="precedent"><i class="fa-solid fa-arrow-left"></i> Précédent</button>`
        : (ob.mode === "relance" ? `<button class="btn btn-lien" type="button" data-ob="annuler">Annuler</button>` : "<span></span>")}
      <div class="droite">
        <button class="btn btn-secondaire" type="button" data-ob="tout">Tout me va</button>
        <button class="btn btn-principal" type="button" data-ob="suivant" ${choix.length === 0 ? "disabled" : ""}>Suivant <i class="fa-solid fa-arrow-right"></i></button>
      </div>
    </div>`;
}

/* Cases à cocher groupées par catégorie (utilisé au récapitulatif et dans le profil) */
function groupesFiltresHTML(selection, prefixe) {
  return Object.keys(FILTRES).map(cat => `
    <div class="groupe-filtres">
      <h3>${esc(FILTRES[cat].titre)}</h3>
      <div class="liste-cases">
        ${FILTRES[cat].options.map(o => `
          <label class="case">
            <input type="checkbox" data-${prefixe}-cat="${esc(cat)}" value="${esc(o.id)}" ${(selection[cat] || []).includes(o.id) ? "checked" : ""} />
            <span class="coche"><i class="fa-solid fa-check"></i></span>
            <i class="fa-solid ${o.icone}"></i> ${esc(o.label)}
          </label>`).join("")}
      </div>
    </div>`).join("");
}

function brancherOnboarding() {
  const zone = $("#onboarding-contenu");

  // Formulaire de création de compte
  zone.addEventListener("submit", e => {
    if (e.target.id !== "form-compte") return;
    e.preventDefault();
    const prenom = $("#ob-prenom").value.trim();
    const email = $("#ob-email").value.trim();
    const champ = $("#ob-prenom").closest(".champ");
    if (!prenom) {
      champ.classList.add("erreur");
      if (!champ.querySelector(".msg-erreur")) {
        champ.insertAdjacentHTML("beforeend", `<span class="msg-erreur">Indiquez votre prénom.</span>`);
      }
      return;
    }
    ob.compte = { prenom, email };
    ob.index++;
    renderOnboarding();
  });

  zone.addEventListener("click", e => {
    // Choix d'une réponse du QCM
    const opt = e.target.closest("[data-ob-option]");
    if (opt) {
      const cat = ob.etapes[ob.index];
      const id = opt.dataset.obOption;
      const liste = ob.reponses[cat];
      const i = liste.indexOf(id);
      if (i >= 0) liste.splice(i, 1); else liste.push(id);
      renderOnboarding();
      return;
    }

    const btn = e.target.closest("[data-ob]");
    if (!btn) return;
    const action = btn.dataset.ob;
    const etape = ob.etapes[ob.index];

    if (action === "tout") {
      ob.reponses[etape] = FILTRES[etape].options.map(o => o.id);
      ob.index++;
      renderOnboarding();
    } else if (action === "suivant") {
      if (ob.reponses[etape].length === 0) return;
      ob.index++;
      renderOnboarding();
    } else if (action === "precedent") {
      if (etape === "recap") lireCasesRecap(); // garde les modifications faites au récap
      ob.index = Math.max(0, ob.index - 1);
      renderOnboarding();
    } else if (action === "annuler") {
      terminerOnboarding(false);
    } else if (action === "valider") {
      lireCasesRecap();
      const vide = Object.keys(FILTRES).some(cat => ob.reponses[cat].length === 0);
      if (vide) {
        $("#ob-erreur").hidden = false;
        return;
      }
      terminerOnboarding(true);
    }
  });
}

/* Relit les cases cochées du récapitulatif */
function lireCasesRecap() {
  Object.keys(FILTRES).forEach(cat => {
    ob.reponses[cat] = $$(`#onboarding-contenu input[data-ob-cat="${cat}"]:checked`).map(i => i.value);
  });
}

function terminerOnboarding(enregistrer) {
  if (enregistrer) {
    if (ob.mode === "creation") {
      etat.profil = { prenom: ob.compte.prenom, email: ob.compte.email, creeLe: new Date().toISOString() };
      ecrire(CLES.profil, etat.profil);
    }
    etat.filtres = JSON.parse(JSON.stringify(ob.reponses));
    ecrire(CLES.filtres, etat.filtres);
  }
  $("#onboarding").hidden = true;
  $("#app").hidden = false;
  if (enregistrer) {
    afficherOnglet("calendrier");
    toast(ob.mode === "creation" ? `Bienvenue ${etat.profil.prenom} ! Voici vos événements.` : "Filtres mis à jour.");
  } else {
    afficherOnglet("profil");
  }
}

/* ============================================================
   5. ONGLET CALENDRIER
   ============================================================ */

/* Une ligne d'événement (calendrier et favoris) */
function evtItemHTML(evt, avecDate = false) {
  const d = dateDe(evt.date);
  const heure = avecDate
    ? `<span class="evt-heure">${esc(formatDateCourte(d))}<br /><small>${esc(formatHeure(d))}</small></span>`
    : `<span class="evt-heure">${esc(formatHeure(d))}</span>`;
  return `
    <button type="button" class="evt-item" data-ouvrir="${esc(evt.id)}">
      ${heure}
      <span class="evt-infos">
        <span class="evt-titre">${esc(evt.titre)}</span>
        <span class="evt-meta"><i class="fa-solid fa-location-dot"></i> ${esc(evt.quartier)} · ${esc(evt.asso)}</span>
        <span class="evt-badges">${badgesHTML(evt)}</span>
      </span>
      ${estFavori(evt.id) ? `<i class="fa-solid fa-heart evt-fav" title="Dans vos favoris"></i>` : ""}
    </button>`;
}

/* Pastilles des filtres actifs au-dessus du calendrier */
function renderChipsFiltres() {
  const zone = $("#calendrier-filtres");
  if (etat.toutVoir) {
    zone.innerHTML = `<span class="chip chip-ambre"><i class="fa-solid fa-eye"></i> Tous les événements (filtres ignorés)</span>`;
    return;
  }
  const chips = [];
  Object.keys(FILTRES).forEach(cat => {
    const sel = etat.filtres[cat] || [];
    // Une catégorie entièrement cochée ne restreint rien : on ne l'affiche pas
    if (sel.length === 0 || sel.length === FILTRES[cat].options.length) return;
    sel.forEach(id => {
      const o = optionFiltre(cat, id);
      if (o) chips.push(`<span class="chip chip-gris"><i class="fa-solid ${o.icone}"></i> ${esc(o.label)}</span>`);
    });
  });
  zone.innerHTML = chips.length
    ? chips.join("") + ` <button class="btn btn-lien" type="button" data-aller="profil">Modifier</button>`
    : `<span class="chip chip-gris">Aucun filtre restrictif</span> <button class="btn btn-lien" type="button" data-aller="profil">Modifier</button>`;
}

function renderCalendrier() {
  renderChipsFiltres();
  $("#toggle-tout-voir").checked = etat.toutVoir;

  const liste = evenementsVisibles();
  const zone = $("#liste-calendrier");

  // Chargement depuis la base en cours
  if (etat.chargement && liste.length === 0) {
    zone.innerHTML = `<div class="bloc vide"><span class="chargement fonce"></span><p>Chargement des événements…</p></div>`;
    return;
  }

  // La base n'a pas répondu
  if (etat.erreurChargement && liste.length === 0) {
    zone.innerHTML = `
      <div class="bloc vide">
        <i class="fa-solid fa-plug-circle-xmark"></i>
        <p>${esc(etat.erreurChargement)}</p>
        <button class="btn btn-secondaire" type="button" data-action="recharger">Réessayer</button>
      </div>`;
    return;
  }

  // Aucun événement publié du tout
  if (evenementsAVenir().length === 0) {
    zone.innerHTML = `
      <div class="bloc vide">
        <i class="fa-regular fa-calendar-plus"></i>
        <p>Aucun événement à venir pour l'instant.<br />Vous êtes une association ? Publiez le premier depuis votre profil.</p>
        <button class="btn btn-secondaire" type="button" data-action="espace-orga">Espace Association</button>
      </div>`;
    return;
  }

  if (liste.length === 0) {
    zone.innerHTML = `
      <div class="bloc vide">
        <i class="fa-regular fa-calendar-xmark"></i>
        <p>Aucun événement à venir ne correspond à vos filtres.</p>
        <button class="btn btn-secondaire" type="button" data-action="tout-voir">Voir tous les événements</button>
      </div>`;
    return;
  }

  // Regroupement par jour
  const parJour = new Map();
  liste.forEach(evt => {
    const cle = cleJour(dateDe(evt.date));
    if (!parJour.has(cle)) parJour.set(cle, []);
    parJour.get(cle).push(evt);
  });

  const limite = Number(etat.prefs.parDate) || 3;
  let html = "";
  parJour.forEach((evts, cle) => {
    const d = dateDe(`${cle}T00:00`);
    const ecart = joursDepuisAujourdhui(d);
    const relatif = ecart === 0 ? "Aujourd'hui" : ecart === 1 ? "Demain" : "";
    const visibles = evts.slice(0, limite);
    const caches = evts.slice(limite);
    const ouvert = etat.datesDepliees.has(cle);

    html += `
      <article class="carte-date">
        <div class="carte-date-jour">
          <span class="nom-jour">${esc(d.toLocaleDateString("fr-FR", { weekday: "short" }))}</span>
          <span class="num-jour">${d.getDate()}</span>
          <span class="mois">${esc(d.toLocaleDateString("fr-FR", { month: "short", year: "numeric" }))}</span>
          ${relatif ? `<span class="relatif">${relatif}</span>` : ""}
        </div>
        <div class="carte-date-evts">
          ${visibles.map(e => evtItemHTML(e)).join("")}
          ${caches.length ? `
            <div class="evts-caches ${ouvert ? "ouvert" : ""}">${caches.map(e => evtItemHTML(e)).join("")}</div>
            <button type="button" class="btn-montrer-plus ${ouvert ? "ouvert" : ""}" data-montrer-plus="${cle}" aria-expanded="${ouvert}">
              ${ouvert ? "Montrer moins" : `Montrer plus (${caches.length})`}<i class="fa-solid fa-chevron-down"></i>
            </button>` : ""}
        </div>
      </article>`;
  });
  zone.innerHTML = html;
}

/* Fait clignoter un événement (après publication) */
function surlignerEvenement(id) {
  const el = document.querySelector(`#liste-calendrier [data-ouvrir="${CSS.escape(String(id))}"]`);
  if (!el) return;
  const cache = el.closest(".evts-caches");
  if (cache && !cache.classList.contains("ouvert")) {
    const btn = cache.parentElement.querySelector("[data-montrer-plus]");
    if (btn) btn.click();
  }
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  el.classList.add("flash");
  setTimeout(() => el.classList.remove("flash"), 2600);
}

/* ============================================================
   6. FICHE ÉVÉNEMENT ET FAVORIS
   ============================================================ */

function ficheHTML(evt) {
  const d = dateDe(evt.date);
  const eng = optionFiltre("engagement", evt.engagement);
  const fav = estFavori(evt.id);
  return `
    <div class="fiche-bandeau">
      <div class="chips">${badgesHTML(evt)}</div>
      <h2 id="modal-titre">${esc(evt.titre)}</h2>
      <p class="fiche-asso"><i class="fa-solid fa-people-group"></i> ${esc(evt.asso)}</p>
    </div>
    <div class="fiche-corps">
      <ul class="fiche-infos">
        <li><i class="fa-regular fa-calendar"></i><span>${esc(formatDateLongue(d))}</span></li>
        <li><i class="fa-solid fa-location-dot"></i><span>${esc(evt.lieu)}<br /><small>${esc(evt.quartier)}</small></span></li>
        <li><i class="fa-solid fa-ticket"></i><span>${esc(formatPrix(evt.prix))}</span></li>
        ${eng ? `<li><i class="fa-solid ${eng.icone}"></i><span>Engagement ${esc(eng.label.toLowerCase())}</span></li>` : ""}
      </ul>
      <p class="fiche-description">${esc(evt.description)}</p>
      <div class="fiche-actions">
        <button type="button" class="btn btn-secondaire btn-favori ${fav ? "actif" : ""}" data-favori="${esc(evt.id)}">
          <i class="fa-${fav ? "solid" : "regular"} fa-heart"></i> ${fav ? "Dans vos favoris" : "Ajouter aux favoris"}
        </button>
        ${lienValide(evt.lien) ? `
        <a class="btn btn-principal" href="${esc(evt.lien)}" target="_blank" rel="noopener noreferrer">
          S'inscrire / Voir sur le site officiel <i class="fa-solid fa-arrow-up-right-from-square"></i>
        </a>` : `<span class="btn btn-principal" aria-disabled="true" style="opacity:.5">Lien officiel indisponible</span>`}
      </div>
      <p class="fiche-note">L'inscription et l'éventuel paiement se font sur le site de l'organisateur.</p>
      ${peutSupprimer(evt) ? `
      <p style="text-align:center; margin:12px 0 0">
        <button type="button" class="btn btn-danger" data-supprimer-evt="${esc(evt.id)}">
          <i class="fa-solid fa-trash"></i> Supprimer${etat.estAdmin && evt.owner_id !== etat.utilisateurId ? " (administrateur)" : ""}
        </button>
      </p>` : ""}
    </div>`;
}

/* L'utilisateur peut-il supprimer cet événement ? (auteur ou admin, événements de la base uniquement) */
function peutSupprimer(evt) {
  if (!evt || !evt.owner_id) return false;
  return etat.estAdmin || (!!etat.utilisateurId && evt.owner_id === etat.utilisateurId);
}

function ouvrirFiche(id) {
  const evt = evenementParId(id);
  if (!evt) return;
  ouvrirModal(ficheHTML(evt));
}

function basculerFavori(id) {
  if (estFavori(id)) {
    etat.favoris = etat.favoris.filter(f => String(f) !== String(id));
    toast("Retiré des favoris");
  } else {
    etat.favoris.push(String(id));
    toast("Ajouté aux favoris ❤");
  }
  ecrire(CLES.favoris, etat.favoris);

  // Mise à jour de la fiche ouverte et des vues
  const evt = evenementParId(id);
  if (evt && !$("#modal").hidden && $(`#modal [data-favori="${CSS.escape(String(id))}"]`)) {
    $("#modal-contenu").innerHTML = ficheHTML(evt);
  }
  rafraichirVues();
}

/* Re-dessine les vues qui dépendent des données */
function rafraichirVues() {
  if (etat.onglet === "calendrier") renderCalendrier();
  if (etat.onglet === "profil") renderProfil();
  if (etat.onglet === "organisateur") renderListeMesEvenements();
  renderCarte();
}

/* ============================================================
   7. ONGLET CARTE (LEAFLET)
   ============================================================ */

let carte = null;
let coucheMarqueurs = null;

function initCarte() {
  if (carte) return;
  const conteneur = $("#carte");
  if (typeof L === "undefined") {
    conteneur.innerHTML = `<div class="carte-erreur"><p><i class="fa-solid fa-wifi"></i><br />La carte n'a pas pu se charger.<br />Vérifiez votre connexion internet puis rechargez la page.</p></div>`;
    return;
  }
  carte = L.map(conteneur, { zoomControl: true }).setView(CONFIG.centreLille, CONFIG.zoomInitial);

  // Fond de carte CARTO "Voyager" (données OpenStreetMap), sans clé d'API
  L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: "abcd",
    maxZoom: 19
  }).addTo(carte);

  coucheMarqueurs = L.layerGroup().addTo(carte);
}

function iconeMarqueur(evt) {
  const theme = optionFiltre("themes", (evt.themes || [])[0]) || FILTRES.themes.options[0];
  return L.divIcon({
    className: "icone-vide",
    html: `<div class="marqueur ${estFavori(evt.id) ? "favori" : ""}" style="background:${theme.couleur}"><i class="fa-solid ${theme.icone}"></i></div>`,
    iconSize: [38, 38],
    iconAnchor: [19, 38]
  });
}

function renderCarte() {
  if (!carte || !coucheMarqueurs) return;
  coucheMarqueurs.clearLayers();
  const liste = evenementsVisibles().filter(e => Number.isFinite(Number(e.lat)) && Number.isFinite(Number(e.lng)));
  liste.forEach(evt => {
    const m = L.marker([Number(evt.lat), Number(evt.lng)], { icon: iconeMarqueur(evt), title: evt.titre });
    m.bindTooltip(`<strong>${esc(evt.titre)}</strong><br />${esc(formatDateCourte(dateDe(evt.date)))} · ${esc(formatHeure(dateDe(evt.date)))}`, { direction: "top", offset: [0, -36] });
    m.on("click", () => ouvrirFiche(evt.id));
    coucheMarqueurs.addLayer(m);
  });
  const n = liste.length;
  $("#carte-compteur").textContent = n === 0
    ? "Aucun événement ne correspond à vos filtres."
    : `${n} événement${n > 1 ? "s" : ""} sur la carte${etat.toutVoir ? " (tous)" : " selon vos filtres"}. Touchez un marqueur pour voir la fiche.`;
}

function voirTousLesMarqueurs() {
  if (!carte) return;
  const points = [];
  coucheMarqueurs.eachLayer(m => points.push(m.getLatLng()));
  if (points.length === 0) {
    carte.setView(CONFIG.centreLille, CONFIG.zoomInitial);
  } else if (points.length === 1) {
    carte.setView(points[0], 15);
  } else {
    carte.fitBounds(L.latLngBounds(points), { padding: [50, 50] });
  }
}

/* ============================================================
   8. ONGLET PROFIL
   ============================================================ */

function renderProfil() {
  // Mes filtres
  $("#profil-filtres").innerHTML = groupesFiltresHTML(etat.filtres, "profil");

  // Mes favoris
  const favoris = etat.favoris.map(evenementParId).filter(Boolean)
    .sort((a, b) => dateDe(a.date) - dateDe(b.date));
  $("#profil-favoris").innerHTML = favoris.length === 0
    ? `<div class="vide"><i class="fa-regular fa-heart"></i><p>Aucun favori pour l'instant.<br />Touchez le cœur sur la fiche d'un événement.</p></div>`
    : favoris.map(evt => `
        <div class="fav-item">
          ${evtItemHTML(evt, true)}
          <button type="button" class="btn-icone" data-retirer-favori="${esc(evt.id)}" title="Retirer des favoris" aria-label="Retirer des favoris">
            <i class="fa-solid fa-heart-crack"></i>
          </button>
        </div>`).join("");

  // Paramètres
  const p = etat.profil || {};
  const membreDepuis = p.creeLe ? new Date(p.creeLe).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "—";
  const abo = etat.abonnement;
  $("#profil-parametres").innerHTML = `
    <div class="ligne-param"><span>Prénom</span><span class="valeur">${esc(p.prenom || "—")}</span></div>
    <div class="ligne-param"><span>E-mail</span><span class="valeur">${esc(p.email || "non renseigné")}</span></div>
    <div class="ligne-param"><span>Membre depuis</span><span class="valeur">${esc(membreDepuis)}</span></div>
    <div class="ligne-param"><span>Espace organisateur</span><span class="valeur">${abo ? `Abonné (${esc(FORMULES[abo.formule]?.libelle || "")})` : "Non abonné"}</span></div>
    <div class="ligne-param">
      <span>Administration</span>
      <span class="valeur">${etat.estAdmin
        ? `<i class="fa-solid fa-user-shield"></i> ${esc(etat.adminEmail || "administrateur")} · <button type="button" class="btn btn-lien" data-action="quitter-admin">Quitter le mode admin</button>`
        : `<button type="button" class="btn btn-lien" data-action="connexion-admin"><i class="fa-solid fa-user-shield"></i> Connexion administrateur</button>`}</span>
    </div>
    <div class="ligne-param">
      <label for="pref-par-date">Événements affichés par date avant « Montrer plus »</label>
      <select id="pref-par-date">
        ${[2, 3, 4].map(n => `<option value="${n}" ${Number(etat.prefs.parDate) === n ? "selected" : ""}>${n}</option>`).join("")}
      </select>
    </div>
    <div class="param-actions">
      <button type="button" class="btn btn-danger" data-action="deconnexion"><i class="fa-solid fa-right-from-bracket"></i> Se déconnecter</button>
    </div>
    <small style="color: var(--texte-doux)">La déconnexion réinitialise la démo : profil, filtres, favoris et abonnement sont effacés de ce navigateur.</small>`;
}

/* Changement d'un filtre dans le profil */
function changerFiltreProfil(input) {
  const cat = input.dataset.profilCat;
  const coches = $$(`#profil-filtres input[data-profil-cat="${cat}"]:checked`).map(i => i.value);
  if (coches.length === 0) {
    input.checked = true;
    toast("Gardez au moins une option dans chaque catégorie.");
    return;
  }
  etat.filtres[cat] = coches;
  ecrire(CLES.filtres, etat.filtres);
  renderCarte();
  toast("Filtres enregistrés");
}

function ouvrirConnexionAdmin() {
  ouvrirModal(`
    <div class="modal-simple">
      <h2 id="modal-titre"><i class="fa-solid fa-user-shield" style="color: var(--terracotta)"></i> Connexion administrateur</h2>
      <p>Réservé à l'équipe du site : permet de supprimer n'importe quel événement.</p>
      <form id="form-admin" novalidate>
        <div class="champ">
          <label for="admin-email">E-mail</label>
          <input id="admin-email" type="email" autocomplete="username" required />
        </div>
        <div class="champ">
          <label for="admin-mdp">Mot de passe</label>
          <input id="admin-mdp" type="password" autocomplete="current-password" required />
        </div>
        <p id="admin-erreur" class="msg-erreur" style="color: var(--rouge)" hidden></p>
        <div class="fiche-actions">
          <button type="button" class="btn btn-secondaire" data-fermer-modal>Annuler</button>
          <button type="submit" class="btn btn-principal" id="btn-admin-connexion">Se connecter</button>
        </div>
      </form>
    </div>`);
  $("#admin-email").focus();
}

async function traiterConnexionAdmin() {
  const email = $("#admin-email").value.trim();
  const mdp = $("#admin-mdp").value;
  const erreur = $("#admin-erreur");
  if (!email || !mdp) {
    erreur.textContent = "Saisissez l'e-mail et le mot de passe.";
    erreur.hidden = false;
    return;
  }
  const btn = $("#btn-admin-connexion");
  btn.disabled = true;
  btn.innerHTML = `<span class="chargement"></span> Connexion…`;
  const resultat = await connexionAdmin(email, mdp);
  if (resultat.erreur) {
    // La modale a pu être fermée pendant l'attente
    if (!$("#admin-erreur")) return;
    erreur.textContent = resultat.erreur;
    erreur.hidden = false;
    btn.disabled = false;
    btn.textContent = "Se connecter";
    return;
  }
  fermerModal();
  rafraichirVues();
  toast("Mode administrateur activé : ouvrez une fiche pour la supprimer.");
}

function confirmerDeconnexion() {
  ouvrirModal(`
    <div class="modal-simple">
      <h2 id="modal-titre">Se déconnecter ?</h2>
      <p>Toutes les données de la démo enregistrées dans ce navigateur seront effacées (profil, filtres, favoris, abonnement).</p>
      <div class="fiche-actions">
        <button type="button" class="btn btn-secondaire" data-fermer-modal>Annuler</button>
        <button type="button" class="btn btn-danger" data-action="deconnexion-confirmee">Se déconnecter</button>
      </div>
    </div>`);
}

function deconnecter() {
  Object.values(CLES).forEach(cle => localStorage.removeItem(cle));
  window.location.reload();
}

/* ============================================================
   9. ESPACE ORGANISATEUR
   ============================================================ */

function ouvrirEspaceOrga() {
  if (etat.abonnement) etat.orgaEtape = "tableau";
  else if (etat.orgaEtape !== "paiement") etat.orgaEtape = "offre";
  afficherOnglet("organisateur");
}

function etapesOrgaHTML() {
  const ordre = ["offre", "paiement", "tableau"];
  const noms = { offre: "1. Abonnement", paiement: "2. Paiement", tableau: "3. Publication" };
  const actuel = ordre.indexOf(etat.orgaEtape);
  return `<div class="orga-etapes">${ordre.map((e, i) =>
    `<span class="${i === actuel ? "active" : i < actuel ? "faite" : ""}">${i < actuel ? '<i class="fa-solid fa-check"></i> ' : ""}${noms[e]}</span>`
  ).join("")}</div>`;
}

function renderOrga() {
  const zone = $("#orga-contenu");
  if (etat.abonnement) etat.orgaEtape = "tableau";
  if (!etat.orgaEtape) etat.orgaEtape = "offre";

  if (etat.orgaEtape === "offre") {
    zone.innerHTML = `
      ${etapesOrgaHTML()}
      <div class="bloc">
        <h2>Publiez vos événements sur ${esc(APP_NAME)}</h2>
        <p class="sous-titre">Un abonnement symbolique, sans but lucratif, qui sert uniquement à couvrir les frais d'hébergement et de modération du site.</p>
        <div class="offres">
          ${offreHTML(FORMULES.mensuel, false)}
          ${offreHTML(FORMULES.annuel, true)}
        </div>
      </div>`;
    return;
  }

  if (etat.orgaEtape === "paiement") {
    const f = FORMULES[etat.formule] || FORMULES.mensuel;
    zone.innerHTML = `
      ${etapesOrgaHTML()}
      <div class="bloc paiement">
        <div class="bandeau bandeau-ambre">
          <i class="fa-solid fa-triangle-exclamation"></i>
          <span><strong>Paiement fictif (démonstration).</strong> Aucun débit n'est effectué et les numéros saisis ne sont jamais enregistrés ni envoyés. N'utilisez pas votre vraie carte.</span>
        </div>
        <div class="recap-commande"><span>Abonnement ${esc(f.nom.toLowerCase())}</span><span>${esc(f.libelle)}</span></div>
        <div class="carte-bancaire-visuel" aria-hidden="true">
          <div><i class="fa-solid fa-credit-card"></i> Carte de démonstration</div>
          <div class="numero" id="visuel-numero">•••• •••• •••• ••••</div>
          <div class="bas"><span id="visuel-titulaire">TITULAIRE</span><span id="visuel-exp">MM/AA</span></div>
        </div>
        <form id="form-paiement" autocomplete="off" novalidate>
          <div class="champ">
            <label for="p-titulaire">Nom du titulaire</label>
            <input id="p-titulaire" type="text" maxlength="40" autocomplete="off" placeholder="Association Exemple" required />
          </div>
          <div class="champ">
            <label for="p-numero">Numéro de carte</label>
            <input id="p-numero" type="text" inputmode="numeric" maxlength="19" autocomplete="off" placeholder="4242 4242 4242 4242" required />
          </div>
          <div class="ligne-champs">
            <div class="champ">
              <label for="p-exp">Date d'expiration</label>
              <input id="p-exp" type="text" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="MM/AA" required />
            </div>
            <div class="champ">
              <label for="p-cvc">CVC</label>
              <input id="p-cvc" type="text" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="123" required />
            </div>
          </div>
          <p id="p-erreur" class="msg-erreur" style="color: var(--rouge)" hidden>Remplissez tous les champs (des chiffres fictifs suffisent).</p>
          <button id="btn-payer" class="btn btn-principal btn-plein" type="submit"><i class="fa-solid fa-lock"></i> Payer ${esc(f.libelle)} (fictif)</button>
        </form>
        <p style="text-align:center; margin-bottom:0">
          <button class="btn btn-lien" type="button" data-orga="changer-formule"><i class="fa-solid fa-arrow-left"></i> Changer de formule</button>
        </p>
      </div>`;
    return;
  }

  // Tableau de bord : abonnement actif + formulaire de publication
  const abo = etat.abonnement;
  const f = FORMULES[abo.formule] || FORMULES.mensuel;
  const depuis = new Date(abo.depuis).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  zone.innerHTML = `
    ${etapesOrgaHTML()}
    <div class="abonnement-actif">
      <span class="chip chip-vert"><i class="fa-solid fa-circle-check"></i> Abonnement ${esc(f.nom.toLowerCase())} actif (${esc(f.libelle)}) depuis le ${esc(depuis)}</span>
      <button class="btn btn-lien" type="button" data-orga="resilier">Résilier l'abonnement (démo)</button>
    </div>
    <div class="grille-orga">
      <article class="bloc">
        <div class="bloc-entete"><h2><i class="fa-solid fa-calendar-plus"></i> Publier un événement</h2></div>
        ${formulaireEvenementHTML()}
      </article>
      <article class="bloc">
        <div class="bloc-entete"><h2><i class="fa-solid fa-list-check"></i> Mes événements publiés</h2></div>
        <div id="mes-evenements"></div>
      </article>
    </div>`;
  renderListeMesEvenements();
  mettreAJourCompteurThemes();
}

function offreHTML(f, miseEnAvant) {
  return `
    <div class="offre ${miseEnAvant ? "mise-en-avant" : ""}">
      ${miseEnAvant ? `<span class="etiquette">Tranquillité</span>` : ""}
      <h3>${esc(f.nom)}</h3>
      <div class="prix">${f.prix} €<small> / ${esc(f.periode)}</small></div>
      <ul>
        <li><i class="fa-solid fa-check"></i>Événements illimités</li>
        <li><i class="fa-solid fa-check"></i>Visibles sur la carte et le calendrier</li>
        <li><i class="fa-solid fa-check"></i>${f.id === "annuel" ? "Un seul paiement pour l'année" : "Sans engagement, résiliable"}</li>
      </ul>
      <button class="btn ${miseEnAvant ? "btn-ambre" : "btn-principal"}" type="button" data-choisir-formule="${f.id}">Choisir ${esc(f.nom.toLowerCase())}</button>
    </div>`;
}

/* Formulaire complet d'ajout d'événement */
function formulaireEvenementHTML() {
  const min = versChampDate(new Date());
  const q0 = QUARTIERS[0];
  return `
    <form id="form-evenement" novalidate>
      <div class="champ">
        <label for="f-titre">Titre de l'événement</label>
        <input id="f-titre" type="text" maxlength="80" placeholder="Ex. : Collecte de jouets de Noël" required />
      </div>
      <div class="champ">
        <label for="f-asso">Nom de l'association</label>
        <input id="f-asso" type="text" maxlength="60" placeholder="Ex. : Les Amis de Wazemmes" required />
      </div>
      <div class="ligne-champs">
        <div class="champ">
          <label for="f-date">Date et heure</label>
          <input id="f-date" type="datetime-local" min="${min}" required />
        </div>
        <div class="champ">
          <label for="f-prix">Prix (€)</label>
          <input id="f-prix" type="number" min="0" step="0.5" value="0" required />
          <small>0 = gratuit</small>
        </div>
      </div>
      <div class="champ">
        <label for="f-quartier">Quartier / commune</label>
        <select id="f-quartier" required>
          ${QUARTIERS.map(q => `<option value="${esc(q.id)}">${esc(q.nom)}${q.zone === "mel" ? " (MEL)" : ""}</option>`).join("")}
        </select>
      </div>
      <div class="champ">
        <label for="f-adresse">Adresse ou lieu précis</label>
        <input id="f-adresse" type="text" maxlength="120" placeholder="Ex. : 12 rue Gambetta" required />
      </div>
      <div class="ligne-champs">
        <div class="champ">
          <label for="f-lat">Latitude</label>
          <input id="f-lat" type="number" step="0.0001" value="${q0.lat}" required />
        </div>
        <div class="champ">
          <label for="f-lng">Longitude</label>
          <input id="f-lng" type="number" step="0.0001" value="${q0.lng}" required />
        </div>
      </div>
      <small style="display:block; margin:-8px 0 14px; color: var(--texte-doux)">Coordonnées remplies automatiquement avec le centre du quartier choisi ; vous pouvez les préciser.</small>
      <div class="champ">
        <label for="f-description">Description</label>
        <textarea id="f-description" maxlength="1200" placeholder="Programme, public visé, ce qu'il faut apporter, comment aider…" required></textarea>
      </div>
      <div class="champ">
        <label for="f-lien">Lien vers le site officiel (inscription)</label>
        <input id="f-lien" type="url" maxlength="200" placeholder="https://www.mon-asso.fr/evenement" required />
      </div>
      <div class="champ">
        <span class="label">Thématiques (filtres)</span>
        <div class="liste-cases" id="f-themes">
          ${FILTRES.themes.options.map(o => `
            <label class="case">
              <input type="checkbox" name="f-theme" value="${esc(o.id)}" />
              <span class="coche"><i class="fa-solid fa-check"></i></span>
              <i class="fa-solid ${o.icone}"></i> ${esc(o.label)}
            </label>`).join("")}
        </div>
        <span id="f-compteur" class="compteur-filtres"></span>
      </div>
      <div class="champ">
        <span class="label">Type d'engagement</span>
        <div class="liste-cases">
          ${FILTRES.engagement.options.map((o, i) => `
            <label class="case">
              <input type="radio" name="f-engagement" value="${esc(o.id)}" ${i === 0 ? "checked" : ""} />
              <span class="coche"><i class="fa-solid fa-check"></i></span>
              <i class="fa-solid ${o.icone}"></i> ${esc(o.label)}
            </label>`).join("")}
        </div>
      </div>
      <button class="btn btn-principal btn-plein" type="submit"><i class="fa-solid fa-shield-halved"></i> Vérifier et publier</button>
    </form>`;
}

/* Compteur de thématiques cochées (anti-abus en direct) */
function mettreAJourCompteurThemes() {
  const el = $("#f-compteur");
  if (!el) return;
  const n = $$('#f-themes input[name="f-theme"]:checked').length;
  el.classList.remove("ok", "attention", "bloque");
  if (n === 0) {
    el.textContent = "Cochez au moins une thématique.";
  } else if (n <= CONFIG.themesConseilles) {
    el.textContent = `${n} thématique${n > 1 ? "s" : ""} : ciblage précis.`;
    el.classList.add("ok");
  } else if (n <= CONFIG.themesMax) {
    el.textContent = `${n} thématiques : acceptable, mais ne cochez que celles vraiment concernées.`;
    el.classList.add("attention");
  } else {
    el.textContent = `${n} thématiques : trop de filtres, la publication sera bloquée (maximum ${CONFIG.themesMax}).`;
    el.classList.add("bloque");
  }
}

function renderListeMesEvenements() {
  const zone = $("#mes-evenements");
  if (!zone) return;
  // Seuls les événements publiés depuis ce navigateur (même auteur Supabase)
  const mes = etat.utilisateurId
    ? etat.ajoutes.filter(e => e.owner_id === etat.utilisateurId).sort((a, b) => dateDe(a.date) - dateDe(b.date))
    : [];
  zone.innerHTML = mes.length === 0
    ? `<div class="vide"><i class="fa-regular fa-calendar-plus"></i><p>Vous n'avez encore publié aucun événement depuis ce navigateur.</p></div>`
    : mes.map(evt => `
        <div class="fav-item">
          ${evtItemHTML(evt, true)}
          <button type="button" class="btn-icone" data-supprimer-evt="${esc(evt.id)}" title="Supprimer cet événement" aria-label="Supprimer cet événement">
            <i class="fa-solid fa-trash"></i>
          </button>
        </div>`).join("");
}

/* Paiement simulé : valide toujours, n'enregistre jamais les numéros */
function traiterPaiement(form) {
  const champs = ["#p-titulaire", "#p-numero", "#p-exp", "#p-cvc"].map(s => $(s));
  const vide = champs.some(c => c.value.trim() === "");
  $("#p-erreur").hidden = !vide;
  if (vide) return;

  const btn = $("#btn-payer");
  btn.disabled = true;
  btn.innerHTML = `<span class="chargement"></span> Paiement en cours…`;

  setTimeout(() => {
    // On vide le formulaire : aucune donnée de carte n'est conservée
    form.reset();
    const f = FORMULES[etat.formule] || FORMULES.mensuel;
    etat.abonnement = { formule: f.id, depuis: new Date().toISOString() };
    ecrire(CLES.abonnement, etat.abonnement);
    etat.orgaEtape = "tableau";
    renderOrga();
    window.scrollTo(0, 0);
    toast("Paiement accepté (simulation). Bienvenue dans l'espace association !");
  }, CONFIG.delaiPaiementMs);
}

/* Mise en forme du numéro de carte et aperçu du visuel */
function formaterChampPaiement(input) {
  if (input.id === "p-numero") {
    const chiffres = input.value.replace(/\D/g, "").slice(0, 16);
    input.value = chiffres.replace(/(.{4})/g, "$1 ").trim();
    const affiche = (chiffres + "•".repeat(16 - chiffres.length)).replace(/(.{4})/g, "$1 ").trim();
    $("#visuel-numero").textContent = affiche;
  } else if (input.id === "p-exp") {
    const chiffres = input.value.replace(/\D/g, "").slice(0, 4);
    input.value = chiffres.length > 2 ? `${chiffres.slice(0, 2)}/${chiffres.slice(2)}` : chiffres;
    $("#visuel-exp").textContent = input.value || "MM/AA";
  } else if (input.id === "p-cvc") {
    input.value = input.value.replace(/\D/g, "").slice(0, 4);
  } else if (input.id === "p-titulaire") {
    $("#visuel-titulaire").textContent = input.value.toUpperCase() || "TITULAIRE";
  }
}

/* Lecture et contrôle du formulaire d'événement */
function lireFormulaireEvenement() {
  const form = $("#form-evenement");
  form.querySelectorAll(".champ.erreur").forEach(c => c.classList.remove("erreur"));
  form.querySelectorAll(".msg-erreur").forEach(m => m.remove());

  const erreurs = [];
  const signaler = (selecteur, message) => {
    const champ = $(selecteur).closest(".champ");
    champ.classList.add("erreur");
    champ.insertAdjacentHTML("beforeend", `<span class="msg-erreur">${esc(message)}</span>`);
    erreurs.push(selecteur);
  };

  const val = id => $(id).value.trim();
  const titre = val("#f-titre");
  const asso = val("#f-asso");
  const date = val("#f-date");
  const prix = Number($("#f-prix").value);
  const quartier = QUARTIERS.find(q => q.id === $("#f-quartier").value);
  const adresse = val("#f-adresse");
  const lat = Number($("#f-lat").value);
  const lng = Number($("#f-lng").value);
  const description = val("#f-description");
  const lien = val("#f-lien");
  const themes = $$('#f-themes input[name="f-theme"]:checked').map(i => i.value);
  const engagement = (document.querySelector('input[name="f-engagement"]:checked') || {}).value || "ponctuel";

  if (titre.length < 4) signaler("#f-titre", "Indiquez un titre (4 caractères minimum).");
  if (asso.length < 2) signaler("#f-asso", "Indiquez le nom de l'association.");
  if (!date) signaler("#f-date", "Choisissez la date et l'heure.");
  else if (dateDe(date) < new Date()) signaler("#f-date", "La date doit être dans le futur.");
  if (!Number.isFinite(prix) || prix < 0) signaler("#f-prix", "Prix invalide.");
  if (!adresse) signaler("#f-adresse", "Indiquez l'adresse ou le lieu.");
  if (!Number.isFinite(lat) || lat < 50.4 || lat > 50.9) signaler("#f-lat", "Latitude hors de la métropole lilloise.");
  if (!Number.isFinite(lng) || lng < 2.7 || lng > 3.4) signaler("#f-lng", "Longitude hors de la métropole lilloise.");
  if (description.length < 20) signaler("#f-description", "Décrivez l'événement (20 caractères minimum).");
  if (!lienValide(lien)) signaler("#f-lien", "Lien invalide : il doit commencer par https:// ou http://");
  if (themes.length === 0) signaler("#f-themes", "Cochez au moins une thématique.");

  if (erreurs.length) {
    const premier = $(erreurs[0]);
    premier.scrollIntoView({ behavior: "smooth", block: "center" });
    toast("Certains champs sont à corriger.");
    return null;
  }

  return {
    titre, asso, date, prix,
    lieu: adresse,
    quartier: quartier ? quartier.nom : "",
    zone: quartier ? quartier.zone : "lille",
    lat, lng, description, lien, themes, engagement
  };
}

/* ============================================================
   10. VÉRIFICATION ANTI-ABUS (SIMULÉE)
   ------------------------------------------------------------
   Aucune requête n'est envoyée : les contrôles sont faits dans
   le navigateur et présentés comme une vérification "intelligente".
   ============================================================ */

let jetonVerification = 0; // évite qu'une ancienne vérification continue après fermeture

function controlesAntiAbus(d) {
  const controles = [];
  const n = d.themes.length;

  // 1. Abus de filtres
  if (n > CONFIG.themesMax) {
    controles.push({ statut: "bloque", titre: "Filtres : publication bloquée", detail: `${n} thématiques cochées. Maximum ${CONFIG.themesMax} pour éviter qu'un événement apparaisse dans toutes les recherches.` });
  } else if (n > CONFIG.themesConseilles) {
    controles.push({ statut: "attention", titre: "Filtres : avertissement", detail: `${n} thématiques cochées. Accepté, mais vérifiez qu'elles correspondent vraiment à l'événement.` });
  } else {
    controles.push({ statut: "ok", titre: "Filtres cohérents", detail: `${n} thématique${n > 1 ? "s" : ""} : ciblage précis.` });
  }

  // 2. Cohérence date / site de l'association (simulée)
  const domaine = domaineDe(d.lien);
  const ecart = joursDepuisAujourdhui(dateDe(d.date));
  if (ecart > 365) {
    controles.push({ statut: "attention", titre: "Date lointaine", detail: `L'événement a lieu dans plus d'un an : vérifiez la date sur ${esc(domaine)}.` });
  } else {
    controles.push({ statut: "ok", titre: `Date cohérente avec le site de l'association <span class="verifie"><i class="fa-solid fa-check"></i> Vérifié</span>`, detail: `${esc(formatDateLongue(dateDe(d.date)))} · ${esc(domaine)}` });
  }

  // 3. Doublon (même titre le même jour)
  const jour = cleJour(dateDe(d.date));
  const doublon = catalogue().some(e => e.titre.trim().toLowerCase() === d.titre.toLowerCase() && cleJour(dateDe(e.date)) === jour);
  controles.push(doublon
    ? { statut: "bloque", titre: "Doublon détecté", detail: "Un événement portant le même titre existe déjà ce jour-là." }
    : { statut: "ok", titre: "Pas de doublon", detail: "Aucun événement identique ce jour-là." });

  return controles;
}

function lancerVerification(d) {
  const jeton = ++jetonVerification;
  const controles = controlesAntiAbus(d);
  const icones = {
    ok: '<i class="fa-solid fa-circle-check ok"></i>',
    attention: '<i class="fa-solid fa-triangle-exclamation attention"></i>',
    bloque: '<i class="fa-solid fa-circle-xmark bloque"></i>'
  };

  ouvrirModal(`
    <div class="modal-simple">
      <h2 id="modal-titre"><i class="fa-solid fa-shield-halved" style="color: var(--terracotta)"></i> Vérification avant publication</h2>
      <div class="bandeau bandeau-ambre" style="margin-top:14px">
        <i class="fa-solid fa-flask"></i>
        <span><strong>Vérification en partie simulée.</strong> Les filtres, le doublon et la date sont aussi contrôlés par la base de données. La cohérence avec le site de l'association est simulée : aucune requête n'est envoyée à ce site.</span>
      </div>
      <ul class="verif-liste" id="verif-liste">
        ${controles.map((c, i) => `
          <li data-verif="${i}">
            <span class="statut"><span class="chargement fonce"></span></span>
            <span><strong>Analyse en cours…</strong></span>
          </li>`).join("")}
      </ul>
      <div id="verif-resultat"></div>
    </div>`);

  controles.forEach((c, i) => {
    setTimeout(() => {
      if (jeton !== jetonVerification || $("#modal").hidden) return;
      const li = document.querySelector(`[data-verif="${i}"]`);
      if (!li) return;
      li.innerHTML = `<span class="statut">${icones[c.statut]}</span><span><strong>${c.titre}</strong><small>${c.detail}</small></span>`;

      if (i === controles.length - 1) afficherResultatVerification(controles, d);
    }, CONFIG.delaiVerifMs * (i + 1));
  });
}

function afficherResultatVerification(controles, d) {
  const bloque = controles.some(c => c.statut === "bloque");
  const zone = $("#verif-resultat");
  if (!zone) return;
  if (bloque) {
    zone.innerHTML = `
      <div class="bandeau bandeau-rouge"><i class="fa-solid fa-ban"></i><span>Publication refusée : corrigez les points en rouge puis relancez la vérification.</span></div>
      <div class="fiche-actions"><button type="button" class="btn btn-principal" data-fermer-modal>Corriger l'événement</button></div>`;
  } else {
    zone.innerHTML = `
      <div class="bandeau bandeau-vert"><i class="fa-solid fa-circle-check"></i><span>Événement vérifié : il peut être publié.</span></div>
      <div class="fiche-actions">
        <button type="button" class="btn btn-secondaire" data-fermer-modal>Modifier</button>
        <button type="button" class="btn btn-principal" id="btn-publier-final"><i class="fa-solid fa-paper-plane"></i> Publier l'événement</button>
      </div>`;
    $("#btn-publier-final").addEventListener("click", () => publierEvenement(d));
  }
}

async function publierEvenement(d) {
  const btn = $("#btn-publier-final");
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<span class="chargement"></span> Publication…`;
  }

  const resultat = await addEventToSupabase(d);
  if (resultat.erreur) {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `<i class="fa-solid fa-paper-plane"></i> Publier l'événement`;
    }
    const zone = $("#verif-resultat");
    if (zone && !zone.querySelector(".erreur-publication")) {
      zone.insertAdjacentHTML("afterbegin", `<div class="bandeau bandeau-rouge erreur-publication"><i class="fa-solid fa-circle-xmark"></i><span></span></div>`);
    }
    const msg = zone && zone.querySelector(".erreur-publication span");
    if (msg) msg.textContent = resultat.erreur;
    toast(resultat.erreur);
    return;
  }

  const evt = resultat.evenement;
  etat.ajoutes.push(evt);
  fermerModal();

  // Si l'événement ne correspond pas aux filtres de l'utilisateur, on affiche tout
  // pour qu'il le voie immédiatement dans le calendrier et sur la carte.
  let message = "Événement publié ! Il apparaît dans le calendrier et sur la carte.";
  if (!etat.toutVoir && !correspondAuxFiltres(evt)) {
    etat.toutVoir = true;
    message = "Événement publié ! « Tout voir » est activé car il ne correspond pas à vos filtres.";
  }
  afficherOnglet("calendrier");
  renderCarte();
  toast(message);
  setTimeout(() => surlignerEvenement(evt.id), 150);
}

function confirmerSuppression(id) {
  const evt = evenementParId(id);
  if (!evt) return;
  ouvrirModal(`
    <div class="modal-simple">
      <h2 id="modal-titre">Supprimer cet événement ?</h2>
      <p>« ${esc(evt.titre)} » sera retiré du calendrier et de la carte.</p>
      <div class="fiche-actions">
        <button type="button" class="btn btn-secondaire" data-fermer-modal>Annuler</button>
        <button type="button" class="btn btn-danger" data-supprimer-confirme="${esc(id)}">Supprimer</button>
      </div>
    </div>`);
}

async function supprimerEvenement(id) {
  const btn = document.querySelector("[data-supprimer-confirme]");
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<span class="chargement fonce"></span> Suppression…`;
  }
  const resultat = await deleteEventFromSupabase(id);
  if (resultat.erreur) {
    fermerModal();
    toast(resultat.erreur);
    return;
  }
  etat.ajoutes = etat.ajoutes.filter(e => String(e.id) !== String(id));
  etat.favoris = etat.favoris.filter(f => String(f) !== String(id));
  ecrire(CLES.favoris, etat.favoris);
  fermerModal();
  rafraichirVues();
  toast("Événement supprimé");
}

/* ============================================================
   11. MODALE, TOAST ET DÉMARRAGE
   ============================================================ */

let elementAvantModal = null;

function ouvrirModal(html) {
  elementAvantModal = document.activeElement;
  $("#modal-contenu").innerHTML = html;
  $("#modal").hidden = false;
  document.body.style.overflow = "hidden";
  $(".modal-fermer").focus();
}

function fermerModal() {
  if ($("#modal").hidden) return;
  $("#modal").hidden = true;
  $("#modal-contenu").innerHTML = "";
  document.body.style.overflow = "";
  jetonVerification++; // stoppe une vérification en cours
  if (elementAvantModal && document.contains(elementAvantModal)) elementAvantModal.focus();
}

let minuteurToast = null;
function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("visible");
  clearTimeout(minuteurToast);
  minuteurToast = setTimeout(() => el.classList.remove("visible"), 3200);
}

/* Tous les écouteurs d'événements de l'application */
function brancherEvenements() {
  // Navigation (menu latéral + barre du bas)
  $$(".nav-btn").forEach(b => b.addEventListener("click", () => afficherOnglet(b.dataset.onglet)));

  // Tiroir du menu latéral
  $("#btn-tiroir").addEventListener("click", () => {
    etat.prefs.tiroirReplie = !etat.prefs.tiroirReplie;
    ecrire(CLES.prefs, etat.prefs);
    appliquerTiroir();
  });

  // Interrupteur "Tout voir"
  $("#toggle-tout-voir").addEventListener("change", e => {
    etat.toutVoir = e.target.checked;
    renderCalendrier();
    renderCarte();
  });

  // Carte : voir tous les marqueurs
  $("#btn-voir-metropole").addEventListener("click", voirTousLesMarqueurs);

  // Profil
  $("#btn-relancer-qcm").addEventListener("click", () => demarrerOnboarding("relance"));
  $("#btn-espace-orga").addEventListener("click", ouvrirEspaceOrga);
  $("#btn-retour-profil").addEventListener("click", () => afficherOnglet("profil"));

  // Clics délégués (éléments générés dynamiquement)
  document.addEventListener("click", e => {
    const t = e.target;
    let el;

    if ((el = t.closest("[data-fermer-modal]"))) { fermerModal(); return; }
    if ((el = t.closest("[data-favori]"))) { basculerFavori(el.dataset.favori); return; }
    if ((el = t.closest("[data-retirer-favori]"))) { basculerFavori(el.dataset.retirerFavori); return; }
    if ((el = t.closest("[data-supprimer-evt]"))) { confirmerSuppression(el.dataset.supprimerEvt); return; }
    if ((el = t.closest("[data-supprimer-confirme]"))) { supprimerEvenement(el.dataset.supprimerConfirme); return; }
    if ((el = t.closest("[data-ouvrir]"))) { ouvrirFiche(el.dataset.ouvrir); return; }
    if ((el = t.closest("[data-aller]"))) { afficherOnglet(el.dataset.aller); return; }

    if ((el = t.closest("[data-montrer-plus]"))) {
      const cle = el.dataset.montrerPlus;
      const cache = el.previousElementSibling;
      const ouvert = !cache.classList.contains("ouvert");
      cache.classList.toggle("ouvert", ouvert);
      el.classList.toggle("ouvert", ouvert);
      el.setAttribute("aria-expanded", String(ouvert));
      if (ouvert) etat.datesDepliees.add(cle); else etat.datesDepliees.delete(cle);
      const n = cache.querySelectorAll(".evt-item").length;
      el.innerHTML = `${ouvert ? "Montrer moins" : `Montrer plus (${n})`}<i class="fa-solid fa-chevron-down"></i>`;
      return;
    }

    if ((el = t.closest("[data-choisir-formule]"))) {
      etat.formule = el.dataset.choisirFormule;
      etat.orgaEtape = "paiement";
      renderOrga();
      window.scrollTo(0, 0);
      return;
    }

    if ((el = t.closest("[data-orga]"))) {
      if (el.dataset.orga === "changer-formule") {
        etat.orgaEtape = "offre";
        renderOrga();
      } else if (el.dataset.orga === "resilier") {
        etat.abonnement = null;
        ecrire(CLES.abonnement, null);
        localStorage.removeItem(CLES.abonnement);
        etat.orgaEtape = "offre";
        renderOrga();
        toast("Abonnement résilié (démo).");
      }
      return;
    }

    if ((el = t.closest("[data-action]"))) {
      const a = el.dataset.action;
      if (a === "connexion-admin") {
        ouvrirConnexionAdmin();
      } else if (a === "quitter-admin") {
        deconnexionAdmin().then(() => {
          rafraichirVues();
          toast("Mode administrateur désactivé.");
        });
      } else if (a === "recharger") {
        chargerEvenements();
        renderCalendrier();
      } else if (a === "espace-orga") {
        ouvrirEspaceOrga();
      } else if (a === "tout-voir") {
        etat.toutVoir = true;
        renderCalendrier();
        renderCarte();
      } else if (a === "deconnexion") {
        confirmerDeconnexion();
      } else if (a === "deconnexion-confirmee") {
        deconnecter();
      }
    }
  });

  // Changements dans les formulaires (filtres du profil, préférences, organisateur)
  document.addEventListener("change", e => {
    const t = e.target;
    if (t.matches("input[data-profil-cat]")) changerFiltreProfil(t);
    if (t.id === "pref-par-date") {
      etat.prefs.parDate = Number(t.value);
      ecrire(CLES.prefs, etat.prefs);
      toast("Préférence enregistrée");
    }
    if (t.id === "f-quartier") {
      const q = QUARTIERS.find(x => x.id === t.value);
      if (q) {
        // Léger décalage pour que deux événements du même quartier ne se superposent pas
        const decalage = () => (Math.random() - 0.5) * 0.004;
        $("#f-lat").value = (q.lat + decalage()).toFixed(4);
        $("#f-lng").value = (q.lng + decalage()).toFixed(4);
      }
    }
    if (t.name === "f-theme") mettreAJourCompteurThemes();
  });

  // Saisie dans le formulaire de paiement
  document.addEventListener("input", e => {
    if (e.target.closest("#form-paiement")) formaterChampPaiement(e.target);
  });

  // Envoi des formulaires
  document.addEventListener("submit", e => {
    if (e.target.id === "form-paiement") {
      e.preventDefault();
      traiterPaiement(e.target);
    } else if (e.target.id === "form-admin") {
      e.preventDefault();
      traiterConnexionAdmin();
    } else if (e.target.id === "form-evenement") {
      e.preventDefault();
      const donnees = lireFormulaireEvenement();
      if (donnees) lancerVerification(donnees);
    }
  });

  // Touche Échap : ferme la modale
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") fermerModal();
  });

  // Onboarding
  brancherOnboarding();
}

/* Démarrage */
async function demarrer() {
  // Nom de l'application partout
  document.title = `${APP_NAME} · Associations et bénévolat à Lille`;
  $$("[data-app-name]").forEach(el => { el.textContent = APP_NAME; });

  brancherEvenements();
  appliquerTiroir();

  // L'interface s'affiche tout de suite ; les événements arrivent ensuite
  if (!etat.profil) {
    demarrerOnboarding("creation");
  } else {
    $("#app").hidden = false;
    afficherOnglet("calendrier");
  }

  await chargerEvenements();
}

/* Charge (ou recharge) les événements partagés depuis Supabase */
async function chargerEvenements() {
  etat.chargement = true;
  etat.erreurChargement = null;
  const utilisateur = await lireSessionUtilisateur();
  etat.utilisateurId = utilisateur ? utilisateur.id : null;
  // Un compte anonyme n'est jamais admin : on ne questionne la base que pour un compte e-mail
  etat.estAdmin = (utilisateur && !utilisateur.is_anonymous) ? await verifierAdmin() : false;
  etat.adminEmail = etat.estAdmin ? utilisateur.email : null;
  const resultat = await fetchEvents();
  etat.chargement = false;
  if (resultat.erreur) {
    etat.erreurChargement = resultat.erreur;
  } else {
    etat.ajoutes = resultat.evenements;
  }
  rafraichirVues();
}

document.addEventListener("DOMContentLoaded", demarrer);