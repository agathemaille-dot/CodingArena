/* =========================================================
   LocalisAsso : toute la logique de l'application
   - QCM d'accueil + validation des filtres
   - Puis une seule page qu'on fait défiler, avec les onglets en haut :
     accueil, Calendrier, Carte (Leaflet), chiffres, à la une, espace association, Profil
   - Espace organisateur (abonnement simulé, ajout d'événement, vérification)
   - Comptes Supabase (e-mail + mot de passe) : particulier (facultatif) ou association
   Les données de départ sont dans data.js (EVENEMENTS, THEMES, TYPES, réponses du questionnaire, QUARTIERS).
   ========================================================= */

document.querySelectorAll("[data-app-name]").forEach((el) => (el.textContent = APP_NAME));
document.title = APP_NAME;

// ---------- Outils ----------
const $ = (sel) => document.querySelector(sel);
const echapper = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const icones = () => window.lucide && lucide.createIcons();
const themeDe = (id) => THEMES.find((t) => t.id === id) || THEMES[0];

function aujourdhuiISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function dateDe(iso) { const [a, m, j] = iso.split("-").map(Number); return new Date(a, m - 1, j); }
const formaterDate = (iso, opts = { weekday: "long", day: "numeric", month: "long" }) => dateDe(iso).toLocaleDateString("fr-FR", opts);
const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const heureTexte = (h) => (h ? h.replace(":", "h").replace(/h00$/, "h") : "");
const prixTexte = (p) => (p == null ? "Prix non communiqué" : !p ? "Gratuit" : `${String(p).replace(".", ",")} €`);

let minuteurToast;
function toast(message) {
  const t = $("#toast");
  t.textContent = message;
  t.classList.add("visible");
  clearTimeout(minuteurToast);
  minuteurToast = setTimeout(() => t.classList.remove("visible"), 2200);
}

// ---------- Grand écran : tout le site est agrandi proportionnellement ----------
// Au-delà de 1700 px de large, on zoome la page pour qu'elle remplisse l'écran comme sur un PC portable
// (textes, photos et blocs grossissent ensemble). En dessous, rien ne change.
const LARGEUR_REFERENCE = 1700; // écran de 2400 px : environ ×1,4
function ajusterGrandEcran() {
  const zoom = window.innerWidth > LARGEUR_REFERENCE ? window.innerWidth / LARGEUR_REFERENCE : 1;
  document.documentElement.style.zoom = zoom === 1 ? "" : zoom.toFixed(3);
  // La carte annule ce zoom (voir style.css), sinon les clics tombent à côté des points
  document.documentElement.style.setProperty("--zoom-ecran", zoom.toFixed(3));
}
ajusterGrandEcran();
window.addEventListener("resize", () => { ajusterGrandEcran(); if (carte) carte.invalidateSize(); });

// ---------- Stockage sur l'appareil (localStorage) ----------
const CLE = "localisasso";
const estWeekend = (iso) => [0, 6].includes(dateDe(iso).getDay());
const ETAT_VIDE = {
  connecte: false,
  profil: { prenom: "", rappels: true },
  filtres: { causes: [], rythmes: [], dispos: [], zones: [], missions: [], publics: [], cadres: [] },
  favoris: [],
  abonnement: null,          // { formule: "mois" | "an", depuis: "2026-12-05" }
  compte: null,              // { type: "particulier" | "association", email, nomAsso, identifiant } si connecté
  evenementsAjoutes: [],
  menuReplie: false,
};
// Filtres enregistrés avec l'ancien questionnaire (thématiques, type, budget…) -> nouveau questionnaire.
// Ce qui ne se traduit pas reste vide : le questionnaire reposera ces questions.
function convertirAnciensFiltres(f) {
  if (!f || f.causes) return f; // déjà au nouveau format
  const causes = { social: ["solidarite", "alimentaire", "lien-social"], culture: ["lien-social"], sport: ["sport"], ecologie: ["ecologie"], animaux: ["animaux"], education: ["education"] };
  const types = f.types || [], zones = f.zones || [];
  return {
    causes: [...new Set((f.themes || []).flatMap((t) => causes[t] || []))],
    rythmes: types.includes("regulier") ? ["mois"] : types.includes("ponctuel") ? ["decouverte"] : [],
    dispos: (f.dispos || []).flatMap((d) => (d === "semaine" ? ["semaine-jour", "semaine-soir"] : d === "weekend" ? ["weekend"] : [])),
    zones: zones.includes("mel") ? ["mel"] : zones.includes("lille") ? ["lille"] : [],
    missions: [], publics: [], cadres: [],
  };
}
function charger() {
  try {
    const e = { ...structuredClone(ETAT_VIDE), ...JSON.parse(localStorage.getItem(CLE) || "{}") };
    e.filtres = { ...structuredClone(ETAT_VIDE.filtres), ...convertirAnciensFiltres(e.filtres) };
    return e;
  }
  catch { return structuredClone(ETAT_VIDE); }
}
let etat = charger();
function sauverLocal() {
  try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch { /* stockage refusé : le site marche quand même */ }
}
// Enregistre sur l'appareil et, si un compte est connecté, dans la base (table `profils`)
function sauver() {
  sauverLocal();
  planifierSync();
}

/* =========================================================
   BASE DE DONNÉES PARTAGÉE (Supabase)
   - Les événements publiés par les associations sont stockés dans la
     table `evenements` (voir supabase.sql) et visibles par tous.
   - La clé "publishable" est faite pour être publique : la sécurité
     repose sur les règles d'accès (RLS) de supabase.sql.
     Ne JAMAIS mettre ici la clé secrète (sb_secret_...).
   - Auteur : le compte association qui publie ;
     seul ce compte (ou un administrateur) peut supprimer l'événement.
   ========================================================= */
const SUPABASE_URL = "https://fijrkqncwuarvsqkxmmf.supabase.co";
const SUPABASE_KEY = "sb_publishable_OrCvfaPIl7sB117jmwp8Pg_EikRQtKw";
const TABLE_EVENEMENTS = "evenements";
const COLONNES_ANCIENNES = "id, titre, asso, description, date, heure, heure_fin, lieu, quartier, zone, lat, lng, prix, themes, engagement, lien, owner_id";
const COLONNES_BASE = `${COLONNES_ANCIENNES}, causes, missions, publics, cadres`;

// Si la bibliothèque n'a pas pu se charger, le site marche quand même (sans les événements partagés)
const supabaseClient = (window.supabase && typeof window.supabase.createClient === "function")
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
  : null;

let evenementsBase = [];   // événements chargés depuis la base
const base = { chargement: true, erreur: null, utilisateurId: null, estAdmin: false, adminEmail: null };

const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RE_DATE = /^\d{4}-\d{2}-\d{2}$/;
const RE_HEURE = /^\d{2}:\d{2}$/;
const lienSur = (lien) => { try { return /^https?:$/.test(new URL(lien).protocol); } catch { return false; } };

// Ligne de la base -> événement au format du site (valeurs contrôlées : elles viennent de l'extérieur)
function depuisBase(l) {
  if (!l || !RE_UUID.test(String(l.id)) || !RE_DATE.test(String(l.date))) return null;
  const lat = Number(l.lat), lng = Number(l.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return {
    id: `db-${l.id}`, idBase: l.id, base: true, owner_id: l.owner_id,
    titre: String(l.titre || ""), asso: String(l.asso || ""), description: String(l.description || ""),
    date: l.date,
    heure: RE_HEURE.test(String(l.heure || "")) ? l.heure : null,
    heureFin: RE_HEURE.test(String(l.heure_fin || "")) ? l.heure_fin : null,
    lieu: String(l.lieu || ""), quartier: String(l.quartier || ""), lat, lng,
    prix: Number(l.prix) || 0,
    filtres: {
      themes: (Array.isArray(l.themes) ? l.themes : []).filter((t) => THEMES.some((x) => x.id === t)),
      type: l.engagement === "regulier" ? "regulier" : "ponctuel",
      zone: l.zone === "mel" ? "mel" : "lille",
      ...criteresBase(l),
    },
    lien: lienSur(l.lien) ? l.lien : null, source: null,
  };
}

// Causes, missions, publics, cadres d'un événement de la base : ceux saisis à la publication,
// sinon déduits automatiquement (causes : des thématiques ; le reste : des mots du titre et de la description)
const valeursValides = (liste, options) => (Array.isArray(liste) ? liste.filter((v) => options.some((o) => o.id === v && !o.neutre)) : []);
const MOTS_CLES = {
  missions: {
    accueil: /accueil|écoute|permanence|rencontre/, maraude: /maraude|sans-abri|sans abri|sdf/,
    distribution: /distribution|collecte|banque alimentaire|colis|repas|dons?\b/, devoirs: /devoirs|soutien scolaire|mentorat|tutorat/,
    ateliers: /atelier|cours|initiation|animation|brunch|cuisine/, stand: /stand|sensibilisation|forum|marché|salon|village/,
  },
  publics: {
    jeunes: /jeune|enfant|ado|étudiant|scolaire/, adultes: /précarit|sans-abri|démuni|exclusion|isolé/,
    familles: /famille|parents|tout public/, ages: /âgé|senior|ehpad|aîné/, handicap: /handicap|pmr|téléthon/,
    animaux: /animal|animaux|chien|chat|refuge/, environnement: /déchet|nature|climat|environnement|biodiversité|jardin|arbre/,
  },
  cadres: {
    exterieur: /extérieur|plein air|parc|nettoyage|balade|marche|course|ramassage|jardin/, ecole: /école|collège|lycée|centre social/,
    sante: /ehpad|hôpital|santé/, evenements: /festival|forum|salon|collecte|soirée|concert|fête|marché|stand|cérémonie|spectacle/,
  },
};
function criteresBase(l) {
  const texte = `${l.titre || ""} ${l.description || ""}`.toLowerCase();
  const deduits = (groupe) => Object.entries(MOTS_CLES[groupe]).filter(([, re]) => re.test(texte)).map(([id]) => id);
  const causes = valeursValides(l.causes, CAUSES);
  const r = {
    missions: valeursValides(l.missions, MISSIONS), publics: valeursValides(l.publics, PUBLICS), cadres: valeursValides(l.cadres, CADRES),
  };
  ["missions", "publics", "cadres"].forEach((g) => { if (!r[g].length) r[g] = deduits(g); });
  if (causes.length) r.causes = causes; // sinon causesDe() les déduit des thématiques
  return r;
}

// Événement du formulaire -> ligne de la base (id et owner_id sont remplis par la base)
const versBase = (ev) => ({
  titre: ev.titre, asso: ev.asso, description: ev.description, date: ev.date,
  heure: ev.heure || null, heure_fin: ev.heureFin || null,
  lieu: ev.lieu, quartier: ev.quartier, zone: ev.filtres.zone, lat: ev.lat, lng: ev.lng,
  prix: ev.prix, themes: ev.filtres.themes, engagement: ev.filtres.type, lien: ev.lien,
  causes: ev.filtres.causes, missions: ev.filtres.missions, publics: ev.filtres.publics, cadres: ev.filtres.cadres,
});

function messageErreurBase(error, action) {
  const code = error && error.code;
  const texte = String((error && error.message) || "").toLowerCase();
  if (code === "23505") return "Un événement portant ce titre existe déjà ce jour-là.";
  if (code === "23514") return "Événement refusé par la base : un champ ne respecte pas les règles (thématiques, lien, date, longueur).";
  if (code === "42501") return action === "publier"
    ? "Publication refusée : compte non association ou sans abonnement, date passée, ou trop d'événements publiés en 24 h."
    : "Action refusée : vous n'avez pas les droits.";
  if (texte.includes("anonymous")) return "La connexion anonyme est désactivée dans Supabase (Authentication).";
  if (texte.includes("fetch") || texte.includes("network")) return "Connexion à la base impossible. Vérifiez votre connexion internet.";
  return action === "publier" ? "Impossible de publier l'événement." : "Impossible de supprimer l'événement.";
}

// Utilisateur Supabase de ce navigateur (lu dans la session enregistrée, sans réseau)
async function lireSessionUtilisateur() {
  if (!supabaseClient) return null;
  try {
    const { data } = await supabaseClient.auth.getSession();
    return data?.session?.user || null;
  } catch { return null; }
}

async function verifierAdmin() {
  if (!supabaseClient || !base.utilisateurId) return false;
  try {
    const { data, error } = await supabaseClient.rpc("est_admin");
    if (error) { console.error("Erreur vérification admin :", error); return false; }
    return data === true;
  } catch { return false; }
}

// Charge les événements à venir depuis la base, puis redessine le site
async function chargerEvenementsBase() {
  base.chargement = true;
  base.erreur = null;
  if (!supabaseClient) {
    base.chargement = false;
    base.erreur = "Les événements des associations n'ont pas pu être chargés.";
  } else {
    const u = await lireSessionUtilisateur();
    base.utilisateurId = u ? u.id : null;
    base.estAdmin = (u && !u.is_anonymous) ? await verifierAdmin() : false;
    base.adminEmail = base.estAdmin ? (u.email || null) : null;
    try {
      const lire = (colonnes) => supabaseClient.from(TABLE_EVENEMENTS).select(colonnes)
        .gte("date", aujourdhuiISO()).order("date", { ascending: true });
      let { data, error } = await lire(COLONNES_BASE);
      // Colonnes causes/missions/publics/cadres absentes (supabase.sql pas encore relancé) : anciennes colonnes
      if (error && error.code === "42703") ({ data, error } = await lire(COLONNES_ANCIENNES));
      if (error) throw error;
      evenementsBase = (data || []).map(depuisBase).filter(Boolean);
    } catch (e) {
      console.error("Erreur chargement événements :", e);
      base.erreur = "Les événements des associations n'ont pas pu être chargés.";
    }
    base.chargement = false;
  }
  if (base.erreur) toast(base.erreur);
  if (siteConstruit) { rafraichirTout(); afficherOrganisateur(); icones(); }
}

// Publie un événement. Renvoie { evenement } ou { erreur }
async function publierDansBase(ev) {
  if (!supabaseClient) return { erreur: "La base de données n'a pas pu être chargée." };
  try {
    const u = await lireSessionUtilisateur();
    if (!u || u.is_anonymous || !estAssociation()) return { erreur: "Connectez-vous avec un compte association pour publier." };
    base.utilisateurId = u.id;
    const { data, error } = await supabaseClient
      .from(TABLE_EVENEMENTS)
      .insert([versBase(ev)])
      .select(COLONNES_BASE)
      .single();
    if (error) { console.error("Erreur publication événement :", error); return { erreur: messageErreurBase(error, "publier") }; }
    const evenement = depuisBase(data);
    return evenement ? { evenement } : { erreur: "Réponse inattendue de la base." };
  } catch (e) {
    console.error("Erreur publication événement :", e);
    return { erreur: "Connexion à la base impossible." };
  }
}

// Supprime un événement. La RLS n'autorise que l'auteur ou un admin :
// si aucune ligne n'est supprimée, c'est qu'on n'en avait pas le droit.
async function supprimerDeBase(idBase) {
  if (!supabaseClient) return { erreur: "La base de données n'a pas pu être chargée." };
  try {
    const { data, error } = await supabaseClient.from(TABLE_EVENEMENTS).delete().eq("id", idBase).select("id");
    if (error) { console.error("Erreur suppression événement :", error); return { erreur: messageErreurBase(error, "supprimer") }; }
    if (!data || !data.length) return { erreur: "Suppression refusée : seul l'auteur ou un administrateur peut supprimer cet événement." };
    return { ok: true };
  } catch (e) {
    console.error("Erreur suppression événement :", e);
    return { erreur: "Connexion à la base impossible." };
  }
}

const estAuteur = (ev) => !!(ev && ev.base && base.utilisateurId && ev.owner_id === base.utilisateurId);
const peutSupprimer = (ev) => !!(ev && ev.base && (base.estAdmin || estAuteur(ev)));

// Suppression depuis la fiche (2 clics : le premier demande confirmation) ou depuis "Mes événements"
async function supprimerEvenementBase(ev, bouton) {
  if (bouton && !bouton.dataset.confirme) {
    bouton.dataset.confirme = "1";
    bouton.textContent = "Confirmer la suppression";
    return;
  }
  if (bouton) bouton.disabled = true;
  const r = await supprimerDeBase(ev.idBase);
  if (r.erreur) { toast(r.erreur); if (bouton) bouton.disabled = false; return; }
  evenementsBase = evenementsBase.filter((e) => e.id !== ev.id);
  etat.favoris = etat.favoris.filter((x) => x !== ev.id);
  sauver();
  if (!$("#modale").hidden) fermerFiche();
  toast("Événement supprimé");
  afficherOrganisateur(); rafraichirTout(); icones();
}

/* =========================================================
   COMPTES (Supabase Auth : e-mail + mot de passe, sans e-mail de confirmation)
   - Particulier : compte facultatif, pour retrouver ses filtres et favoris sur un autre appareil
   - Association : compte obligatoire, numéro RNA ou SIRET (vérification simulée),
     abonnement simulé obligatoire pour publier (contrôlé aussi par la base, voir supabase.sql)
   - Table `profils` : une ligne par compte (type, nom, abonnement, filtres, favoris)
   - Administrateur : un compte normal déclaré dans la table `admins`
   ========================================================= */
const TABLE_PROFILS = "profils";
const COLONNES_PROFIL = "type, prenom, nom_asso, identifiant_asso, abonnement_formule, abonnement_depuis, filtres, favoris, rappels";
const estAssociation = () => etat.compte?.type === "association";
const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MDP_MIN = 8;

// Numéro RNA (W + 9 caractères) ou SIRET (14 chiffres, clé de Luhn)
const normaliserIdentifiant = (v) => String(v || "").toUpperCase().replace(/[\s.\-]/g, "");
function luhn(chiffres) {
  let somme = 0;
  [...chiffres].reverse().forEach((c, i) => { let n = Number(c); if (i % 2) { n *= 2; if (n > 9) n -= 9; } somme += n; });
  return somme % 10 === 0;
}
function typeIdentifiant(id) {
  if (/^W[0-9A-Z]{9}$/.test(id)) return "RNA";
  if (/^\d{14}$/.test(id) && luhn(id)) return "SIRET";
  return null;
}

// État du site -> ligne de la table `profils` (la photo reste sur l'appareil)
function versProfil() {
  return {
    type: etat.compte.type,
    prenom: String(etat.profil.prenom || "").slice(0, 80),
    nom_asso: etat.compte.nomAsso || null,
    identifiant_asso: etat.compte.identifiant || null,
    abonnement_formule: etat.abonnement?.formule || null,
    abonnement_depuis: etat.abonnement?.depuis || null,
    filtres: etat.filtres,
    favoris: etat.favoris.slice(0, 300),
    rappels: !!etat.profil.rappels,
    updated_at: new Date().toISOString(),
  };
}
// Ligne de la table `profils` -> état du site (valeurs contrôlées)
function appliquerProfil(p, email) {
  etat.compte = {
    type: p.type === "association" ? "association" : "particulier", email: email || "",
    nomAsso: String(p.nom_asso || ""), identifiant: String(p.identifiant_asso || ""),
  };
  etat.connecte = true;
  etat.profil.prenom = String(p.prenom || p.nom_asso || etat.profil.prenom || "").slice(0, 80);
  etat.profil.rappels = p.rappels !== false;
  const f = p.filtres && typeof p.filtres === "object" ? p.filtres : {};
  etat.filtres = structuredClone(ETAT_VIDE.filtres);
  Object.keys(etat.filtres).forEach((k) => { if (Array.isArray(f[k])) etat.filtres[k] = f[k].map(String).slice(0, 20); });
  etat.favoris = Array.isArray(p.favoris) ? p.favoris.map(String) : [];
  etat.abonnement = ["mois", "an"].includes(p.abonnement_formule)
    ? { formule: p.abonnement_formule, depuis: RE_DATE.test(String(p.abonnement_depuis || "")) ? p.abonnement_depuis : aujourdhuiISO() }
    : null;
  sauverLocal();
}

// Synchronisation : chaque sauver() envoie le profil à la base (regroupé sur 0,6 s)
let minuteurSync = null;
function planifierSync() {
  if (!etat.compte || !supabaseClient) return;
  clearTimeout(minuteurSync);
  minuteurSync = setTimeout(async () => {
    const r = await enregistrerProfil();
    if (r.erreur) toast(r.erreur);
  }, 600);
}
async function enregistrerProfil() {
  clearTimeout(minuteurSync);
  if (!etat.compte || !supabaseClient) return { erreur: "Aucun compte connecté." };
  try {
    const u = await lireSessionUtilisateur();
    if (!u || u.is_anonymous) return { erreur: "Session expirée : reconnectez-vous depuis votre profil." };
    const { error } = await supabaseClient.from(TABLE_PROFILS).upsert({ user_id: u.id, ...versProfil() });
    if (error) { console.error("Erreur enregistrement profil :", error); return { erreur: "Profil non enregistré dans votre compte." }; }
    return { ok: true };
  } catch (e) {
    console.error("Erreur enregistrement profil :", e);
    return { erreur: "Connexion à la base impossible." };
  }
}

function messageErreurAuth(error) {
  const t = String((error && error.message) || "").toLowerCase();
  if (t.includes("already registered") || t.includes("already exists")) return "Un compte existe déjà avec cet e-mail : connectez-vous.";
  if (t.includes("invalid login")) return "E-mail ou mot de passe incorrect.";
  if (t.includes("not confirmed")) return "Compte en attente de confirmation par e-mail (désactiver « Confirm email » dans Supabase).";
  if (t.includes("password")) return `Mot de passe refusé : ${MDP_MIN} caractères minimum.`;
  if (t.includes("email")) return "Adresse e-mail refusée.";
  if (t.includes("rate limit") || t.includes("too many")) return "Trop de tentatives : réessayez dans quelques minutes.";
  if (t.includes("fetch") || t.includes("network")) return "Connexion à la base impossible. Vérifiez votre connexion internet.";
  return "Opération impossible pour le moment.";
}

// Crée le compte puis sa ligne dans `profils`. compte = { type, nomAsso, identifiant }
async function creerCompte(email, motDePasse, compte) {
  if (!supabaseClient) return { erreur: "La base de données n'a pas pu être chargée." };
  try {
    if (await lireSessionUtilisateur()) await supabaseClient.auth.signOut(); // ancienne session (anonyme ou autre compte)
    const { data, error } = await supabaseClient.auth.signUp({ email, password: motDePasse });
    if (error) { console.error("Erreur création compte :", error); return { erreur: messageErreurAuth(error) }; }
    if (data.user && Array.isArray(data.user.identities) && !data.user.identities.length) return { erreur: "Un compte existe déjà avec cet e-mail : connectez-vous." };
    if (!data.session) return { erreur: "Compte créé mais en attente de confirmation par e-mail : désactivez « Confirm email » dans Supabase." };
    etat.compte = { type: compte.type, email: data.user.email || email, nomAsso: compte.nomAsso || "", identifiant: compte.identifiant || "" };
    etat.connecte = true;
    base.utilisateurId = data.user.id; base.estAdmin = false; base.adminEmail = null;
    const r = await enregistrerProfil();
    if (r.erreur) { etat.compte = null; await deconnexionCompte(); return { erreur: "Compte créé, mais profil non enregistré : la table profils existe-t-elle (supabase.sql, étape 9) ?" }; }
    sauverLocal();
    return { ok: true };
  } catch (e) {
    console.error("Erreur création compte :", e);
    return { erreur: "Connexion à la base impossible." };
  }
}

// Connexion à un compte existant : son profil (filtres, favoris, abonnement) remplace celui de l'appareil
async function connexionCompte(email, motDePasse) {
  if (!supabaseClient) return { erreur: "La base de données n'a pas pu être chargée." };
  try {
    const actuel = await lireSessionUtilisateur();
    if (actuel && actuel.is_anonymous) await supabaseClient.auth.signOut();
    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password: motDePasse });
    if (error) { console.error("Erreur connexion :", error); return { erreur: messageErreurAuth(error) }; }
    const u = data.user;
    base.utilisateurId = u.id;
    const { data: p, error: e2 } = await supabaseClient.from(TABLE_PROFILS).select(COLONNES_PROFIL).eq("user_id", u.id).maybeSingle();
    if (e2) { console.error("Erreur lecture profil :", e2); await deconnexionCompte(); return { erreur: "Profil illisible : la table profils existe-t-elle (supabase.sql, étape 9) ?" }; }
    if (p) appliquerProfil(p, u.email);
    else {
      // Compte sans profil (ex. administrateur créé dans Supabase) : profil particulier
      etat.compte = { type: "particulier", email: u.email || email, nomAsso: "", identifiant: "" };
      etat.connecte = true;
      if (!etat.profil.prenom) etat.profil.prenom = (u.email || email).split("@")[0].slice(0, 30);
      await enregistrerProfil();
      sauverLocal();
    }
    base.estAdmin = await verifierAdmin();
    base.adminEmail = base.estAdmin ? (u.email || email) : null;
    return { ok: true };
  } catch (e) {
    console.error("Erreur connexion :", e);
    return { erreur: "Connexion à la base impossible." };
  }
}

async function deconnexionCompte() {
  clearTimeout(minuteurSync);
  if (supabaseClient) { try { await supabaseClient.auth.signOut(); } catch { /* sans effet */ } }
  base.utilisateurId = null; base.estAdmin = false; base.adminEmail = null;
}

// Au démarrage : relit le profil du compte (il a pu changer sur un autre appareil)
async function restaurerCompte() {
  if (!supabaseClient || !etat.compte) return;
  const u = await lireSessionUtilisateur();
  if (!u || u.is_anonymous) {
    etat.compte = null; sauverLocal();
    toast("Session expirée : reconnectez-vous depuis votre profil.");
    if (siteConstruit) { afficherProfil(); afficherOrganisateur(); majAccesAsso(); icones(); }
    return;
  }
  try {
    const { data: p, error } = await supabaseClient.from(TABLE_PROFILS).select(COLONNES_PROFIL).eq("user_id", u.id).maybeSingle();
    if (error) { console.error("Erreur lecture profil :", error); return; }
    if (!p) return;
    appliquerProfil(p, u.email);
    if (siteConstruit && $("#onboarding").hidden) { rafraichirTout(); afficherOrganisateur(); majAccesAsso(); icones(); }
  } catch (e) { console.error("Erreur lecture profil :", e); }
}

// Espace association visible seulement pour les comptes association
function majAccesAsso() {
  const asso = estAssociation();
  document.querySelectorAll('[data-aller="organisateur"]').forEach((a) => (a.hidden = !asso));
  document.querySelector(".barre-appli")?.classList.toggle("sans-asso", !asso);
  if (!asso && pageActive === "organisateur") allerA("profil");
}

// Ligne « Compte » des paramètres du profil
function ligneCompte() {
  if (etat.compte) {
    return `<div class="parametre"><span>Compte ${estAssociation() ? "association" : "particulier"}</span><span class="sous-titre" style="margin:0">${echapper(etat.compte.email)}</span></div>`;
  }
  return `<div class="parametre"><span>Compte</span><span class="sous-titre" style="margin:0">Aucun : profil enregistré sur cet appareil uniquement</span></div>
    <div class="ligne-actions compte-actions">
      <button type="button" class="bouton bouton-principal" data-ecran="compte">Créer un compte</button>
      <button type="button" class="bouton bouton-secondaire" data-ecran="connexion">Se connecter</button>
      <button type="button" class="bouton bouton-secondaire" data-ecran="asso">Compte association</button>
    </div>`;
}

/* ---------- Écrans de compte (dans la boîte du questionnaire) ----------
   type : Particulier ou Association · asso : inscription association
   compte : inscription particulier (facultative) · connexion : compte existant */
const TYPES_COMPTE = [
  { id: "particulier", label: "Un particulier", detail: "Je cherche des événements associatifs près de chez moi. Compte facultatif." },
  { id: "association", label: "Une association", detail: "Je publie les événements de mon association (abonnement)." },
];
const TEXTES_ECRANS = {
  type: { compteur: "Bienvenue", titre: "Vous êtes…", aide: "Ce choix adapte le site à votre usage." },
  asso: { compteur: "Compte association", titre: "Créer le compte de votre association", aide: "Il donne accès à l'abonnement et à la publication d'événements." },
  compte: { compteur: "Votre compte", titre: "Retrouver vos réglages partout\u00a0?", aide: "Avec un compte, vos filtres et vos favoris vous suivent sur tous vos appareils. C'est facultatif." },
  connexion: { compteur: "Connexion", titre: "Se connecter", aide: "Avec l'e-mail et le mot de passe de votre compte." },
};

// Ouvre un écran de compte depuis le site (profil)
function ouvrirEcranCompte(ecran) {
  qcm = { etape: -1, prenom: etat.profil.prenom, filtres: structuredClone(etat.filtres), ecran, type: null, proposerCompte: false, depuisSite: true };
  sens = 1;
  $("#app").hidden = true;
  $("#onboarding").hidden = false;
  afficherQCM();
}
function allerEcran(ecran, direction = 1) { sens = direction; qcm.ecran = ecran; afficherQCM(); }

function afficherEcranCompte() {
  const e = qcm.ecran;
  const t = TEXTES_ECRANS[e];
  const zone = $("#qcm-contenu");
  const anim = sens > 0 ? "glisse-avant" : "glisse-arriere";
  $("#onboarding").classList.remove("est-accueil");
  $("#qcm-compteur").textContent = t.compteur;
  $("#qcm-barre").style.width = e === "compte" ? "100%" : "0%";
  $("#qcm-precedent").style.visibility = "visible";
  $("#qcm-precedent").textContent = e === "compte" ? (qcm.depuisSite ? "Annuler" : "Continuer sans compte") : (qcm.depuisSite ? "Annuler" : "Retour");
  $("#qcm-suivant").disabled = false;

  if (e === "type") {
    zone.innerHTML = `<div class="${anim}">
      <h2>${t.titre}</h2><p class="aide">${t.aide}</p>
      <div class="options">${TYPES_COMPTE.map((o) => `
        <button type="button" class="option" data-type="${o.id}" aria-pressed="${qcm.type === o.id}">
          <span class="option-texte">${o.label}<small>${o.detail}</small></span>
          <span class="coche"><i data-lucide="check"></i></span>
        </button>`).join("")}
      </div>
      <p class="compte-deja">Déjà un compte&nbsp;? <button type="button" class="lien-retour" id="aller-connexion">Se connecter</button></p>
    </div>`;
    zone.querySelectorAll("[data-type]").forEach((b) => b.addEventListener("click", () => {
      qcm.type = b.dataset.type;
      zone.querySelectorAll("[data-type]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.type === qcm.type));
      $("#qcm-suivant").disabled = false;
    }));
    $("#aller-connexion").addEventListener("click", () => allerEcran("connexion"));
    $("#qcm-suivant").textContent = "Suivant";
    $("#qcm-suivant").disabled = !qcm.type;
  } else {
    const asso = e === "asso", connexion = e === "connexion";
    zone.innerHTML = `<div class="${anim}">
      <h2>${t.titre}</h2><p class="aide">${t.aide}</p>
      <form id="form-compte" class="formulaire" novalidate>
        ${asso ? `
        <label>Nom de l'association<input name="nom" maxlength="80" autocomplete="organization" required /></label>
        <label>Numéro RNA ou SIRET<input name="identifiant" maxlength="20" placeholder="W595012345 ou 14 chiffres" required /></label>` : ""}
        <label>E-mail<input type="email" name="email" maxlength="120" autocomplete="${connexion ? "username" : "email"}" required /></label>
        <label>Mot de passe${connexion ? "" : ` (${MDP_MIN} caractères minimum)`}<input type="password" name="mdp" autocomplete="${connexion ? "current-password" : "new-password"}" required /></label>
        <div id="compte-verification"></div>
        <p id="compte-erreur" class="message-erreur" hidden></p>
        <button type="submit" hidden></button>
      </form>
      ${asso ? `<p class="compte-note"><span class="badge-demo">Démonstration : vérification du numéro simulée</span></p>` : ""}
      ${connexion ? "" : `<p class="compte-deja">Déjà un compte&nbsp;? <button type="button" class="lien-retour" id="aller-connexion">Se connecter</button></p>`}
    </div>`;
    $("#form-compte").addEventListener("submit", (ev) => { ev.preventDefault(); validerEcranCompte(); });
    $("#aller-connexion")?.addEventListener("click", () => allerEcran("connexion"));
    $("#qcm-suivant").textContent = connexion ? "Se connecter" : asso ? "Créer le compte" : "Créer mon compte";
    setTimeout(() => zone.querySelector("input")?.focus(), 50);
  }
  icones();
}

function retourEcranCompte() {
  const e = qcm.ecran;
  if (qcm.depuisSite) { $("#onboarding").hidden = true; ouvrirSite(); allerA("profil"); return; }
  if (e === "type") { sens = -1; qcm.ecran = null; qcm.etape = -1; afficherQCM(); return; }
  if (e === "compte") { terminerOnboarding("accueil", "Filtres enregistrés sur cet appareil"); return; }
  allerEcran("type", -1); // asso, connexion
}

// Ferme le questionnaire et affiche le site sur la page voulue
function terminerOnboarding(page, message) {
  $("#onboarding").hidden = true;
  ouvrirSite();
  if (page && page !== "accueil") allerA(page);
  if (message) toast(message);
  chargerEvenementsBase(); // droits (auteur, administrateur) à jour
}

async function validerEcranCompte() {
  const e = qcm.ecran;
  if (e === "type") {
    if (!qcm.type) return;
    if (qcm.type === "association") return allerEcran("asso");
    // Particulier : le questionnaire, puis la proposition de compte
    sens = 1; qcm.ecran = null; qcm.etape = 0; qcm.proposerCompte = true; afficherQCM();
    return;
  }
  const form = $("#form-compte");
  if (!form) return;
  const d = new FormData(form);
  const email = String(d.get("email") || "").trim().toLowerCase();
  const mdp = String(d.get("mdp") || "");
  const erreur = $("#compte-erreur");
  const montrerErreur = (texte) => { if (document.contains(erreur)) { erreur.textContent = texte; erreur.hidden = false; } };
  erreur.hidden = true;
  const bouton = $("#qcm-suivant");
  const texteBouton = bouton.textContent;
  const occupe = (oui, texte) => {
    bouton.disabled = oui; $("#qcm-precedent").disabled = oui;
    bouton.innerHTML = oui ? `<i data-lucide="loader-circle" class="tourne"></i> ${texte}` : texteBouton;
    icones();
  };

  let compte = null;
  if (e === "asso") {
    const nom = String(d.get("nom") || "").trim();
    const identifiant = normaliserIdentifiant(d.get("identifiant"));
    const genre = typeIdentifiant(identifiant);
    if (nom.length < 2) return montrerErreur("Indiquez le nom de l'association.");
    if (!genre) return montrerErreur("Numéro invalide : RNA = W suivi de 9 caractères, SIRET = 14 chiffres.");
    compte = { type: "association", nomAsso: nom.slice(0, 80), identifiant };
  }
  if (!RE_EMAIL.test(email)) return montrerErreur("Adresse e-mail invalide.");
  if (e !== "connexion" && mdp.length < MDP_MIN) return montrerErreur(`Mot de passe trop court : ${MDP_MIN} caractères minimum.`);
  if (e === "connexion" && !mdp) return montrerErreur("Saisissez votre mot de passe.");

  if (e === "asso") {
    // Vérification simulée du numéro (aucun appel à un vrai registre)
    occupe(true, "Vérification…");
    const zoneVerif = $("#compte-verification");
    const genre = typeIdentifiant(compte.identifiant);
    zoneVerif.innerHTML = `<div class="verification"><strong><i data-lucide="loader-circle" class="tourne"></i> Vérification du numéro ${genre}…</strong></div>`;
    icones();
    await new Promise((r) => setTimeout(r, 1100));
    if (!document.contains(zoneVerif)) return;
    zoneVerif.innerHTML = `<div class="verification">
      <strong class="ok">Association vérifiée (simulation)</strong>
      <ul>
        <li class="ok"><i data-lucide="circle-check"></i> Format du numéro ${genre} valide</li>
        <li class="ok"><i data-lucide="circle-check"></i> ${genre === "RNA" ? "Inscrite au Répertoire national des associations" : "Établissement actif au répertoire SIRENE"} (simulé)</li>
      </ul></div>`;
    icones();
    etat.profil.prenom = compte.nomAsso;
    etat.filtres = structuredClone(ETAT_VIDE.filtres); // une association voit tous les événements
  }

  occupe(true, e === "connexion" ? "Connexion…" : "Création du compte…");
  const r = e === "connexion" ? await connexionCompte(email, mdp)
    : await creerCompte(email, mdp, compte || { type: "particulier" });
  if (r.erreur) { occupe(false); montrerErreur(r.erreur); return; }

  if (e === "asso") return terminerOnboarding("organisateur", "Compte association créé");
  if (e === "compte") return terminerOnboarding(qcm.depuisSite ? "profil" : "accueil", "Compte créé : filtres et favoris enregistrés");
  // Connexion : un particulier dont le questionnaire est incomplet le termine
  if (!estAssociation() && premiereQuestionVide(etat.filtres) > 0) { ouvrirQCM(true, premiereQuestionVide(etat.filtres)); toast("Connecté"); return; }
  terminerOnboarding(estAssociation() ? "organisateur" : "accueil", "Connecté");
}

// Événements de data.js + événements publiés dans la base
const tousLesEvenements = () => [...EVENEMENTS, ...evenementsBase];
const trouverEvenement = (id) => tousLesEvenements().find((e) => e.id === id);

// Causes d'un événement : celles de data.js, sinon traduites de ses thématiques (événements de la base)
const CAUSES_DES_THEMES = { social: ["solidarite", "lien-social"], culture: ["sport", "education", "ecologie", "sante"], sport: ["sport"], ecologie: ["ecologie"], animaux: ["animaux"], education: ["education"] };
const causesDe = (ev) => ev.filtres.causes || [...new Set((ev.filtres.themes || []).flatMap((t) => CAUSES_DES_THEMES[t] || []))];
// Fréquence d'un événement : 0 = ponctuel, 1 = chaque mois, 2 = chaque semaine
function frequenceDe(ev) {
  if (ev.filtres.type !== "regulier") return 0;
  const texte = `${ev.recurrence || ""} ${ev.description || ""}`.toLowerCase();
  if (/du mois|par mois|chaque mois/.test(texte)) return 1;
  if (/chaque (lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|semaine)|par semaine/.test(texte)) return 2;
  return 1;
}
// Moment d'un événement : week-end, ou en semaine en journée / en soirée (à partir de 18 h)
function momentDe(ev) {
  if (estWeekend(ev.date)) return ["weekend"];
  if (!ev.heure) return ["semaine-jour", "semaine-soir"]; // heure inconnue : on ne l'exclut pas
  return [ev.heure >= "18:00" ? "semaine-soir" : "semaine-jour"];
}
// Une réponse « pas de préférence » (Flexible, Sans préférence, Peu importe) : la question ne filtre pas
const choixActifs = (liste = [], options) => (liste.some((id) => options.find((o) => o.id === id)?.neutre) ? [] : liste);

// Un événement correspond-il aux réponses ? (une question sans réponse ne filtre pas)
function correspond(ev, f = etat.filtres) {
  // Contraintes pratiques (toutes doivent être respectées) : rythme, disponibilités, zone
  const rythme = RYTHMES.find((r) => r.id === f.rythmes?.[0]);
  const okRythme = !rythme || frequenceDe(ev) <= rythme.niveau; // dispo chaque semaine : les événements ponctuels et mensuels aussi
  const dispos = choixActifs(f.dispos, DISPOS);
  const okDispo = !dispos.length || momentDe(ev).some((m) => dispos.includes(m));
  const okZone = !f.zones?.length || f.zones.includes("mel") || f.zones.includes(ev.filtres.zone);
  // Cause : obligatoire (au moins une des causes choisies)
  const causes = choixActifs(f.causes, CAUSES);
  const okCause = !causes.length || causesDe(ev).some((c) => causes.includes(c));
  return okRythme && okDispo && okZone && okCause;
}
// Mise en avant : nombre de critères secondaires (mission, public, cadre) en commun.
// Ils ne retirent aucun événement : ils classent ceux d'un même jour.
function scoreDe(ev, f = etat.filtres) {
  return [
    [choixActifs(f.missions, MISSIONS), ev.filtres.missions || []],
    [choixActifs(f.publics, PUBLICS), ev.filtres.publics || []],
    [choixActifs(f.cadres, CADRES), ev.filtres.cadres || []],
  ].filter(([choix, tags]) => choix.length && tags.some((t) => choix.includes(t))).length;
}
const evenementsVisibles = () =>
  tousLesEvenements()
    .filter((e) => e.date >= aujourdhuiISO() && correspond(e))
    .map((e) => ({ e, score: scoreDe(e) }))
    .sort((a, b) => a.e.date.localeCompare(b.e.date) || b.score - a.score || (a.e.heure || "").localeCompare(b.e.heure || ""))
    .map((x) => x.e);

/* =========================================================
   1. QCM D'ACCUEIL
   ========================================================= */
const QUESTIONS = [
  { cle: "prenom", titre: "Votre prénom", aide: "Vous pourrez créer un compte à la fin, pour retrouver vos réglages sur un autre appareil." },
  { cle: "causes", titre: "Quelle(s) cause(s) vous tiennent le plus à cœur ?", aide: "Choisissez-en une ou plusieurs.", options: CAUSES },
  { cle: "rythmes", titre: "À quel rythme souhaitez-vous vous engager ?", aide: "Un seul choix.", options: RYTHMES, unique: true },
  { cle: "dispos", titre: "Quelles sont vos disponibilités ?", aide: "Choisissez-en une ou plusieurs.", options: DISPOS },
  { cle: "zones", titre: "Dans quelle zone pouvez-vous vous déplacer ?", aide: "Un seul choix.", options: ZONES, unique: true },
  { cle: "missions", titre: "Quel(s) type(s) de mission vous attirent le plus ?", aide: "Choisissez-en un ou plusieurs.", options: MISSIONS },
  { cle: "publics", titre: "Auprès de quel(s) public(s) souhaitez-vous agir ?", aide: "Choisissez-en un ou plusieurs.", options: PUBLICS },
  { cle: "cadres", titre: "Dans quel cadre préférez-vous intervenir ?", aide: "Choisissez-en un ou plusieurs.", options: CADRES },
];
// Nouvelle sélection après un clic : choix unique, ou « pas de préférence » qui remplace les autres réponses
function basculerChoix(liste, v, options, unique) {
  if (unique) return [v];
  if (liste.includes(v)) return liste.filter((x) => x !== v);
  const neutre = (id) => options.find((o) => o.id === id)?.neutre;
  return neutre(v) ? [v] : [...liste.filter((x) => !neutre(x)), v];
}
// Options d'une question selon les causes choisies (missions, publics, cadres) ; les autres questions ne changent pas
function optionsQuestion(q, causes) {
  const choisies = (causes || []).filter((c) => LIENS_CAUSES[c]);
  if (!["missions", "publics", "cadres"].includes(q.cle) || !choisies.length) return q.options;
  const permises = new Set(choisies.flatMap((c) => LIENS_CAUSES[c][q.cle]));
  return q.options.filter((o) => o.neutre || permises.has(o.id));
}
// Première question sans réponse (après le prénom), ou -1 si tout est rempli
const premiereQuestionVide = (filtres) => QUESTIONS.findIndex((q, i) => i > 0 && !(filtres[q.cle] || []).length);
let qcm = { etape: -1, prenom: "", filtres: structuredClone(ETAT_VIDE.filtres) };
let sens = 1; // 1 = on avance, -1 = on recule (pour le sens de l'animation)

// Première visite : écran de bienvenue (étape -1). Depuis le profil : directement la 1re question (ou l'étape « depart »).
function ouvrirQCM(depuisProfil = false, depart = 0) {
  qcm = { etape: depuisProfil ? depart : -1, prenom: etat.profil.prenom, filtres: structuredClone(etat.filtres), ecran: null, type: null, proposerCompte: false, depuisSite: false };
  sens = 1;
  $("#app").hidden = true;
  $("#onboarding").hidden = false;
  afficherQCM();
}

function afficherQCM() {
  $("#qcm-precedent").disabled = false;
  if (qcm.ecran) return afficherEcranCompte(); // écrans « type de compte », inscription, connexion
  const total = QUESTIONS.length;
  const n = qcm.etape;
  const accueil = n === -1;
  $("#onboarding").classList.toggle("est-accueil", accueil);
  $("#qcm-compteur").textContent = accueil ? "" : `${n + 1} sur ${QUESTIONS.length}`;
  $("#qcm-barre").style.width = `${(Math.max(n, 0) / (total - 1)) * 100}%`;
  $("#qcm-precedent").style.visibility = n < 0 || (n === 0 && !qcm.proposerCompte) ? "hidden" : "visible";
  $("#qcm-precedent").textContent = "Précédent";
  const zone = $("#qcm-contenu");
  const anim = sens > 0 ? "glisse-avant" : "glisse-arriere";

  if (accueil) {
    const aVenir = EVENEMENTS.filter((e) => e.date >= aujourdhuiISO());
    const vitrine = aVenir.find((e) => e.image && !e.logo);
    zone.innerHTML = `<div class="heros ${anim}">
      <div class="heros-texte">
        <span class="logo-mot"><img src="logo.svg" alt="" width="32" height="32" /> ${APP_NAME}</span>
        <h1>Agir près de chez soi.</h1>
        <p>Les événements associatifs de Lille et de la métropole, choisis selon vos envies en sept questions.</p>
      </div>
      <button type="button" class="heros-bouton" id="heros-commencer">Commencer</button>
      <figure class="heros-photo">
        ${vitrine ? `<img src="${echapper(vitrine.image)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()" />` : ""}
        <figcaption class="heros-pastille"><strong>${aVenir.length} événements</strong><span>à venir dans la métropole</span></figcaption>
        ${vitrine ? `<span class="heros-credit">${echapper(vitrine.titre)} · Image : ${echapper(vitrine.credit || "")}</span>` : ""}
      </figure>
    </div>`;
    $("#heros-commencer").addEventListener("click", suivant);
    $("#qcm-suivant").textContent = "Commencer";
  } else {
    const q = QUESTIONS[n];
    if (q.cle === "prenom") {
      zone.innerHTML = `<div class="${anim}">
        <h2>${q.titre}</h2><p class="aide">${q.aide}</p>
        <input id="qcm-prenom" class="champ-texte" maxlength="30" placeholder="Votre prénom" autocomplete="given-name" value="${echapper(qcm.prenom)}" />
      </div>`;
      const champ = $("#qcm-prenom");
      champ.addEventListener("input", () => { qcm.prenom = champ.value; majSuivant(); });
      champ.addEventListener("keydown", (e) => { if (e.key === "Enter" && qcm.prenom.trim()) suivant(); });
      setTimeout(() => champ.focus(), 50);
    } else {
      // Missions, publics, cadres : seulement les options liées aux causes choisies
      const options = optionsQuestion(q, qcm.filtres.causes);
      qcm.filtres[q.cle] = qcm.filtres[q.cle].filter((v) => options.some((o) => o.id === v));
      zone.innerHTML = `<div class="${anim}">
        <h2>${q.titre}</h2><p class="aide">${q.aide}</p>
        <div class="options">${options.map((o) => `
          <button type="button" class="option" data-valeur="${o.id}" aria-pressed="${qcm.filtres[q.cle].includes(o.id)}">
            <span class="option-texte">${o.label}${o.detail ? `<small>${o.detail}</small>` : ""}</span>
            <span class="coche"><i data-lucide="check"></i></span>
          </button>`).join("")}
        </div></div>`;
      zone.querySelectorAll(".option").forEach((b) => b.addEventListener("click", () => {
        qcm.filtres[q.cle] = basculerChoix(qcm.filtres[q.cle], b.dataset.valeur, options, q.unique);
        zone.querySelectorAll(".option").forEach((x) => x.setAttribute("aria-pressed", qcm.filtres[q.cle].includes(x.dataset.valeur)));
        majSuivant();
      }));
    }
    $("#qcm-suivant").textContent = n === QUESTIONS.length - 1 ? "Valider" : "Suivant";
  }
  icones();
  majSuivant();
}

function etapeValide() {
  const n = qcm.etape;
  if (n === -1) return true;
  if (n === 0) return qcm.prenom.trim().length > 0;
  return qcm.filtres[QUESTIONS[n].cle].length > 0;
}
function majSuivant() {
  $("#qcm-suivant").disabled = !etapeValide();
}
function suivant() {
  if (qcm.ecran) return validerEcranCompte();
  // Après l'écran de bienvenue : choix Particulier / Association
  if (qcm.etape === -1 && !etat.compte) { sens = 1; qcm.ecran = "type"; afficherQCM(); return; }
  if (!etapeValide()) return;
  if (qcm.etape < QUESTIONS.length - 1) { sens = 1; qcm.etape++; afficherQCM(); return; }
  // Validation finale
  etat.connecte = true;
  etat.profil.prenom = qcm.prenom.trim().slice(0, 30);
  etat.filtres = qcm.filtres;
  sauver();
  // Particulier à sa première visite : proposer un compte (facultatif)
  if (qcm.proposerCompte && !etat.compte) { sens = 1; qcm.ecran = "compte"; afficherQCM(); return; }
  $("#onboarding").hidden = true;
  ouvrirSite();
  toast("Filtres enregistrés");
}
$("#qcm-suivant").addEventListener("click", suivant);
$("#qcm-precedent").addEventListener("click", () => {
  if (qcm.ecran) return retourEcranCompte();
  if (qcm.etape > 0) { sens = -1; qcm.etape--; afficherQCM(); }
  else if (qcm.etape === 0 && qcm.proposerCompte) { sens = -1; qcm.ecran = "type"; afficherQCM(); }
});

// Cases à cocher des filtres (réutilisées dans le récapitulatif et le profil)
const NOMS_FILTRES = { causes: "Causes", rythmes: "Rythme", dispos: "Disponibilités", zones: "Zone", missions: "Types de mission", publics: "Publics", cadres: "Cadre" };
// Mêmes groupes que les questions (sans le prénom) ; choix unique = boutons radio
const GROUPES = QUESTIONS.slice(1);
function casesFiltres(filtres, prefixe) {
  return GROUPES.map((g) => `
    <div class="recap-groupe">
      <h3>${NOMS_FILTRES[g.cle]}</h3>
      <div class="cases">${g.options.map((o) => `
        <label class="case"><input type="${g.unique ? "radio" : "checkbox"}" name="${prefixe}-${g.cle}" data-groupe="${g.cle}" value="${o.id}" ${filtres[g.cle].includes(o.id) ? "checked" : ""} id="${prefixe}-${g.cle}-${o.id}" /> ${o.label}</label>`).join("")}
      </div>
    </div>`).join("");
}
function brancherCases(racine, filtres, apres) {
  racine.querySelectorAll("input[data-groupe]").forEach((c) => c.addEventListener("change", () => {
    const g = GROUPES.find((x) => x.cle === c.dataset.groupe);
    filtres[g.cle] = basculerChoix(filtres[g.cle], c.value, g.options, g.unique);
    racine.querySelectorAll(`input[data-groupe="${g.cle}"]`).forEach((x) => (x.checked = filtres[g.cle].includes(x.value)));
    apres();
  }));
}

/* =========================================================
   2. NAVIGATION
   ========================================================= */
/* Pages séparées : en-tête fixe avec les onglets en haut, une seule page affichée à la fois.
   Les éléments en plus (en-tête, accueil, chiffres, « à la une », pied de page) sont créés ici
   pour ne pas toucher à index.html. */
// Sections affichées sur chaque page
const PAGES = {
  accueil: ["haut", "vue-engager"],
  calendrier: ["vue-calendrier"],
  carte: ["vue-carte"],
  profil: ["vue-profil"],
  organisateur: ["vue-organisateur"],
};
let pageActive = "accueil";
// Barre d'icônes en bas de l'écran sur téléphone (façon appli) : mêmes pages que les onglets du haut
// Ordre : Carte, Calendrier, S'engager (page d'accueil du site), Profil
const ONGLETS_APPLI = [
  { id: "carte", label: "Carte", icone: "map" },
  { id: "calendrier", label: "Calendrier", icone: "calendar-days" },
  { id: "accueil", label: "S'engager", icone: "hand-heart" },
  { id: "profil", label: "Profil", icone: "user-round" },
  { id: "organisateur", label: "Asso", icone: "megaphone" },
];
const SECTIONS = [
  { id: "carte", label: "Carte" },
  { id: "calendrier", label: "Calendrier" },
  { id: "accueil", label: "S'engager" },
  { id: "profil", label: "Profil" },
];
let siteConstruit = false;
function construireSite() {
  if (siteConstruit) return;
  siteConstruit = true;
  const app = $("#app");
  const main = $("main.contenu");

  const entete = document.createElement("header");
  entete.className = "entete";
  entete.innerHTML = `
    <div class="entete-ligne">
      <a href="#accueil" class="logo-mot entete-logo" data-aller="accueil"><img src="logo.svg" alt="" width="34" height="34" /> ${APP_NAME}</a>
      <nav class="entete-nav" id="entete-nav" aria-label="Pages">
        ${SECTIONS.map((s) => `<a href="#${s.id}" class="entete-lien" data-aller="${s.id}">${s.label}</a>`).join("")}
        <a href="#organisateur" class="entete-bouton" data-aller="organisateur">Espace association</a>
      </nav>
      <button type="button" class="entete-burger" id="entete-burger" aria-expanded="false" aria-controls="entete-nav" aria-label="Ouvrir le menu"><i data-lucide="menu"></i></button>
    </div>`;
  app.insertBefore(entete, app.firstChild);

  const barreAppli = document.createElement("nav");
  barreAppli.className = "barre-appli";
  barreAppli.setAttribute("aria-label", "Pages");
  barreAppli.innerHTML = ONGLETS_APPLI.map((o) =>
    `<a href="#${o.id}" class="barre-appli-lien" data-aller="${o.id}"><i data-lucide="${o.icone}"></i><span>${o.label}</span></a>`).join("");
  app.appendChild(barreAppli);
  barreAppli.addEventListener("click", (e) => {
    const lien = e.target.closest("a[data-aller]");
    if (!lien) return;
    e.preventDefault();
    allerA(lien.dataset.aller);
  });

  const heros = document.createElement("section");
  heros.id = "haut";
  heros.className = "section-heros";
  main.insertBefore(heros, main.firstChild);

  const engager = document.createElement("section");
  engager.id = "vue-engager";
  engager.className = "vue";
  main.insertBefore(engager, $("#vue-calendrier"));

  // Ordre : accueil, calendrier, carte, espace association, profil
  main.insertBefore($("#vue-organisateur"), $("#vue-profil"));

  const pied = document.createElement("footer");
  pied.className = "pied";
  pied.id = "pied";
  app.insertBefore(pied, $(".barre-bas"));

  // Clics sur les onglets et le logo de l'en-tête
  entete.addEventListener("click", (e) => {
    const lien = e.target.closest("a[data-aller]");
    if (!lien) return;
    e.preventDefault();
    allerA(lien.dataset.aller);
  });
  $("#entete-burger").addEventListener("click", () => basculerMenu());
  heros.addEventListener("click", (e) => {
    const o = e.target.closest("[data-ouvrir]");
    if (o) return ouvrirFiche(o.dataset.ouvrir);
    // La pastille « N événements à venir pour vous » ouvre le calendrier
    const p = e.target.closest("[data-aller-page]");
    if (p) allerA(p.dataset.allerPage);
  });
  window.addEventListener("scroll", () => entete.classList.toggle("defile", window.scrollY > 10), { passive: true });
}

function basculerMenu(ouvrir) {
  const entete = $(".entete");
  const ouvert = ouvrir ?? !entete.classList.contains("menu-ouvert");
  entete.classList.toggle("menu-ouvert", ouvert);
  const b = $("#entete-burger");
  b.setAttribute("aria-expanded", ouvert);
  b.setAttribute("aria-label", ouvert ? "Fermer le menu" : "Ouvrir le menu");
  b.innerHTML = `<i data-lucide="${ouvert ? "x" : "menu"}"></i>`;
  icones();
}

// Affiche le site (après le questionnaire ou au démarrage) et dessine toutes les sections
function ouvrirSite() {
  if ("scrollRestoration" in history) history.scrollRestoration = "manual"; // toujours repartir de l'accueil
  construireSite();
  $("#app").hidden = false;
  afficherHeros();
  afficherEngager();
  afficherCalendrier();
  afficherCarte();
  afficherChiffres();
  afficherOrganisateur();
  afficherProfil();
  afficherPied();
  allerA("accueil");
  if (!MOINS_ANIMATIONS) requestAnimationFrame(parallaxe);
  icones();
}

// Affiche une page (et masque les autres), puis remonte en haut
function allerA(page) {
  if (!PAGES[page]) return;
  if (page === "organisateur" && !estAssociation()) page = "profil";
  basculerMenu(false);
  pageActive = page;
  // En arrivant sur Profil, tous les blocs sont repliés (triangle vers le bas)
  if (page === "profil") {
    favorisOuverts = filtresOuverts = parametresOuverts = false;
    document.querySelectorAll("#profil-favoris-repli, #profil-filtres-repli, #profil-parametres-repli").forEach((d) => (d.open = false));
  }
  const visibles = new Set(PAGES[page]);
  Object.values(PAGES).flat().forEach((id) => (document.getElementById(id).hidden = !visibles.has(id)));
  document.querySelectorAll(".entete [data-aller], .barre-appli [data-aller]").forEach((a) => {
    const actif = a.dataset.aller === page;
    a.classList.toggle("actif", actif);
    if (actif) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  afficherPied();
  majAccesAsso();
  window.scrollTo({ top: 0, behavior: "instant" });
  // La carte doit recalculer sa taille quand elle redevient visible
  if (page === "carte" && carte) setTimeout(() => carte.invalidateSize(), 50);
}

// Redessine les sections qui dépendent des filtres ou des favoris
function rafraichir() {
  afficherHeros();
  afficherCalendrier();
  afficherChiffres();
  afficherProfil();
}
function rafraichirTout() {
  rafraichir();
  afficherCarte();
}

// L'ancien menu latéral et la barre du bas restent dans index.html mais sont masqués (voir style.css) :
// la navigation passe par les onglets de l'en-tête.

/* =========================================================
   3. ONGLET CALENDRIER
   ========================================================= */
const PAR_JOUR = 3;            // au-delà : bouton « Montrer plus »
const joursDeplies = new Set();
let jourActif = null;
let semaineDebut = null;       // lundi (AAAA-MM-JJ) de la semaine affichée dans la barre des jours
let moisDebut = null;          // 1er du mois (AAAA-MM-01) affiché quand on est dispo le week-end
let joursAvecEvenements = {};  // date -> événements qui correspondent aux filtres
const isoDe = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function lundiDe(iso) { const d = dateDe(iso); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return isoDe(d); }
function decalerJours(iso, n) { const d = dateDe(iso); d.setDate(d.getDate() + n); return isoDe(d); }
const premierDuMois = (iso) => iso.slice(0, 8) + "01";
function decalerMois(iso, n) { const d = dateDe(iso); return isoDe(new Date(d.getFullYear(), d.getMonth() + n, 1)); }
const voirMois = () => true; // calendrier toujours en vue mois (la vue semaine reste dans le code, inutilisée)

// Image de l'événement (photo publiée par la page source) ou, à défaut, pastille du thème
function vignette(ev, classe = "vignette") {
  const t = themeDe(ev.filtres.themes[0]);
  return `<span class="${classe}${ev.logo ? " est-logo" : ""}" style="--teinte:${t.couleur}"><i data-lucide="${t.icone}"></i>${ev.image
    ? `<img src="${echapper(ev.image)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()" />` : ""}</span>`;
}

function etiquettes(ev) {
  return `
    ${ev.filtres.themes.map((t) => `<span class="etiquette"><span class="point" style="background:${themeDe(t).couleur}"></span>${themeDe(t).label}</span>`).join("")}
    <span class="etiquette ${ev.prix === 0 ? "etiquette-gratuit" : ""}">${prixTexte(ev.prix)}</span>
    ${ev.recurrence ? `<span class="etiquette"><i data-lucide="repeat"></i> ${echapper(ev.recurrence)}</span>` : ev.filtres.type === "regulier" ? `<span class="etiquette">Régulier</span>` : ""}
    ${estAuteur(ev) ? `<span class="etiquette etiquette-ajout">Ajouté par vous</span>` : ""}`;
}
// Ligne courte du calendrier : heure + titre en gras ; le détail s'ouvre au clic (fiche)
function ligneEvenement(ev) {
  return `
    <button type="button" class="evenement" data-ouvrir="${ev.id}">
      ${vignette(ev)}
      <span class="evenement-corps">
        <span class="evenement-heure">${ev.heure ? heureTexte(ev.heure) + (ev.heureFin ? ` – ${heureTexte(ev.heureFin)}` : "") : "Horaire à confirmer"}</span>
        <span class="evenement-titre">${echapper(ev.titre)}</span>
      </span>
      ${etat.favoris.includes(ev.id) ? `<span class="evenement-coeur" aria-label="Favori"><i data-lucide="heart" fill="currentColor"></i></span>` : `<i data-lucide="chevron-right" class="chevron"></i>`}
    </button>`;
}

// Titre de la page (index.html dit « Calendrier » : on le remplace ici pour ne pas toucher au fichier)
$("#vue-calendrier .vue-entete h1").textContent = "Calendrier";
function afficherCalendrier() {
  const liste = evenementsVisibles();
  const parDate = {};
  liste.forEach((e) => (parDate[e.date] ||= []).push(e));
  const dates = Object.keys(parDate).sort();
  // Aucun jour ouvert au départ : le détail n'apparaît qu'au clic sur un jour
  if (jourActif && !dates.includes(jourActif)) jourActif = null;
  joursAvecEvenements = parDate;
  $("#calendrier-resume").textContent = liste.length
    ? `${liste.length} événement${liste.length > 1 ? "s" : ""} choisi${liste.length > 1 ? "s" : ""} selon vos réponses`
    : "";

  // Barre des jours : une semaine du lundi au dimanche (ou le mois entier si le week-end est coché)
  if (!semaineDebut) semaineDebut = lundiDe(jourActif || dates[0] || aujourdhuiISO());
  if (!moisDebut) moisDebut = premierDuMois(jourActif || dates[0] || aujourdhuiISO());
  dessinerBarreJours();
  $("#jours").hidden = !dates.length;

  // Sous le calendrier : seulement les événements du jour cliqué
  $("#calendrier-liste").innerHTML = !dates.length ? `
    <div class="vide">
      <p>Aucun événement à venir ne correspond à vos filtres. Vous pouvez les modifier dans l'onglet Profil.</p>
    </div>` : !jourActif ? "" : [jourActif].map((d) => {
    const evs = parDate[d];
    const deplie = joursDeplies.has(d);
    const montres = deplie ? evs : evs.slice(0, PAR_JOUR);
    return `
      <section class="jour" id="jour-${d}">
        <h2 class="jour-titre">${majuscule(formaterDate(d))} <span>${evs.length} événement${evs.length > 1 ? "s" : ""}</span></h2>
        <div class="jour-liste">
          ${montres.map(ligneEvenement).join("")}
          ${evs.length > PAR_JOUR ? `<button type="button" class="montrer-plus" data-jour="${d}" aria-expanded="${deplie}">
            ${deplie ? "Montrer moins" : `Montrer plus (${evs.length - PAR_JOUR})`} <i data-lucide="chevron-down"></i></button>` : ""}
        </div>
      </section>`;
  }).join("");
  icones();
}
$("#calendrier-liste").addEventListener("click", (e) => {
  const ouvrir = e.target.closest("[data-ouvrir]");
  if (ouvrir) return ouvrirFiche(ouvrir.dataset.ouvrir);
  const plus = e.target.closest("[data-jour]");
  if (plus) { const d = plus.dataset.jour; joursDeplies.has(d) ? joursDeplies.delete(d) : joursDeplies.add(d); afficherCalendrier(); }
});
const dessinerBarreJours = () => (voirMois() ? dessinerMois() : dessinerSemaine());

// Case d'un jour : en marron s'il y a un événement pour vous (cliquable), en beige sinon
function caseJour(d, aujourdhui, avecNom = true) {
  const date = dateDe(d);
  const nomJour = avecNom ? `<span>${date.toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", "")}</span>` : "";
  const evs = joursAvecEvenements[d];
  const ici = d === aujourdhui ? ' aria-current="date"' : "";
  if (!evs) {
    return `<span class="jour-puce jour-vide${d < aujourdhui ? " jour-passe" : ""}${estWeekend(d) ? " jour-weekend" : ""}"${ici}>
      ${nomJour}<strong>${date.getDate()}</strong><span class="jour-points"></span></span>`;
  }
  return `<button type="button" class="jour-puce jour-plein" data-aller-jour="${d}" aria-pressed="${d === jourActif}"
      aria-label="${majuscule(formaterDate(d))} : ${evs.length} événement${evs.length > 1 ? "s" : ""} pour vous"${ici}>
      ${nomJour}<strong>${date.getDate()}</strong>
      <span class="jour-points">${evs.slice(0, 3).map(() => "<i></i>").join("")}</span>
    </button>`;
}

// Mois entier (week-end coché) : grille du lundi au dimanche, flèches pour changer de mois
function dessinerMois() {
  const aujourdhui = aujourdhuiISO();
  const dates = Object.keys(joursAvecEvenements).sort();
  const premier = premierDuMois(aujourdhui);
  const dernier = dates.length ? premierDuMois(dates[dates.length - 1]) : premier;
  if (moisDebut < premier) moisDebut = premier;
  if (moisDebut > dernier) moisDebut = dernier;
  const d0 = dateDe(moisDebut);
  const nbJours = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate();
  const decalage = (d0.getDay() + 6) % 7; // cases vides avant le 1er (lundi = 0)
  const jours = Array.from({ length: nbJours }, (_, i) => decalerJours(moisDebut, i));
  const titre = majuscule(d0.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }));
  $("#jours").classList.add("est-mois");
  // Dispo seulement le week-end : les jours de semaine sont plus pâles
  $("#jours").classList.toggle("weekend-seul", !(etat.filtres.dispos || []).some((d) => d !== "weekend"));
  $("#jours").innerHTML = `
    <div class="semaine-entete">
      <button type="button" class="semaine-fleche" data-mois="-1" aria-label="Mois précédent" ${moisDebut <= premier ? "disabled" : ""}><i data-lucide="chevron-left"></i></button>
      <span class="semaine-titre">${titre}</span>
      <button type="button" class="semaine-fleche" data-mois="1" aria-label="Mois suivant" ${moisDebut >= dernier ? "disabled" : ""}><i data-lucide="chevron-right"></i></button>
    </div>
    <div class="mois-noms" aria-hidden="true">${["L", "M", "M", "J", "V", "S", "D"].map((n, i) => `<span${i > 4 ? ' class="nom-weekend"' : ""}>${n}</span>`).join("")}</div>
    <div class="semaine-jours mois-jours">${'<span class="mois-blanc"></span>'.repeat(decalage)}${jours.map((d) => caseJour(d, aujourdhui, false)).join("")}</div>`;
  icones();
}

// Semaine affichée : en marron les jours où il y a un événement pour vous, en beige les autres (non cliquables)
function dessinerSemaine() {
  $("#jours").classList.remove("est-mois");
  const aujourdhui = aujourdhuiISO();
  const dates = Object.keys(joursAvecEvenements).sort();
  const premiere = lundiDe(aujourdhui);
  const derniere = dates.length ? lundiDe(dates[dates.length - 1]) : premiere;
  if (semaineDebut < premiere) semaineDebut = premiere;
  if (semaineDebut > derniere) semaineDebut = derniere;
  const jours = Array.from({ length: 7 }, (_, i) => decalerJours(semaineDebut, i));
  const debut = dateDe(jours[0]);
  const fin = dateDe(jours[6]);
  const mois = (d) => d.toLocaleDateString("fr-FR", { month: "long" });
  const titre = debut.getMonth() === fin.getMonth()
    ? `${debut.getDate()} au ${fin.getDate()} ${mois(fin)}`
    : `${debut.getDate()} ${mois(debut)} au ${fin.getDate()} ${mois(fin)}`;
  $("#jours").innerHTML = `
    <div class="semaine-entete">
      <button type="button" class="semaine-fleche" data-semaine="-1" aria-label="Semaine précédente" ${semaineDebut <= premiere ? "disabled" : ""}><i data-lucide="chevron-left"></i></button>
      <span class="semaine-titre">Semaine du ${titre}</span>
      <button type="button" class="semaine-fleche" data-semaine="1" aria-label="Semaine suivante" ${semaineDebut >= derniere ? "disabled" : ""}><i data-lucide="chevron-right"></i></button>
    </div>
    <div class="semaine-jours">${jours.map((d) => caseJour(d, aujourdhui)).join("")}</div>`;
  icones();
}

$("#jours").addEventListener("click", (e) => {
  const fleche = e.target.closest("[data-semaine]");
  if (fleche) {
    semaineDebut = decalerJours(semaineDebut, 7 * Number(fleche.dataset.semaine));
    dessinerSemaine();
    return;
  }
  const flecheMois = e.target.closest("[data-mois]");
  if (flecheMois) {
    moisDebut = decalerMois(moisDebut, Number(flecheMois.dataset.mois));
    dessinerMois();
    return;
  }
  const b = e.target.closest("[data-aller-jour]");
  if (!b) return;
  // Clic sur un jour : on affiche son détail ; re-clic sur le même jour : on referme
  jourActif = b.dataset.allerJour === jourActif ? null : b.dataset.allerJour;
  afficherCalendrier();
  const cible = jourActif && document.getElementById(`jour-${jourActif}`);
  if (!cible) return;
  // Si le détail est caché sous le bas de l'écran (ou sous la barre du bas sur téléphone), on le fait remonter
  const bas = window.innerHeight - ($(".barre-appli")?.getBoundingClientRect().height || 0);
  if (cible.getBoundingClientRect().top > bas - 160) {
    const barre = $("#jours").classList.contains("est-mois") ? 0 : $("#jours").getBoundingClientRect().height;
    const haut = barre + $(".entete").getBoundingClientRect().height + 16;
    window.scrollTo({ top: cible.getBoundingClientRect().top + window.scrollY - haut, behavior: "smooth" });
  }
});

/* =========================================================
   4. ONGLET CARTE (Leaflet + OpenStreetMap)
   ========================================================= */
let carte = null;
let calqueMarqueurs = null;
let carteTheme = null;      // filtre rapide par thème (null = tous)
let carteActif = null;      // événement affiché dans l'aperçu
const marqueurs = {};

function iconeMarqueur(ev, actif) {
  const t = themeDe(ev.filtres.themes[0]);
  return L.divIcon({
    className: "",
    html: `<div class="marqueur${actif ? " actif" : ""}" style="--teinte:${t.couleur}"><i data-lucide="${t.icone}"></i></div>`,
    iconSize: [36, 36], iconAnchor: [18, 18],
  });
}

function afficherCarte(recadrer = true) {
  const visibles = evenementsVisibles();
  const themesPresents = THEMES.filter((t) => visibles.some((e) => e.filtres.themes.includes(t.id)));
  if (carteTheme && !themesPresents.some((t) => t.id === carteTheme)) carteTheme = null;
  const liste = carteTheme ? visibles.filter((e) => e.filtres.themes.includes(carteTheme)) : visibles;
  $("#carte-resume").textContent = `${liste.length} événement${liste.length > 1 ? "s" : ""} sur la carte`;

  // Filtres rapides par thème
  $("#carte-filtres").innerHTML = themesPresents.length > 1 ? `
    <button type="button" class="puce${carteTheme ? "" : " active"}" data-theme="">Tous</button>
    ${themesPresents.map((t) => `<button type="button" class="puce${carteTheme === t.id ? " active" : ""}" data-theme="${t.id}">
      <span class="point" style="background:${t.couleur}"></span>${t.label}</button>`).join("")}` : "";

  if (typeof L === "undefined") {
    $("#carte").innerHTML = `<div class="vide"><p>La carte n'a pas pu se charger (connexion Internet nécessaire).</p></div>`;
    icones();
    return;
  }
  if (!carte) {
    carte = L.map("carte", { zoomControl: false, attributionControl: true }).setView([50.6292, 3.0573], 13);
    L.control.zoom({ position: "topright" }).addTo(carte);
    // Fond Esri World Street Map (sans clé), adouci en CSS pour un rendu sobre.
    // Quand le site est ouvert en double-cliquant sur index.html (file://), le navigateur n'envoie
    // pas de Referer : tile.openstreetmap.org répond 403 et CARTO affiche « API key required ».
    // Si le site est un jour hébergé en https, on peut revenir aux tuiles OpenStreetMap.
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", {
      maxZoom: 19,
      attribution: 'Tiles &copy; <a href="https://www.esri.com/">Esri</a> &mdash; Esri, HERE, Garmin, OpenStreetMap contributors',
    }).addTo(carte);
    calqueMarqueurs = L.layerGroup().addTo(carte);
    carte.on("click", () => fermerApercu());
  }
  calqueMarqueurs.clearLayers();
  Object.keys(marqueurs).forEach((k) => delete marqueurs[k]);
  liste.forEach((ev) => {
    marqueurs[ev.id] = L.marker([ev.lat, ev.lng], { icon: iconeMarqueur(ev, ev.id === carteActif), title: ev.titre, keyboard: true })
      .on("click", () => ouvrirApercu(ev.id))
      .addTo(calqueMarqueurs);
  });
  if (carteActif && !marqueurs[carteActif]) fermerApercu();
  setTimeout(() => {
    carte.invalidateSize();
    if (recadrer && liste.length) carte.fitBounds(L.latLngBounds(liste.map((e) => [e.lat, e.lng])), { padding: [60, 60], maxZoom: 14 });
    icones();
  }, 50);
  icones();
}

// Aperçu en bas de la carte au clic sur un marqueur
function ouvrirApercu(id) {
  const ev = trouverEvenement(id);
  if (!ev) return;
  const ancien = carteActif;
  carteActif = id;
  [ancien, id].forEach((k) => { const m = marqueurs[k]; if (m) m.setIcon(iconeMarqueur(trouverEvenement(k), k === id)); });
  carte.panTo([ev.lat, ev.lng], { animate: true });
  const a = $("#carte-apercu");
  a.innerHTML = `
    <button type="button" class="apercu" data-ouvrir="${ev.id}">
      ${vignette(ev, "apercu-image")}
      <span class="apercu-corps">
        <span class="evenement-heure">${formaterDate(ev.date, { weekday: "short", day: "numeric", month: "short" })}${ev.heure ? ` · ${heureTexte(ev.heure)}` : ""}</span>
        <span class="evenement-titre">${echapper(ev.titre)}</span>
        <span class="evenement-asso">${echapper(ev.quartier)} · ${prixTexte(ev.prix)}</span>
        <span class="apercu-lien">Voir la fiche <i data-lucide="chevron-right"></i></span>
      </span>
    </button>
    <button type="button" class="apercu-fermer" data-fermer-apercu aria-label="Fermer l'aperçu"><i data-lucide="x"></i></button>`;
  a.hidden = false;
  icones();
}
function fermerApercu() {
  const ancien = carteActif;
  carteActif = null;
  $("#carte-apercu").hidden = true;
  const m = marqueurs[ancien];
  if (m) { m.setIcon(iconeMarqueur(trouverEvenement(ancien), false)); icones(); }
}
$("#carte-cadre").addEventListener("click", (e) => {
  const b = e.target.closest("[data-ouvrir]");
  if (b) return ouvrirFiche(b.dataset.ouvrir);
  if (e.target.closest("[data-fermer-apercu]")) return fermerApercu();
});
$("#carte-filtres").addEventListener("click", (e) => {
  const b = e.target.closest("[data-theme]");
  if (!b) return;
  carteTheme = b.dataset.theme || null;
  fermerApercu();
  afficherCarte();
});

/* =========================================================
   5. FICHE ÉVÉNEMENT (fenêtre modale)
   ========================================================= */
let elementAvantModale = null;
function ouvrirFiche(id) {
  const ev = trouverEvenement(id);
  if (!ev) return;
  elementAvantModale = document.activeElement;
  const favori = etat.favoris.includes(ev.id);
  const horaire = ev.heure ? ` · ${heureTexte(ev.heure)}${ev.heureFin ? ` – ${heureTexte(ev.heureFin)}` : ""}` : " · horaire à confirmer";
  $("#modale-contenu").innerHTML = `
    ${ev.image ? `<figure class="modale-photo${ev.logo ? " est-logo" : ""}">
        <img src="${echapper(ev.image)}" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.remove()" />
        ${ev.credit ? `<figcaption>${ev.logo ? "Logo" : "Image"} : ${echapper(ev.credit)}</figcaption>` : ""}
      </figure>` : ""}
    <div class="evenement-meta">${etiquettes(ev)}</div>
    <h2 id="modale-titre">${echapper(ev.titre)}</h2>
    <p class="asso">${echapper(ev.asso)}</p>
    <p class="description">${echapper(ev.description)}</p>
    <ul class="infos">
      <li><i data-lucide="calendar-days"></i><span><strong>${formaterDate(ev.date)}</strong>${horaire}</span></li>
      <li><i data-lucide="map-pin"></i><span>${echapper(ev.lieu)}${ev.quartier ? ` (${echapper(ev.quartier)})` : ""}</span></li>
      <li><i data-lucide="ticket"></i><span>${prixTexte(ev.prix)}</span></li>
    </ul>
    <div class="modale-actions">
      ${lienSur(ev.lien) ? `<a class="bouton bouton-principal" href="${echapper(ev.lien)}" target="_blank" rel="noopener noreferrer">S'inscrire sur le site officiel</a>` : ""}
      <button type="button" class="bouton bouton-secondaire" id="bouton-favori" aria-pressed="${favori}">
        <i data-lucide="heart" ${favori ? 'fill="currentColor"' : ""} style="color:var(--accent)"></i> ${favori ? "Retirer des favoris" : "Ajouter aux favoris"}
      </button>
    </div>
    ${ev.source ? `<p class="source">Source : <a href="${echapper(ev.source)}" target="_blank" rel="noopener noreferrer">${echapper(new URL(ev.source).hostname.replace(/^www\./, ""))}</a>. Vérifiez sur le site officiel avant de vous déplacer.</p>` : ""}
    ${ev.base ? `<p class="source">Événement publié par une association depuis l'espace association.</p>` : ""}
    ${peutSupprimer(ev) ? `<div class="modale-actions"><button type="button" class="bouton bouton-secondaire" id="supprimer-fiche"><i data-lucide="trash-2"></i> Supprimer${estAuteur(ev) ? "" : " (administrateur)"}</button></div>` : ""}`;
  $("#bouton-favori").addEventListener("click", () => { basculerFavori(ev.id); ouvrirFiche(ev.id); });
  $("#supprimer-fiche")?.addEventListener("click", (e) => supprimerEvenementBase(ev, e.currentTarget));
  $("#modale").hidden = false;
  document.body.style.overflow = "hidden";
  icones();
  $(".modale-boite").focus();
}
function fermerFiche() {
  if ($("#modale").hidden) return;
  $("#modale").hidden = true;
  document.body.style.overflow = "";
  elementAvantModale?.focus?.();
  rafraichir();
}
$("#modale").addEventListener("click", (e) => { if (e.target.closest("[data-fermer]")) fermerFiche(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") fermerFiche(); });

function basculerFavori(id) {
  const ajoute = !etat.favoris.includes(id);
  etat.favoris = ajoute ? [...etat.favoris, id] : etat.favoris.filter((x) => x !== id);
  sauver();
  toast(ajoute ? "Ajouté aux favoris" : "Retiré des favoris");
}

/* =========================================================
   6. ONGLET PROFIL & PARAMÈTRES
   ========================================================= */
let confirmerDeconnexion = false;
/* =========================================================
   ANIMATIONS (inspirées des modèles Wix) :
   apparition au défilement, compteurs, parallaxe des photos, diaporama de l'accueil.
   Désactivées si l'appareil demande moins d'animations.
   ========================================================= */
const MOINS_ANIMATIONS = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
let diapoActive = 0;
setInterval(() => {
  const d = document.querySelectorAll("#haut .heros-diapo");
  if (d.length < 2 || MOINS_ANIMATIONS || document.hidden) return;
  diapoActive = (diapoActive + 1) % d.length;
  d.forEach((x, i) => x.classList.toggle("actif", i === diapoActive));
}, 5000);

// Quel effet pour quels éléments (fondu + zoom, glissement, rideau, montée, volets)
const ANIMATIONS = [
  [".heros-texte, .heros-bouton, .heros-photo", "zoom"],
  [".vue-entete", "glisse"],
  [".damier-photo, .damier-texte, .une-photo", "rideau"],
  [".chiffre", "barre"],
  [".grand-chiffre, .une-carte, .jour, .carte-cadre, #organisateur-contenu > *, #profil-contenu > *, .pied-bloc, .engager-action", "monte"],
  [".pied-photo", "volets"],
];
const dejaVus = new Set(); // pour ne pas rejouer l'animation quand une section est redessinée
const cleAnim = (el) => {
  const parent = el.closest("[id]");
  return `${parent?.id}|${el.className}|${[...el.parentNode.children].indexOf(el)}`;
};
const observateurAnim = !MOINS_ANIMATIONS && "IntersectionObserver" in window && new IntersectionObserver((entrees) => {
  entrees.forEach((en) => {
    if (!en.isIntersecting) return;
    observateurAnim.unobserve(en.target);
    en.target.classList.add("vu");
    dejaVus.add(en.target.dataset.cle);
    en.target.querySelectorAll(".damier-chiffre, .grand-chiffre strong, .chiffre strong").forEach(compter);
    if (en.target.matches(".chiffre")) compter(en.target.querySelector("strong"));
  });
}, { rootMargin: "0px 0px -12% 0px" });

function marquerAnimations() {
  if (!observateurAnim) return;
  ANIMATIONS.forEach(([selecteur, effet]) => {
    document.querySelectorAll(`#app ${selecteur.split(", ").join(", #app ")}`).forEach((el) => {
      if (el.dataset.anim) return;
      el.dataset.anim = effet;
      el.dataset.cle = cleAnim(el);
      if (dejaVus.has(el.dataset.cle)) { el.classList.add("vu", "sans-transition"); return; }
      // léger décalage entre éléments voisins (effet « en cascade »)
      const rang = [...el.parentNode.children].filter((x) => x.matches(selecteur)).indexOf(el);
      el.style.setProperty("--delai", `${Math.min(rang, 4) * 120}ms`);
      observateurAnim.observe(el);
    });
  });
}
// Marque automatiquement les éléments ajoutés à chaque fois qu'une section est redessinée
let marquagePrevu = false;
new MutationObserver(() => {
  if (marquagePrevu) return;
  marquagePrevu = true;
  setTimeout(() => { marquagePrevu = false; marquerAnimations(); }, 0);
}).observe($("#app"), { childList: true, subtree: true });

// Compteur qui monte de 0 jusqu'au chiffre affiché (garde les espaces et le « % »)
function compter(el) {
  if (!el || el.dataset.compte) return;
  el.dataset.compte = "1";
  const texte = el.textContent.trim();
  const cible = Number(texte.replace(/[^\d]/g, ""));
  if (!cible) return;
  const suffixe = texte.includes("%") ? " %" : "";
  const debut = performance.now();
  const duree = 1600;
  const etape = (t) => {
    const p = Math.min((t - debut) / duree, 1);
    const v = Math.round(cible * (1 - Math.pow(1 - p, 3)));
    el.textContent = v.toLocaleString("fr-FR").replace(/ /g, " ") + suffixe;
    if (p < 1) requestAnimationFrame(etape);
    else el.textContent = texte;
  };
  requestAnimationFrame(etape);
}

// Parallaxe : les photos glissent un peu moins vite que la page
let parallaxePrevue = false;
function parallaxe() {
  parallaxePrevue = false;
  const h = window.innerHeight;
  document.querySelectorAll("#app .damier-photo img, #app .pied-photo img").forEach((img) => {
    const r = img.parentNode.getBoundingClientRect();
    if (r.bottom < 0 || r.top > h) return;
    const p = (r.top + r.height / 2 - h / 2) / h; // -1 (en haut) à 1 (en bas)
    img.style.transform = `translateY(${(p * -20).toFixed(1)}px) scale(1.07)`;
  });
}
if (!MOINS_ANIMATIONS) {
  window.addEventListener("scroll", () => { if (!parallaxePrevue) { parallaxePrevue = true; requestAnimationFrame(parallaxe); } }, { passive: true });
  window.addEventListener("resize", parallaxe);
}

/* Photos haute définition publiées par de petites associations du Nord sur leur propre site
   (au moins 2 000 px de large, nettes même sur écran Retina). « cadre » = point de la photo à garder visible au recadrage. */
const PHOTOS = {
  galette: { src: "https://www.lepartenariat.org/wp-content/uploads/2026/03/Galette-scaled.jpg", legende: "Les bénévoles du Partenariat (Lille) à la galette des rois", credit: "Le Partenariat", cadre: "50% 50%" },
  plantationLille: { src: "https://planteurs-volontaires.com/wp-content/uploads/2026/01/20250215_Lille-scaled.jpg", legende: "Plantation d'arbres dans un parc de Lille avec les Planteurs Volontaires", credit: "Planteurs Volontaires", cadre: "50% 60%" },
  jardin: { src: "https://www.les-saprophytes.org/wp-content/uploads/2024/09/IMG_1907.jpg", legende: "Construction d'un jardin partagé avec les habitants, Les Saprophytes (métropole lilloise)", credit: "Les Saprophytes", cadre: "50% 65%" },
  haie: { src: "https://planteurs-volontaires.com/wp-content/uploads/2025/11/DSC03518-scaled.jpg", legende: "Plantation d'une haie dans le Nord avec les Planteurs Volontaires", credit: "Planteurs Volontaires", cadre: "60% 50%" },
  stands: { src: "https://www.lepartenariat.org/wp-content/uploads/2026/07/Animations-et-presentation-des-projets-scaled.jpeg", legende: "Présentation des projets solidaires au Partenariat (Lille)", credit: "Le Partenariat", cadre: "50% 50%" },
  atelier: { src: "https://www.lianescooperation.org/wp-content/uploads/sites/9/2026/11/IMG_9589-scaled.jpg", legende: "Atelier collectif chez Lianes Coopération (Lille)", credit: "Lianes Coopération", cadre: "50% 40%" },
  reparation: { src: "https://astuce-roubaix.fr/wp-content/uploads/2024/02/home-carousel-repair-cafe-roubaix.jpg", legende: "Repair café de l'association ASTUCE à Roubaix", credit: "ASTUCE Roubaix", cadre: "50% 50%" },
  velo: { src: "https://droitauvelo.org/IMG/jpg/illu_site_01.jpg", legende: "Vélo-école pour adultes de l'ADAV – Droit au vélo (Lille)", credit: "ADAV – Droit au vélo", cadre: "50% 60%" },
  gaia: { src: "https://www.lepartenariat.org/wp-content/uploads/2026/07/IMG_6612-scaled.jpeg", legende: "Visite du village sénégalais reconstitué au Centre Gaïa du Partenariat (Lille)", credit: "Le Partenariat", cadre: "50% 55%" },
  maraude: { src: "https://humanitaide.fr/wp-content/uploads/2020/10/IMG_5569-scaled.jpg", legende: "Maraude des bénévoles d'Humanit'Aide (métropole lilloise)", credit: "Humanit'Aide", cadre: "50% 60%" },
  tonte: { src: "https://insersol.fr/wp-content/uploads/2026/11/amenagement-entretien-espaces-verts-tonte-autoportee-insersol-scaled.webp", legende: "Entretien d'espaces verts avec Insersol (Lille)", credit: "Insersol", cadre: "70% 40%" },
  espacesVerts: { src: "https://insersol.fr/wp-content/uploads/2026/11/aci-insersol-entretien-espaces-verts-hestia-2025-scaled.webp", legende: "Chantier d'espaces verts d'Insersol dans une résidence de la métropole", credit: "Insersol", cadre: "40% 60%" },
};
// Photo du pied de page : une différente sur chaque page (jamais déjà utilisée ailleurs)
const PIED_PHOTOS = { accueil: "velo", calendrier: "gaia", carte: "maraude", profil: "tonte", organisateur: "espacesVerts" };
// Image cadrée (le cadrage est porté par la balise, la parallaxe ne touche que le déplacement)
const imgPhoto = (ph, chargement = "lazy") =>
  `<img src="${ph.src}" alt="${echapper(ph.legende)}" loading="${chargement}" referrerpolicy="no-referrer" style="object-position:${ph.cadre}" onerror="this.remove()" />`;

// Accueil : gros titre sur bloc jaune, bouton marron, grande photo avec pastille
function afficherHeros() {
  const n = evenementsVisibles().length;
  // Diaporama : photos nettes de bénévoles (les affiches des événements seraient floues ou coupées)
  const diapos = [PHOTOS.galette, PHOTOS.plantationLille, PHOTOS.jardin];
  $("#haut").innerHTML = `
    <div class="heros heros-site">
      <div class="heros-texte">
        <span class="heros-salut">Bonjour ${echapper(etat.profil.prenom)}</span>
        <h1>Agir près de chez soi.</h1>
        <p>Les événements associatifs de Lille et de la métropole, triés selon vos envies.</p>
      </div>
      <figure class="heros-photo">
        ${diapos.map((v, i) => `<div class="heros-diapo${i === diapoActive % diapos.length ? " actif" : ""}">
          ${imgPhoto(v, i === 0 ? "eager" : "lazy")}
          ${v.ev ? `<button type="button" class="heros-credit" data-ouvrir="${v.ev}">${echapper(v.legende)} · Photo : ${echapper(v.credit)}</button>`
            : `<span class="heros-credit">${echapper(v.legende)} · Photo : ${echapper(v.credit)}</span>`}
        </div>`).join("")}
        <button type="button" class="heros-pastille" data-aller-page="calendrier" aria-label="Voir mes ${n} événement${n > 1 ? "s" : ""} à venir dans le calendrier"><strong>${n} événement${n > 1 ? "s" : ""}</strong><span>à venir pour vous</span></button>
      </figure>
    </div>`;
}

/* Pourquoi s'engager : chiffres réels d'associations caritatives présentes à Lille, à côté
   de photos publiées par ces associations. Chaque chiffre renvoie à sa source officielle. */
const SOURCES = {
  orva: { nom: "Observatoire régional de la vie associative (ORVA) Hauts-de-France, enquête engagement bénévole 2022, présentée aux Rencontres de la vie associative d'Amiens (26 novembre 2022)", lien: "https://www.maam.fr/assets/uploads/medias/outil/outil-1402-1674557759.pdf" },
  rs: { nom: "Recherches & Solidarités, La France bénévole 2025 (bénévoles des Restos du Cœur, de la Croix-Rouge, du CCFD-Terre Solidaire et des Petits Frères des Pauvres)", lien: "https://recherches-solidarites.org/wp-content/uploads/2025/05/La-France-benevole-26-05-2025.pdf" },
};
const ENGAGER = [
  { photo: PHOTOS.haie, chiffre: "71 %", titre: "des associations de la région ont du mal à recruter des bénévoles de terrain",
    texte: "Le premier frein cité, c'est le temps. Une heure, une seule fois, c'est déjà une vraie aide.", source: "orva" },
  { photo: PHOTOS.stands, chiffre: "69 %", titre: "des bénévoles solidaires citent d'abord le contact et les échanges",
    texte: "Venir une seule fois, c'est déjà rencontrer du monde : la moitié parle aussi de convivialité.", source: "rs" },
  { photo: PHOTOS.atelier, chiffre: "74 %", titre: "peinent à trouver des bénévoles pour les responsabilités : présidence, trésorerie, secrétariat",
    texte: "Les freins cités : le temps passé à l'administratif, la peur des responsabilités et le manque de formation.", source: "orva" },
  { photo: PHOTOS.reparation, chiffre: "85 %", titre: "s'engagent pour être utiles et agir pour les autres",
    texte: "Et 62 % citent « être efficace et utile » parmi leurs principales satisfactions.", source: "rs" },
];
const ENGAGER_CHIFFRES = [
  { chiffre: "79 %", texte: "des associations de la région associent d'abord le bénévolat au mot « engagement »", source: "orva" },
  { chiffre: "72 %", texte: "y associent la convivialité : on s'engage aussi pour rencontrer du monde", source: "orva" },
  { chiffre: "55 %", texte: "des associations jugent que mieux se faire connaître est le levier le plus efficace pour trouver des bénévoles", source: "orva" },
];
// Petit bouton « i » entouré à côté d'un chiffre : la source s'affiche dans une bulle au survol ou au toucher
let numeroSource = 0;
const infoSource = (cle) => {
  const id = `source-${++numeroSource}`;
  return `<span class="info-source">
    <button type="button" class="info-bouton" aria-label="Voir la source" aria-expanded="false" aria-controls="${id}"><i data-lucide="info"></i></button>
    <span class="info-bulle" id="${id}" role="tooltip">Source : ${echapper(SOURCES[cle].nom)}
      <a href="${SOURCES[cle].lien}" target="_blank" rel="noopener noreferrer">Voir le document</a></span>
  </span>`;
};
// Au toucher (téléphone) : ouvre ou ferme la bulle ; un toucher ailleurs la ferme
function fermerBulles(sauf) {
  document.querySelectorAll(".info-source.ouvert").forEach((el) => {
    if (el === sauf) return;
    el.classList.remove("ouvert");
    el.querySelector(".info-bouton").setAttribute("aria-expanded", "false");
  });
}
document.addEventListener("click", (e) => {
  const bouton = e.target.closest(".info-bouton");
  if (!bouton) { if (!e.target.closest(".info-bulle")) fermerBulles(); return; }
  const info = bouton.parentNode;
  const ouvert = !info.classList.contains("ouvert");
  fermerBulles(info);
  info.classList.toggle("ouvert", ouvert);
  bouton.setAttribute("aria-expanded", ouvert);
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") fermerBulles(); });

function afficherEngager() {
  $("#vue-engager").innerHTML = `
    <header class="vue-entete engager-entete">
      <p class="surtitre">Pourquoi s'engager</p>
      <h1>Une fois ou chaque semaine, ça change tout.</h1>
      <p class="sous-titre">Ce que disent les associations des Hauts-de-France et leurs bénévoles.</p>
    </header>
    <div class="damier">${ENGAGER.map((b, i) => {
      const photo = `<figure class="damier-photo">
          ${imgPhoto(b.photo)}
          <figcaption>${echapper(b.photo.legende)} · Photo : ${echapper(b.photo.credit)}</figcaption>
        </figure>`;
      const texte = `<div class="damier-texte damier-${i % 2 ? "jaune" : "beurre"}">
          <div class="chiffre-ligne"><strong class="damier-chiffre">${b.chiffre}</strong>${infoSource(b.source)}</div>
          <h2>${b.titre}</h2>
          <p>${b.texte}</p>
        </div>`;
      return `<div class="damier-ligne${i % 2 ? " inverse" : ""}">${photo}${texte}</div>`;
    }).join("")}</div>
    <div class="grands-chiffres">${ENGAGER_CHIFFRES.map((c) => `
      <div class="grand-chiffre"><div class="chiffre-ligne"><strong>${c.chiffre}</strong>${infoSource(c.source)}</div><p>${c.texte}</p></div>`).join("")}
    </div>`;
  icones();
}

// En chiffres : blocs de hauteurs différentes
function afficherChiffres() {
  const visibles = evenementsVisibles();
  const assos = new Set(visibles.map((e) => e.asso)).size;
  const gratuits = visibles.filter((e) => e.prix === 0).length;
  const pluriel = (n, un, plusieurs) => (n > 1 ? plusieurs : un);
  const blocs = [
    { n: visibles.length, texte: pluriel(visibles.length, "événement à venir pour vous", "événements à venir pour vous"), classe: "chiffre-jaune" },
    { n: assos, texte: pluriel(assos, "association", "associations"), classe: "chiffre-latte" },
    { n: gratuits, texte: pluriel(gratuits, "gratuit", "gratuits"), classe: "chiffre-brun" },
    { n: etat.favoris.length, texte: pluriel(etat.favoris.length, "favori", "favoris"), classe: "chiffre-beurre" },
  ];
  // « Votre sélection » en version compacte, au-dessus du calendrier (créée ici pour ne pas toucher à index.html)
  let compact = $("#calendrier-chiffres");
  if (!compact) {
    compact = document.createElement("div");
    compact.id = "calendrier-chiffres";
    compact.className = "chiffres-compacts";
    compact.setAttribute("aria-label", "Votre sélection en chiffres");
    $("#jours").before(compact);
  }
  const courts = [
    pluriel(visibles.length, "événement", "événements"), pluriel(assos, "association", "associations"),
    pluriel(gratuits, "gratuit", "gratuits"), pluriel(etat.favoris.length, "favori", "favoris"),
  ];
  compact.innerHTML = blocs.map((b, i) => `<div class="chiffre-mini ${b.classe}"><strong>${b.n}</strong><span>${courts[i]}</span></div>`).join("");
}

// Bas de page : grande photo puis pied marron
function afficherPied() {
  const ph = PHOTOS[PIED_PHOTOS[pageActive]] || PHOTOS.velo;
  $("#pied").innerHTML = `
    <figure class="pied-photo">${imgPhoto(ph)}<figcaption>${ph.legende} · Photo : ${ph.credit}</figcaption></figure>
    <div class="pied-bloc">
      <div class="pied-haut">
        <span class="pied-logo"><img src="logo.svg" alt="" width="52" height="52" /> ${APP_NAME}</span>
      </div>
      <div class="pied-colonnes">
        <div><strong>Sources</strong><span>Sites officiels des associations et de la Ville de Lille</span></div>
        <div><strong>Vos données</strong><span>${etat.compte ? "Enregistrées dans votre compte" : "Enregistrées sur cet appareil uniquement"}</span></div>
      </div>
      <p class="pied-mention">© 2026 ${APP_NAME} · Lille et métropole</p>
    </div>`;
}
const nbAVenir = () => { const n = evenementsVisibles().length; return `${n} événement${n > 1 ? "s" : ""} à venir pour vous`; };
// Photo de profil : enregistrée sur l'appareil (réduite en carré de 256 px), jamais envoyée en ligne
const photoValide = (src) => typeof src === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(src);
const contenuAvatar = (p, initiales) => photoValide(p.photo)
  ? `<img src="${p.photo}" alt="Photo de profil" />`
  : echapper(initiales) || '<i data-lucide="user-round"></i>';
function reduirePhoto(fichier) {
  return new Promise((ok, ko) => {
    const url = URL.createObjectURL(fichier);
    const img = new Image();
    img.onload = () => {
      const cote = 256, c = document.createElement("canvas");
      c.width = c.height = cote;
      const min = Math.min(img.naturalWidth, img.naturalHeight); // recadrage carré au centre
      c.getContext("2d").drawImage(img, (img.naturalWidth - min) / 2, (img.naturalHeight - min) / 2, min, min, 0, 0, cote, cote);
      URL.revokeObjectURL(url);
      ok(c.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); ko(new Error("image illisible")); };
    img.src = url;
  });
}

// Filtres du profil repliés par défaut ; un clic sur « Mes filtres » les ouvre ou les referme
let filtresOuverts = false;
let parametresOuverts = false; // « Paramètres » replié de la même façon
let favorisOuverts = false;     // « Mes favoris » replié au départ, s'ouvre avec le triangle
function afficherProfil() {
  const p = etat.profil;
  const favoris = etat.favoris.map(trouverEvenement).filter(Boolean)
    .sort((a, b) => a.date.localeCompare(b.date));
  const initiales = p.prenom.trim().split(/\s+/).map((m) => m[0]).join("").slice(0, 2).toUpperCase();

  $("#profil-contenu").innerHTML = `
    <div class="carte-blanche profil-tete">
      <span class="avatar">${contenuAvatar(p, initiales)}</span>
      <div><h2 style="margin:0">${echapper(p.prenom) || "Mon profil"}</h2>
        <p class="sous-titre">${nbAVenir()}</p></div>
    </div>

    <details class="carte-blanche filtres-repli" id="profil-favoris-repli"${favorisOuverts ? " open" : ""}>
      <summary>
        <h2>Mes favoris</h2>
        <span class="filtres-triangle" aria-hidden="true"></span>
      </summary>
      ${favoris.length ? favoris.map((ev) => `
        <div class="favori-ligne">
          <button type="button" class="ouvrir" data-ouvrir="${ev.id}">
            <span class="evenement-titre">${echapper(ev.titre)}</span>
            <span class="evenement-asso">${formaterDate(ev.date, { weekday: "short", day: "numeric", month: "short" })} · ${echapper(ev.asso)}${ev.date < aujourdhuiISO() ? " · passé" : ""}</span>
          </button>
          <button type="button" class="retirer" data-retirer="${ev.id}" aria-label="Retirer des favoris"><i data-lucide="heart" fill="currentColor"></i></button>
        </div>`).join("") : `<p class="sous-titre favoris-aide">Touchez « Ajouter aux favoris » dans la fiche d'un événement pour le retrouver ici.</p>`}
    </details>

    <h2 class="profil-reglages">Réglages</h2>
    <details class="carte-blanche filtres-repli" id="profil-filtres-repli"${filtresOuverts ? " open" : ""}>
      <summary><h2>Mes filtres</h2><span class="filtres-triangle" aria-hidden="true"></span></summary>
      <div id="profil-filtres">${casesFiltres(etat.filtres, "profil")}</div>
      <p id="profil-filtres-erreur" class="message-erreur" hidden></p>
      <div class="ligne-actions">
        <button type="button" class="bouton bouton-principal" id="enregistrer-filtres" disabled>Enregistrer les modifications</button>
      </div>
    </details>

    <section class="carte-blanche">
      <details class="filtres-repli" id="profil-parametres-repli"${parametresOuverts ? " open" : ""}>
      <summary><h2>Paramètres</h2><span class="filtres-triangle" aria-hidden="true"></span></summary>
      <div class="parametre"><label for="param-prenom">Prénom</label><input type="text" id="param-prenom" maxlength="30" value="${echapper(p.prenom)}" /></div>
      <div class="parametre">
        <span>Photo de profil</span>
        <div class="photo-choix">
          <span class="avatar avatar-mini">${contenuAvatar(p, initiales)}</span>
          <label class="bouton bouton-secondaire photo-bouton">${photoValide(p.photo) ? "Changer" : "Choisir une photo"}<input type="file" id="param-photo" accept="image/*" hidden /></label>
          ${photoValide(p.photo) ? '<button type="button" class="bouton bouton-secondaire photo-bouton" id="retirer-photo">Retirer</button>' : ""}
        </div>
      </div>
      <div class="parametre"><label for="param-rappels">Afficher les événements passés dans mes favoris</label><input type="checkbox" class="interrupteur" id="param-rappels" ${p.rappels ? "checked" : ""} /></div>
      ${ligneCompte()}
      ${confirmerDeconnexion ? `
        <div class="confirmation">
          <p style="margin:0 0 10px;font-weight:600">${etat.compte ? "Se déconnecter efface vos données de cet appareil ; elles restent dans votre compte." : "Se déconnecter efface votre profil, vos filtres et vos favoris sur cet appareil."} Les événements publiés restent en ligne.</p>
          <div class="ligne-actions" style="margin:0">
            <button type="button" class="bouton bouton-secondaire" id="annuler-deco">Annuler</button>
            <button type="button" class="bouton bouton-principal" id="confirmer-deco">Oui, me déconnecter</button>
          </div>
        </div>` : `
        <div class="ligne-actions"><button type="button" class="bouton bouton-secondaire" id="deconnexion">Se déconnecter</button></div>`}
      </details>
    </section>

    ${base.estAdmin ? `<section class="carte-blanche">
      <h2>Administration</h2>
      <p class="sous-titre" style="margin:0">Compte administrateur (${echapper(base.adminEmail || "")}). Ouvrez la fiche d'un événement publié pour le supprimer.</p>
    </section>` : ""}`;

  // Favoris passés masqués si le paramètre est décoché
  if (!p.rappels) $("#profil-contenu").querySelectorAll(".favori-ligne").forEach((l) => { if (l.textContent.includes("· passé")) l.hidden = true; });

  // Mes filtres : les cases forment un brouillon ; « Pour vous » ne change qu'au clic sur « Enregistrer les modifications »
  const brouillon = structuredClone(etat.filtres);
  const boutonEnregistrer = $("#enregistrer-filtres");
  const majBoutonEnregistrer = () => {
    const manque = GROUPES.filter((g) => !brouillon[g.cle].length).map((g) => NOMS_FILTRES[g.cle]);
    const err = $("#profil-filtres-erreur");
    err.hidden = !manque.length;
    err.textContent = manque.length ? `Cochez au moins une case dans : ${manque.join(", ")}.` : "";
    boutonEnregistrer.disabled = !!manque.length || JSON.stringify(brouillon) === JSON.stringify(etat.filtres);
  };
  brancherCases($("#profil-filtres"), brouillon, majBoutonEnregistrer);
  boutonEnregistrer.addEventListener("click", () => {
    etat.filtres = structuredClone(brouillon);
    sauver(); joursDeplies.clear();
    $(".profil-tete .sous-titre").textContent = `${nbAVenir()}`;
    afficherHeros(); afficherCalendrier(); afficherCarte(); afficherChiffres(); icones();
    majBoutonEnregistrer();
    toast("Filtres enregistrés");
  });
  $("#profil-filtres-repli").addEventListener("toggle", (e) => (filtresOuverts = e.currentTarget.open));
  $("#profil-parametres-repli").addEventListener("toggle", (e) => (parametresOuverts = e.currentTarget.open));
  $("#profil-favoris-repli").addEventListener("toggle", (e) => (favorisOuverts = e.currentTarget.open));
  const champPrenom = $("#param-prenom");
  champPrenom.addEventListener("change", () => {
    const v = champPrenom.value.trim().slice(0, 30);
    if (!v) { champPrenom.value = p.prenom; return; }
    etat.profil.prenom = v; sauver(); afficherProfil(); afficherHeros(); toast("Prénom enregistré");
  });
  $("#param-rappels").addEventListener("change", (e) => { etat.profil.rappels = e.target.checked; sauver(); afficherProfil(); });
  $("#param-photo").addEventListener("change", async (e) => {
    const fichier = e.target.files[0];
    if (!fichier) return;
    if (!fichier.type.startsWith("image/")) return toast("Choisissez une image");
    try {
      etat.profil.photo = await reduirePhoto(fichier);
      sauver(); afficherProfil(); toast("Photo enregistrée");
    } catch { toast("Impossible de lire cette image"); }
  });
  $("#retirer-photo")?.addEventListener("click", () => { delete etat.profil.photo; sauver(); afficherProfil(); toast("Photo retirée"); });
  $("#deconnexion")?.addEventListener("click", () => { confirmerDeconnexion = true; afficherProfil(); });
  $("#annuler-deco")?.addEventListener("click", () => { confirmerDeconnexion = false; afficherProfil(); });
  $("#confirmer-deco")?.addEventListener("click", seDeconnecter);
  icones();
}
$("#profil-contenu").addEventListener("click", (e) => {
  const ec = e.target.closest("[data-ecran]");
  if (ec) return ouvrirEcranCompte(ec.dataset.ecran);
  const o = e.target.closest("[data-ouvrir]");
  if (o) return ouvrirFiche(o.dataset.ouvrir);
  const r = e.target.closest("[data-retirer]");
  if (r) { basculerFavori(r.dataset.retirer); rafraichir(); icones(); }
});

function seDeconnecter() {
  // Réinitialise la session de démo (et ferme la session du compte)
  deconnexionCompte();
  try { localStorage.removeItem(CLE); } catch {}
  const replie = etat.menuReplie;
  etat = structuredClone(ETAT_VIDE);
  etat.menuReplie = replie;
  confirmerDeconnexion = false;
  joursDeplies.clear();
  ouvrirQCM();
}

/* =========================================================
   7. ESPACE ORGANISATEUR
   ========================================================= */
const FORMULES = {
  mois: { label: "Mensuel", prix: "2 €", unite: "/ mois", detail: "Sans engagement" },
  an: { label: "Annuel", prix: "24 €", unite: "/ an", detail: "Même prix, une seule fois par an" },
};
let formuleChoisie = "an";
let brouillon = null; // formulaire en cours (garde les valeurs pendant la vérification)

function afficherOrganisateur() {
  const zone = $("#organisateur-contenu");
  if (!estAssociation()) { zone.innerHTML = ""; return; } // réservé aux comptes association
  if (!etat.abonnement) {
    zone.innerHTML = `<div class="bloc-fort">
      <h2 class="bloc-fort-titre">Faites connaître<br />vos actions.</h2>
      <section class="carte-blanche">
        <h2>Abonnement association</h2>
        <p style="margin:0">Pour publier, les associations soutiennent le site par un petit abonnement, à prix coûtant (modèle non lucratif).</p>
        <div class="formules">${Object.entries(FORMULES).map(([id, f]) => `
          <button type="button" class="formule" data-formule="${id}" aria-pressed="${formuleChoisie === id}">
            <strong>${f.label}</strong>
            <div class="prix">${f.prix} <small>${f.unite}</small></div>
            <span class="sous-titre">${f.detail}</span>
          </button>`).join("")}
        </div>
        <p><span class="badge-demo">Démonstration : aucun paiement réel, aucune carte demandée</span></p>
        <button type="button" class="bouton bouton-principal bouton-large" id="payer">Simuler le paiement (démonstration)</button>
      </section></div>`;
    zone.querySelectorAll("[data-formule]").forEach((b) => b.addEventListener("click", () => { formuleChoisie = b.dataset.formule; afficherOrganisateur(); }));
    $("#payer").addEventListener("click", () => {
      const b = $("#payer");
      b.disabled = true;
      b.innerHTML = `<i data-lucide="loader-circle" class="tourne"></i> Paiement simulé en cours…`;
      icones();
      setTimeout(async () => {
        // L'abonnement est enregistré dans le compte : la base l'exige pour publier
        etat.abonnement = { formule: formuleChoisie, depuis: aujourdhuiISO() };
        const r = await enregistrerProfil();
        if (r.erreur) { etat.abonnement = null; toast(r.erreur); afficherOrganisateur(); return; }
        sauverLocal();
        toast("Abonnement activé (démonstration)");
        afficherOrganisateur();
      }, 1200);
    });
    icones();
    return;
  }

  const f = FORMULES[etat.abonnement.formule];
  const b = brouillon || { titre: "", asso: etat.compte.nomAsso || "", date: "", heure: "", heureFin: "", lieu: "", quartier: "", description: "", prix: "0", lien: "", causes: [], missions: [], publics: [], cadres: [], type: "ponctuel" };
  const miens = evenementsBase.filter(estAuteur).sort((x, y) => x.date.localeCompare(y.date));
  zone.innerHTML = `<div class="bloc-fort">
    <h2 class="bloc-fort-titre">Publiez<br />un événement.</h2>
    <section class="carte-blanche">
      <h2>Abonnement ${f.label.toLowerCase()} actif</h2>
      <p class="sous-titre" style="margin:0">${f.prix} ${f.unite} · depuis le ${formaterDate(etat.abonnement.depuis, { day: "numeric", month: "long", year: "numeric" })} · démonstration</p>
    </section>

    <section class="carte-blanche">
      <h2>Ajouter un événement</h2>
      <form id="form-evenement" class="formulaire" novalidate>
        <label>Titre de l'événement<input name="titre" required maxlength="80" value="${echapper(b.titre)}" placeholder="Ex. Collecte de jouets de Noël" /></label>
        <label>Nom de l'association<input name="asso" required maxlength="80" value="${echapper(b.asso)}" ${etat.compte.nomAsso ? "readonly" : ""} /></label>
        <div class="deux">
          <label>Date<input type="date" name="date" required min="${aujourdhuiISO()}" value="${echapper(b.date)}" /></label>
          <div class="deux">
            <label>Début<input type="time" name="heure" value="${echapper(b.heure)}" /></label>
            <label>Fin<input type="time" name="heureFin" value="${echapper(b.heureFin)}" /></label>
          </div>
        </div>
        <div class="deux">
          <label>Adresse<input name="lieu" required maxlength="120" value="${echapper(b.lieu)}" placeholder="Ex. Place de la République" /></label>
          <label>Quartier ou ville
            <select name="quartier" required>
              <option value="">Choisir…</option>
              ${QUARTIERS.map((q) => `<option value="${q.nom}" ${b.quartier === q.nom ? "selected" : ""}>${q.nom}</option>`).join("")}
            </select>
          </label>
        </div>
        <label>Description<textarea name="description" rows="3" required maxlength="500">${echapper(b.description)}</textarea></label>
        <div class="deux">
          <label>Prix en euros (0 = gratuit)<input type="number" name="prix" min="0" step="0.5" value="${echapper(b.prix)}" /></label>
          <label>Lien vers le site officiel<input type="url" name="lien" required value="${echapper(b.lien)}" placeholder="https://…" /></label>
        </div>
        <fieldset>
          <legend>Causes (2 maximum)</legend>
          <div class="cases">${CAUSES.map((c) => `<label class="case"><input type="checkbox" name="causes" value="${c.id}" ${b.causes.includes(c.id) ? "checked" : ""} /> ${c.label}</label>`).join("")}</div>
        </fieldset>
        ${[["missions", "Types de mission", MISSIONS], ["publics", "Publics", PUBLICS], ["cadres", "Cadre", CADRES]].map(([cle, titre, options]) => `
        <fieldset>
          <legend>${titre} (facultatif)</legend>
          <div class="cases">${options.filter((o) => !o.neutre).map((o) => `<label class="case"><input type="checkbox" name="${cle}" value="${o.id}" ${b[cle].includes(o.id) ? "checked" : ""} /> ${o.label}</label>`).join("")}</div>
        </fieldset>`).join("")}
        <fieldset>
          <legend>Type d'engagement</legend>
          <div class="cases">${TYPES.map((t) => `<label class="case"><input type="radio" name="type" value="${t.id}" ${b.type === t.id ? "checked" : ""} /> ${t.label}</label>`).join("")}</div>
        </fieldset>
        <div id="verification"></div>
        <button type="submit" class="bouton bouton-principal bouton-large" id="publier">Vérifier et publier</button>
      </form>
    </section>

    ${miens.length ? `<section class="carte-blanche">
      <h2>Mes événements publiés</h2>
      ${miens.map((ev) => `
        <div class="favori-ligne">
          <button type="button" class="ouvrir" data-ouvrir="${ev.id}">
            <span class="evenement-titre">${echapper(ev.titre)}</span>
            <span class="evenement-asso">${formaterDate(ev.date, { weekday: "short", day: "numeric", month: "short" })} · ${echapper(ev.quartier)}</span>
          </button>
          <button type="button" class="retirer" data-supprimer="${ev.id}" aria-label="Supprimer cet événement"><i data-lucide="trash-2"></i></button>
        </div>`).join("")}
    </section>` : ""}</div>`;

  const form = $("#form-evenement");
  form.addEventListener("submit", (e) => { e.preventDefault(); verifierEtPublier(form); });
  // Avertissement immédiat si trop de thématiques
  form.querySelectorAll('input[name="causes"]').forEach((c) => c.addEventListener("change", () => {
    const n = form.querySelectorAll('input[name="causes"]:checked').length;
    if (n > 2) toast("2 causes maximum, pour que chaque événement reste bien ciblé");
  }));
  icones();
}
$("#organisateur-contenu").addEventListener("click", (e) => {
  const o = e.target.closest("[data-ouvrir]");
  if (o) return ouvrirFiche(o.dataset.ouvrir);
  const s = e.target.closest("[data-supprimer]");
  if (s) {
    const ev = trouverEvenement(s.dataset.supprimer);
    if (ev) supprimerEvenementBase(ev);
  }
});

// Vérification automatique (anti-abus) avant publication
function verifierEtPublier(form) {
  const d = new FormData(form);
  brouillon = {
    titre: (d.get("titre") || "").trim(), asso: (d.get("asso") || "").trim(), date: d.get("date") || "",
    heure: d.get("heure") || "", heureFin: d.get("heureFin") || "", lieu: (d.get("lieu") || "").trim(),
    quartier: d.get("quartier") || "", description: (d.get("description") || "").trim(), prix: d.get("prix") || "0",
    lien: (d.get("lien") || "").trim(), causes: d.getAll("causes"), missions: d.getAll("missions"), publics: d.getAll("publics"), cadres: d.getAll("cadres"),
    type: d.get("type") || "ponctuel",
  };
  const b = brouillon;
  let url = null;
  try { url = new URL(b.lien); if (!/^https?:$/.test(url.protocol)) url = null; } catch { url = null; }
  const prix = Number(b.prix);

  const controles = [
    { ok: b.titre && b.asso && b.lieu && b.quartier && b.description, texte: "Tous les champs obligatoires sont remplis" },
    { ok: b.causes.length >= 1 && b.causes.length <= 2, texte: b.causes.length > 2 ? `Trop de causes (${b.causes.length}) : 2 maximum pour éviter d'apparaître partout` : b.causes.length ? "Causes ciblées (2 maximum)" : "Choisissez au moins une cause" },
    { ok: b.date && b.date >= aujourdhuiISO(), texte: b.date ? (b.date >= aujourdhuiISO() ? `Date à venir : ${formaterDate(b.date)}` : "La date est déjà passée") : "Indiquez une date" },
    { ok: !b.heure || !b.heureFin || b.heureFin > b.heure, texte: "Horaires cohérents" },
    { ok: !!url, texte: url ? `Lien officiel valide (${url.hostname.replace(/^www\./, "")})` : "Le lien doit commencer par https://" },
    { ok: Number.isFinite(prix) && prix >= 0 && prix <= 500, texte: "Prix cohérent" },
  ];

  const zone = $("#verification");
  const bouton = $("#publier");
  bouton.disabled = true;
  zone.innerHTML = `<div class="verification"><strong><i data-lucide="loader-circle" class="tourne"></i> Vérification automatique en cours…</strong></div>`;
  icones();

  setTimeout(() => {
    const tousOk = controles.every((c) => c.ok);
    zone.innerHTML = `<div class="verification">
      <strong class="${tousOk ? "ok" : "ko"}">${tousOk ? "Vérification réussie" : "À corriger avant publication"}</strong>
      <ul>${controles.map((c) => `<li class="${c.ok ? "ok" : "ko"}"><i data-lucide="${c.ok ? "circle-check" : "circle-x"}"></i> ${echapper(c.texte)}</li>`).join("")}</ul>
      ${tousOk ? `<p class="sous-titre" style="margin:8px 0 0">Pensez à vérifier que la date figure bien sur la page de votre lien.</p>` : ""}
    </div>`;
    bouton.disabled = false;
    icones();
    if (!tousOk) return;

    const q = QUARTIERS.find((x) => x.nom === b.quartier);
    // léger décalage pour que deux événements du même quartier ne se superposent pas sur la carte
    const decalage = () => (Math.random() - 0.5) * 0.004;
    const ev = {
      id: `ajout-${Date.now()}`, ajoute: true,
      titre: b.titre, asso: b.asso, description: b.description, date: b.date, heure: b.heure || null, heureFin: b.heureFin || null,
      lieu: b.lieu, quartier: q.nom, lat: q.lat + decalage(), lng: q.lng + decalage(), prix: prix || 0,
      filtres: {
        themes: [...new Set(b.causes.map((c) => THEME_DE_CAUSE[c]))].slice(0, 2), type: b.type, zone: q.zone,
        causes: b.causes, missions: b.missions, publics: b.publics, cadres: b.cadres,
      }, lien: url.href, source: null,
    };
    (async () => {
      bouton.disabled = true;
      bouton.innerHTML = `<i data-lucide="loader-circle" class="tourne"></i> Publication…`;
      icones();
      const r = await publierDansBase(ev);
      if (r.erreur) {
        bouton.disabled = false;
        bouton.textContent = "Vérifier et publier";
        zone.insertAdjacentHTML("beforeend", `<div class="verification"><strong class="ko">${echapper(r.erreur)}</strong></div>`);
        toast(r.erreur);
        return;
      }
      evenementsBase.push(r.evenement);
      brouillon = null;
      const visible = correspond(r.evenement);
      toast(visible ? "Événement publié : il apparaît dans le Calendrier et sur la Carte" : "Événement publié (il ne correspond pas à vos propres filtres)");
      afficherOrganisateur();
      rafraichirTout();
      icones();
    })();
  }, 1100);
}

/* =========================================================
   DÉMARRAGE
   ========================================================= */
if (etat.connecte && !estAssociation() && premiereQuestionVide(etat.filtres) > 0) ouvrirQCM(true, premiereQuestionVide(etat.filtres));
else if (etat.connecte) ouvrirSite();
else ouvrirQCM();
chargerEvenementsBase(); // les événements publiés arrivent dès que la base répond
restaurerCompte();       // profil du compte (filtres, favoris, abonnement) relu dans la base
