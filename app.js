// ============================================================
//  Près d'ici — fil, carte, publication et chat
// ============================================================

const FRANCE = [[-5.2, 41.3], [9.6, 51.2]]; // emprise de la France métropolitaine [lng, lat]
const RAYON_VILLE_KM = 60;                    // un lieu appartient à la ville la plus proche dans ce rayon
const CLES = {
  ville: "pres-d-ici-ville",
  lieux: "pres-d-ici-lieux-ajoutes",
  likes: "pres-d-ici-likes",
  messages: "pres-d-ici-messages",
  enregistres: "pres-d-ici-enregistres",
  descriptions: "pres-d-ici-descriptions",
  filtres: "pres-d-ici-filtres",
};
const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

// ---------- Icônes (SVG, style sobre) ----------
const ICONES = {
  caritatif: '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.4h2c.7-1.2 2.2-2.4 4.3-2.4 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21Z"/></svg>',
  producteur: '<svg viewBox="0 0 24 24"><path d="M20 4c-9 0-15 4.5-15 11 0 1.3.3 2.6.8 3.7L4 20.5 5.5 22l1.8-1.8c1.1.5 2.4.8 3.7.8 6.5 0 11-6 11-15V4h-2Zm-9 15c-.8 0-1.6-.1-2.3-.4l6-6-1.4-1.4-6 6A6 6 0 0 1 7 15c0-4.4 4-8.1 11-8.9-.8 7-4.5 12.9-7 12.9Z"/></svg>',
  calendrier: '<svg viewBox="0 0 24 24"><path d="M7 2h2v2h6V2h2v2h3a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3V2Zm12 8H5v9h14v-9ZM5 6v2h14V6H5Z"/></svg>',
  horloge: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm1 3v4.6l3.2 3.2-1.4 1.4L11 12.4V7h2Z"/></svg>',
  lieu: '<svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z"/></svg>',
  groupe: '<svg viewBox="0 0 24 24"><path d="M9 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm0-2a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm8 2a3 3 0 1 1 0-6 3 3 0 0 1 0 6ZM1 20c0-3.9 3.6-6 8-6s8 2.1 8 6h-2c0-2.4-2.5-4-6-4s-6 1.6-6 4H1Zm16.5-5.9c3 .4 5.5 2.1 5.5 5.9h-2c0-2.3-1.3-3.5-3.5-3.9v-2Z"/></svg>',
  itineraire: '<svg viewBox="0 0 24 24"><path d="M21 3 3 10.5l7.2 2.3L12.5 20 21 3Z"/></svg>',
  externe: '<svg viewBox="0 0 24 24"><path d="M14 3h7v7h-2V6.4l-8.3 8.3-1.4-1.4L17.6 5H14V3ZM5 5h6v2H6v11h11v-5h2v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z"/></svg>',
  fermer: '<svg viewBox="0 0 24 24"><path d="m12 10.6 5.6-5.6 1.4 1.4-5.6 5.6 5.6 5.6-1.4 1.4-5.6-5.6-5.6 5.6L5 17.6l5.6-5.6L5 6.4 6.4 5l5.6 5.6Z"/></svg>',
  chevron: '<svg class="chevron" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7-1.4-1.4 5.6-5.6-5.6-5.6L9 5Z"/></svg>',
  coeur: '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.4h2c.7-1.2 2.2-2.4 4.3-2.4 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21Zm0-2.4c2.3-1.6 5.9-4.4 7.3-7.7.9-2-.3-4.4-2.3-4.4-1.5 0-2.4 1-2.9 2l-.3.5H10.2l-.3-.5c-.5-1-1.4-2-2.9-2-2 0-3.2 2.4-2.3 4.4 1.4 3.3 5 6.1 7.3 7.7Z"/></svg>',
  bulle: '<svg viewBox="0 0 24 24"><path d="M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H8l-5 4V5a1 1 0 0 1 1-1Zm1 2v10.9L7.3 15H19V6H5Z"/></svg>',
  carte: '<svg viewBox="0 0 24 24"><path d="m15 4-6-2-6 2v18l6-2 6 2 6-2V2l-6 2Zm-5 .3 4 1.4v13.9l-4-1.4V4.3ZM5 5.4l3-1v13.9l-3 1V5.4Zm14 13.2-3 1V5.7l3-1v13.9Z"/></svg>',
  partager: '<svg viewBox="0 0 24 24"><path d="M12 2 7 7l1.4 1.4L11 5.8V15h2V5.8l2.6 2.6L17 7l-5-5ZM5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8h-2v7H7v-7H5Z"/></svg>',
  etoile: '<svg viewBox="0 0 24 24"><path d="m12 2 2.9 6.6 7.1.6-5.4 4.7 1.6 7.1L12 17.3 5.8 21l1.6-7.1L2 9.2l7.1-.6L12 2Z"/></svg>',
  soleil: '<svg viewBox="0 0 24 24"><path d="M11 1h2v3h-2V1Zm0 19h2v3h-2v-3ZM1 11h3v2H1v-2Zm19 0h3v2h-3v-2ZM4.2 2.8l2.1 2.1-1.4 1.4-2.1-2.1 1.4-1.4Zm13.5 13.5 2.1 2.1-1.4 1.4-2.1-2.1 1.4-1.4ZM2.8 19.8l2.1-2.1 1.4 1.4-2.1 2.1-1.4-1.4ZM16.3 6.3l2.1-2.1 1.4 1.4-2.1 2.1-1.4-1.4ZM12 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12Z"/></svg>',
  mains: '<svg viewBox="0 0 24 24"><path d="M12 3a3 3 0 1 1 0 6 3 3 0 0 1 0-6Zm-7 9h4l3 3 3-3h4a2 2 0 0 1 2 2v1l-7 6H10l-7-6v-1a2 2 0 0 1 2-2Z"/></svg>',
  assistant: '<svg viewBox="0 0 24 24"><path d="M12 2 13.8 8.2 20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2Zm7 12 .9 3.1L23 18l-3.1.9L19 22l-.9-3.1L15 18l3.1-.9L19 14Z"/></svg>',
  // Icônes au trait pour les posts
  coeurTrait: '<svg class="trait" viewBox="0 0 24 24"><path d="M12 20.3s-7.6-4.6-9.2-9.4C1.6 7.4 3.8 4.2 7.2 4.2c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.4 0 5.6 3.2 4.4 6.7-1.6 4.8-9.2 9.4-9.2 9.4Z"/></svg>',
  coeurPlein: '<svg viewBox="0 0 24 24"><path d="M12 20.3s-7.6-4.6-9.2-9.4C1.6 7.4 3.8 4.2 7.2 4.2c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.4 0 5.6 3.2 4.4 6.7-1.6 4.8-9.2 9.4-9.2 9.4Z"/></svg>',
  bulleTrait: '<svg class="trait" viewBox="0 0 24 24"><path d="M20.5 11.6a8.4 8.4 0 0 1-12.4 7.4L3.5 20.5l1.5-4.4A8.4 8.4 0 1 1 20.5 11.6Z"/></svg>',
  envoyer: '<svg class="trait" viewBox="0 0 24 24"><path d="M21.5 3 10.2 13.8M21.5 3l-6.8 18-4.5-7.2L3 9.6 21.5 3Z"/></svg>',
  signet: '<svg class="trait" viewBox="0 0 24 24"><path d="M18.5 21 12 15.3 5.5 21V3.5h13V21Z"/></svg>',
  signetPlein: '<svg viewBox="0 0 24 24"><path d="M18.5 21 12 15.3 5.5 21V3.5h13V21Z"/></svg>',
  lieuTrait: '<svg class="trait" viewBox="0 0 24 24"><path d="M12 21s-6.5-6.2-6.5-11.3a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.7" r="2.3"/></svg>',
  points: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>',
};

// ---------- Stockage local ----------
function lire(cle, defaut) {
  try { return JSON.parse(localStorage.getItem(cle)) ?? defaut; }
  catch { return defaut; }
}
function ecrire(cle, valeur) {
  try { localStorage.setItem(cle, JSON.stringify(valeur)); return true; }
  catch { toast("Mémoire du navigateur pleine : essayez une photo plus légère."); return false; }
}

let lieux = [...LIEUX_DEMO, ...lire(CLES.lieux, [])];
let likes = lire(CLES.likes, {});
let enregistres = lire(CLES.enregistres, {});
let descriptions = lire(CLES.descriptions, {}); // descriptions écrites par les organisateurs eux-mêmes
let messages = lire(CLES.messages, {});
// Filtres de l'utilisateur : zone (centre + rayon en km), centres d'intérêt, tri par distance
const RAYON_DEFAUT = 30;
let reglages = lire(CLES.filtres, null);
if (!reglages) {
  // Reprise de l'ancien choix de ville
  const ancienne = lire(CLES.ville, "france");
  const v = VILLES.find((x) => x.nom === ancienne);
  reglages = { zone: v ? { nom: v.nom, lat: v.lat, lng: v.lng, rayon: RAYON_DEFAUT } : null, interets: [], triDistance: true };
}
let villeChoisie = reglages.zone ? reglages.zone.nom : "france"; // nom affiché de la zone

// ---------- Villes ----------
function distanceKm(lat1, lng1, lat2, lng2) {
  const rad = Math.PI / 180;
  const a = Math.sin((lat2 - lat1) * rad / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin((lng2 - lng1) * rad / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}
function villeProche(lat, lng) {
  let meilleure = null, min = RAYON_VILLE_KM;
  VILLES.forEach((v) => {
    const d = distanceKm(lat, lng, v.lat, v.lng);
    if (d < min) { min = d; meilleure = v; }
  });
  return meilleure;
}
function villeDe(l) { return l.ville || villeProche(l.lat, l.lng)?.nom || ""; }
// Distance (km) entre le centre de la zone choisie et un lieu
function distanceLieu(l) {
  const z = reglages.zone;
  return z ? distanceKm(z.lat, z.lng, l.lat, l.lng) : null;
}
function texteDistance(km) {
  if (km == null) return "";
  if (km < 0.95) return `à ${Math.max(100, Math.round(km * 10) * 100)} m`;
  return `à ${km < 10 ? km.toFixed(1).replace(".", ",") : Math.round(km)} km`;
}
function dansVille(l) { const d = distanceLieu(l); return d == null || d <= reglages.zone.rayon; }
function correspondInterets(l) { return !reglages.interets.length || reglages.interets.includes(l.categorie); }
function infoVille(nom) { return VILLES.find((v) => v.nom === nom); }

// ---------- Utilitaires ----------
function echapper(texte) {
  const div = document.createElement("div");
  div.textContent = texte ?? "";
  return div.innerHTML;
}
function dateISO(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function joursDuWeekend() {
  const auj = new Date();
  const j = auj.getDay();
  const samedi = new Date(auj);
  if (j === 0) samedi.setDate(auj.getDate() - 1);
  else samedi.setDate(auj.getDate() + (6 - j));
  const dimanche = new Date(samedi);
  dimanche.setDate(samedi.getDate() + 1);
  return [samedi, dimanche];
}
function aLieuLe(lieu, jour) {
  if (lieu.frequence === "ponctuel") {
    const j = dateISO(jour);
    return j >= lieu.date && j <= (lieu.dateFin || lieu.date);
  }
  return (lieu.jours || []).includes(jour.getDay());
}
const estAujourdhui = (lieu) => aLieuLe(lieu, new Date());
const estCeWeekend = (lieu) => joursDuWeekend().some((j) => aLieuLe(lieu, j));
const estPasse = (lieu) => lieu.frequence === "ponctuel" && (lieu.dateFin || lieu.date) < dateISO(new Date());

function texteQuand(lieu) {
  if (lieu.frequence === "ponctuel" && lieu.date) {
    const format = (iso, o) => new Date(iso + "T12:00:00").toLocaleDateString("fr-FR", o);
    if (lieu.dateFin && lieu.dateFin !== lieu.date) {
      return `Du ${format(lieu.date, { day: "numeric", month: "long" })} au ${format(lieu.dateFin, { day: "numeric", month: "long" })}`;
    }
    const t = format(lieu.date, { weekday: "long", day: "numeric", month: "long" });
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  if (lieu.jours?.length === 7) return "Tous les jours";
  const jours = [...(lieu.jours || [])].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((j) => JOURS[j]);
  const texte = jours.length > 1 ? `${jours.slice(0, -1).join(", ")} et ${jours.at(-1)}` : (jours[0] || "");
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}
function initiales(texte) {
  const mots = (texte || "?").replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter(Boolean);
  return ((mots[0]?.[0] || "?") + (mots[1]?.[0] || "")).toUpperCase();
}
function photoValide(p) { return typeof p === "string" && p.startsWith("data:image/"); }
function trouverLieu(id) { return lieux.find((l) => String(l.id) === String(id)); }

let minuteurToast;
function toast(texte) {
  const t = document.getElementById("toast");
  t.textContent = texte;
  t.classList.add("visible");
  clearTimeout(minuteurToast);
  minuteurToast = setTimeout(() => t.classList.remove("visible"), 2400);
}

// ============================================================
//  Navigation par onglets
// ============================================================
function allerA(vue) {
  document.body.dataset.vue = vue;
  document.querySelectorAll(".vue").forEach((v) => v.classList.toggle("active", v.id === `vue-${vue}`));
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.vue === vue));
  if (vue === "carte") setTimeout(() => carte.resize(), 60);
  if (vue === "publier") setTimeout(() => miniCarte.resize(), 60);
}
document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => allerA(t.dataset.vue)));

// ============================================================
//  ACCUEIL : stories + fil de posts
// ============================================================
const STORIES = [
  { id: "tout", label: "Tout", icone: "etoile" },
  { id: "aujourdhui", label: "Aujourd'hui", icone: "soleil" },
  { id: "weekend", label: "Week-end", icone: "calendrier" },
  { id: "caritatif", label: "Solidaire", icone: "caritatif" },
  { id: "producteur", label: "Fermes", icone: "producteur" },
  { id: "benevolat", label: "Bénévolat", icone: "mains" },
  { id: "enregistres", label: "Enregistrés", icone: "signet" },
];
let filtreFil = "tout";

function correspondFil(l) {
  switch (filtreFil) {
    case "aujourdhui": return estAujourdhui(l);
    case "weekend": return estCeWeekend(l);
    case "caritatif": case "producteur": return l.type === filtreFil;
    case "benevolat": return /b[ée]n[ée]vol/i.test(`${l.categorie} ${l.nom}`);
    case "enregistres": return !!enregistres[l.id];
    default: return true;
  }
}

// Publications récentes d'abord, puis événements à venir par date, puis récurrents
function trierFil(liste) {
  if (reglages.zone && reglages.triDistance) return [...liste].sort((a, b) => distanceLieu(a) - distanceLieu(b));
  const rang = (l) => (l.publie ? 0 : l.frequence === "ponctuel" ? 1 : 2);
  return [...liste].sort((a, b) =>
    rang(a) - rang(b) ||
    (b.publie || 0) - (a.publie || 0) ||
    (a.date || "").localeCompare(b.date || ""));
}

function afficherStories() {
  document.getElementById("stories").innerHTML = STORIES.map((s) => `
    <button class="story ${filtreFil === s.id ? "active" : ""}" data-story="${s.id}">
      <span class="story-cercle"><span>${ICONES[s.icone]}</span></span>
      ${s.label}
    </button>`).join("");
}

// Photo publiée par la page source du lieu (photos.js), créditée avec le nom du site
function photoSource(l) {
  const valeur = typeof PHOTOS_SOURCES !== "undefined" && PHOTOS_SOURCES[l.id];
  // Une valeur [url, site] = photo prise sur un autre site que la source (ex. site de la ferme)
  const [url, siteCredit] = Array.isArray(valeur) ? valeur : [valeur, null];
  if (!url || !/^https:\/\//.test(url)) return null;
  let site = siteCredit || "";
  if (!site) try { site = new URL(l.source).hostname.replace(/^www\./, ""); } catch { /* source absente */ }
  return { url, site };
}
// Si l'image ne se charge pas, on la retire et la couverture colorée reste visible
const SI_ERREUR = `onerror="this.parentElement.querySelector('.credit-photo')?.remove();this.remove()"`;

function visuelPost(l) {
  if (photoValide(l.photo)) return `<img src="${l.photo}" alt="${echapper(l.nom)}" loading="lazy" />`;
  const ph = photoSource(l);
  return `${couverturePost(l)}${ph ? `
    <img class="photo-source" src="${echapper(ph.url)}" alt="${echapper(l.nom)}" loading="lazy" referrerpolicy="no-referrer" ${SI_ERREUR} />
    ${ph.site ? `<span class="credit-photo">Photo : ${echapper(ph.site)}</span>` : ""}` : ""}`;
}

// Rond de profil : le logo de l'organisateur s'il est connu (photos.js), sinon ses initiales
function contenuAvatar(l, nom) {
  const logo = typeof LOGOS_SOURCES !== "undefined" && LOGOS_SOURCES[l.id];
  const lettres = echapper(initiales(nom));
  if (!logo || !/^https:\/\//.test(logo)) return lettres;
  return `${lettres}<img class="logo-avatar" src="${echapper(logo)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()" />`;
}

// Description : celle écrite par l'organisateur s'il l'a fournie, sinon notre résumé de la source
function descriptionDe(l) {
  const propre = descriptions[l.id];
  if (propre?.texte) return { texte: propre.texte, officielle: true, auteur: propre.auteur };
  return { texte: l.description || "", officielle: !!l.publie };
}
function lienSource(l) {
  return /^https?:\/\//.test(l.source || "")
    ? `<a href="${echapper(l.source)}" target="_blank" rel="noopener">Lire leur présentation ↗</a>` : "";
}
function mentionDescription(l) {
  const d = descriptionDe(l);
  if (d.officielle) return `<p class="mention officielle">✓ Description écrite par l'organisateur${d.auteur ? ` (${echapper(d.auteur)})` : ""}</p>`;
  const lien = lienSource(l);
  return `<p class="mention">Résumé rédigé à partir de la source${lien ? ` · ${lien}` : ""}</p>`;
}

function couverturePost(l) {
  return `
    <div class="couverture ${l.type}">
      <span class="grande-icone">${ICONES[l.type]}</span>
      <span class="cat">${echapper(l.categorie)}</span>
      <h3>${echapper(l.nom)}</h3>
      <span class="quand">${echapper(texteQuand(l))}</span>
    </div>`;
}

function htmlPost(l, i) {
  const auteur = l.auteur || l.organisateur || l.nom;
  const nomCourt = auteur.split(" · ")[0];
  const aime = !!likes[l.id];
  const garde = !!enregistres[l.id];
  const nbMessages = (messages[`lieu-${l.id}`] || []).length;
  const aujourdhui = estAujourdhui(l);
  const desc = descriptionDe(l);
  const longue = desc.texte.length > 80;
  return `
    <article class="post" data-id="${l.id}" style="animation-delay:${Math.min(i, 6) * 50}ms">
      <header class="post-entete">
        <div class="anneau-avatar ${aujourdhui ? "actif" : ""}" title="${aujourdhui ? "Aujourd'hui" : ""}">
          <div class="avatar ${l.type}">${contenuAvatar(l, auteur)}</div>
        </div>
        <div class="post-auteur">
          <strong>${echapper(nomCourt)}</strong>
          <span>${reglages.zone ? `<b class="distance">${texteDistance(distanceLieu(l))}</b> · ` : ""}${echapper(l.adresse || villeDe(l))}</span>
        </div>
        <button class="options" data-action="fiche" aria-label="Plus d'infos">${ICONES.points}</button>
      </header>
      <div class="post-visuel" data-action="toucher">${visuelPost(l)}<span class="coeur-pop">${ICONES.coeurPlein}</span></div>
      <div class="post-actions">
        <button class="action ${aime ? "aime" : ""}" data-action="like" aria-label="J'aime">${aime ? ICONES.coeurPlein : ICONES.coeurTrait}</button>
        <button class="action" data-action="chat" aria-label="Discuter">${ICONES.bulleTrait}</button>
        <button class="action" data-action="partager" aria-label="Partager">${ICONES.envoyer}</button>
        <button class="action droite" data-action="carte" aria-label="Voir sur la carte">${ICONES.lieuTrait}</button>
        <button class="action ${garde ? "enregistre" : ""}" data-action="enregistrer" aria-label="Enregistrer">${garde ? ICONES.signetPlein : ICONES.signet}</button>
      </div>
      <div class="post-texte">
        ${aime ? '<p class="jaime">Vous aimez ça</p>' : ""}
        <p class="legende"><strong>${echapper(l.nom)}</strong>${echapper(desc.texte)}</p>
        ${longue ? '<button class="lien-gris" data-action="plus">plus</button>' : ""}
        ${mentionDescription(l)}
        <button class="lien-gris" data-action="chat">${nbMessages ? `Voir ${nbMessages > 1 ? `les ${nbMessages} messages` : "le message"}` : "Ajouter un message…"}</button>
        <p class="horodatage">${aujourdhui ? '<span class="aujourdhui">Aujourd\'hui</span> · ' : ""}${echapper(texteQuand(l))}${l.horaires ? ` · ${echapper(l.horaires)}` : ""}</p>
      </div>
    </article>`;
}

// J'aime : met à jour le bouton et la ligne « Vous aimez ça » sans redessiner tout le fil
function majJaime(post, lieu) {
  const aime = !!likes[lieu.id];
  const bouton = post.querySelector('[data-action="like"]');
  bouton.classList.toggle("aime", aime);
  bouton.innerHTML = aime ? ICONES.coeurPlein : ICONES.coeurTrait;
  const ligne = post.querySelector(".jaime");
  if (aime && !ligne) post.querySelector(".post-texte").insertAdjacentHTML("afterbegin", '<p class="jaime">Vous aimez ça</p>');
  if (!aime && ligne) ligne.remove();
}

// Double-tap sur la photo = J'aime, avec le grand cœur
let dernierToucher = { id: null, t: 0 };
function toucherPhoto(post, lieu) {
  const maintenant = Date.now();
  if (dernierToucher.id === lieu.id && maintenant - dernierToucher.t < 350) {
    dernierToucher = { id: null, t: 0 };
    if (!likes[lieu.id]) { likes[lieu.id] = true; ecrire(CLES.likes, likes); majJaime(post, lieu); }
    const coeur = post.querySelector(".coeur-pop");
    coeur.classList.remove("anime");
    void coeur.offsetWidth; // relance l'animation
    coeur.classList.add("anime");
  } else {
    dernierToucher = { id: lieu.id, t: maintenant };
  }
}

function afficherFil() {
  afficherStories();
  const liste = trierFil(lieux.filter((l) => !estPasse(l) && dansVille(l) && correspondInterets(l) && correspondFil(l)));
  document.getElementById("feed").innerHTML = liste.length
    ? liste.map(htmlPost).join("")
    : `<p class="vide">Rien ne correspond${reglages.zone ? ` à moins de ${reglages.zone.rayon} km de ${echapper(reglages.zone.nom)}` : ""}.<br><button class="lien-btn" data-ouvrir-filtres>Modifier les filtres</button></p>`;
}

document.getElementById("stories").addEventListener("click", (e) => {
  const s = e.target.closest("[data-story]");
  if (!s) return;
  filtreFil = s.dataset.story;
  afficherFil();
});

document.getElementById("feed").addEventListener("click", async (e) => {
  const bouton = e.target.closest("[data-action]");
  const post = e.target.closest(".post");
  if (!bouton || !post) return;
  const lieu = trouverLieu(post.dataset.id);
  if (!lieu) return;

  switch (bouton.dataset.action) {
    case "toucher":
      toucherPhoto(post, lieu);
      break;
    case "like":
      if (likes[lieu.id]) delete likes[lieu.id]; else likes[lieu.id] = true;
      ecrire(CLES.likes, likes);
      majJaime(post, lieu);
      break;
    case "enregistrer":
      if (enregistres[lieu.id]) delete enregistres[lieu.id]; else enregistres[lieu.id] = true;
      ecrire(CLES.enregistres, enregistres);
      bouton.classList.toggle("enregistre", !!enregistres[lieu.id]);
      bouton.innerHTML = enregistres[lieu.id] ? ICONES.signetPlein : ICONES.signet;
      toast(enregistres[lieu.id] ? "Enregistré ✓ (story « Enregistrés »)" : "Retiré des enregistrements");
      if (filtreFil === "enregistres" && !enregistres[lieu.id]) afficherFil();
      break;
    case "plus":
      post.querySelector(".legende").classList.add("ouverte");
      bouton.remove();
      break;
    case "chat":
      allerA("chat");
      ouvrirConversation(`lieu-${lieu.id}`);
      break;
    case "carte":
    case "fiche":
      allerA("carte");
      setTimeout(() => ouvrirFiche(lieu), 120);
      break;
    case "partager": {
      const texte = `${lieu.nom} — ${texteQuand(lieu)}${lieu.adresse ? `, ${lieu.adresse}` : ""}`;
      try {
        if (navigator.share) await navigator.share({ title: lieu.nom, text: texte, url: lieu.source || location.href });
        else { await navigator.clipboard.writeText(`${texte} ${lieu.source || ""}`.trim()); toast("Copié dans le presse-papiers"); }
      } catch { /* partage annulé */ }
      break;
    }
  }
});

// ============================================================
//  CARTE
// ============================================================
// Carte vectorielle façon Google Maps : MapLibre + style OpenFreeMap (gratuit, sans clé)
const STYLE_CARTE = "https://tiles.openfreemap.org/styles/liberty";
// Vue de départ : la ville choisie, sinon toute la France (MapLibre attend [longitude, latitude])
function vueZone(z = reglages.zone) {
  return z ? { center: [z.lng, z.lat], zoom: Math.max(6, Math.min(13, 13.6 - Math.log2(z.rayon))) } : { center: [2.4, 46.6], zoom: 5 };
}

const carte = new maplibregl.Map({
  container: "map",
  style: STYLE_CARTE,
  ...vueZone(),
  attributionControl: { compact: true },
});
carte.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-right");
const geoloc = new maplibregl.GeolocateControl({
  positionOptions: { enableHighAccuracy: true },
  trackUserLocation: true,
  showUserLocation: true,
});
carte.addControl(geoloc, "bottom-right");
carte.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-left");

// Bouton 2D / 3D (incline la carte, comme Google Maps)
class Bouton3D {
  onAdd(map) {
    this.conteneur = document.createElement("div");
    this.conteneur.className = "maplibregl-ctrl maplibregl-ctrl-group";
    this.conteneur.innerHTML = '<button type="button" class="bouton-3d" title="Vue 3D">3D</button>';
    const bouton = this.conteneur.querySelector("button");
    bouton.onclick = () => {
      const en3D = map.getPitch() < 10;
      map.easeTo({ pitch: en3D ? 60 : 0, bearing: en3D ? -20 : 0, zoom: en3D ? Math.max(map.getZoom(), 16) : map.getZoom(), duration: 900 });
      bouton.textContent = en3D ? "2D" : "3D";
    };
    return this.conteneur;
  }
  onRemove() { this.conteneur.remove(); }
}
carte.addControl(new Bouton3D(), "bottom-right");

const marqueurs = new Map(); // id -> { marker, element }
const filtres = { type: "tous", quand: "tout", frequence: "tout", categorie: "tout" };
let selection = null;

// Épingle façon Google Maps (goutte colorée avec icône)
function creerEpingle(type, titre = "") {
  const conteneur = document.createElement("div");
  conteneur.className = "marqueur";
  conteneur.title = titre;
  conteneur.innerHTML = `<div class="pin ${type}"><span>${ICONES[type]}</span></div>`;
  return conteneur;
}

function centrerSur(lat, lng) {
  const mobile = window.innerWidth <= 760;
  carte.flyTo({
    center: [lng, lat],
    zoom: Math.max(carte.getZoom(), 15.5),
    padding: mobile
      ? { top: 20, bottom: window.innerHeight * 0.5, left: 20, right: 20 }
      : { top: 40, bottom: 120, left: 400, right: 400 },
    duration: 900,
    essential: true,
  });
}

function correspondQuand(l) {
  if (filtres.quand === "aujourdhui") return estAujourdhui(l);
  if (filtres.quand === "weekend") return estCeWeekend(l);
  return true;
}
function lieuxFiltres() {
  return lieux.filter((l) =>
    !estPasse(l) &&
    dansVille(l) &&
    correspondInterets(l) &&
    (filtres.type === "tous" || l.type === filtres.type) &&
    (filtres.frequence === "tout" || l.frequence === filtres.frequence) &&
    (filtres.categorie === "tout" || l.categorie === filtres.categorie) &&
    correspondQuand(l));
}

function remplirCategories() {
  const select = document.getElementById("filter-categorie");
  const actuelle = select.value;
  const categories = [...new Set(lieux
    .filter((l) => filtres.type === "tous" || l.type === filtres.type)
    .map((l) => l.categorie))].sort();
  select.innerHTML = '<option value="tout">Toutes</option>' +
    categories.map((c) => `<option value="${echapper(c)}">${echapper(c)}</option>`).join("");
  select.value = categories.includes(actuelle) ? actuelle : "tout";
  filtres.categorie = select.value;
}

function afficherCarte() {
  const resultats = lieuxFiltres();
  marqueurs.forEach(({ marker }) => marker.remove());
  marqueurs.clear();
  resultats.forEach((lieu) => {
    const element = creerEpingle(lieu.type, lieu.nom);
    element.classList.toggle("selectionne", selection?.id === lieu.id);
    element.addEventListener("click", (e) => { e.stopPropagation(); ouvrirFiche(lieu); });
    const marker = new maplibregl.Marker({ element, anchor: "bottom" })
      .setLngLat([lieu.lng, lieu.lat])
      .addTo(carte);
    marqueurs.set(lieu.id, { marker, element });
  });

  document.getElementById("count").textContent = `${resultats.length} lieu${resultats.length > 1 ? "x" : ""}`;
  document.getElementById("list").innerHTML = resultats.length
    ? resultats.map((l) => `
      <li class="${l.type} ${selection?.id === l.id ? "selected" : ""}" data-id="${l.id}">
        <span class="pastille-type">${ICONES[l.type]}</span>
        <div class="li-texte">
          <h3>${echapper(l.nom)}</h3>
          <div class="meta">${reglages.zone ? `<b class="distance">${texteDistance(distanceLieu(l))}</b> · ` : ""}${echapper(l.categorie)} · ${echapper(texteQuand(l))}</div>
        </div>
        ${ICONES.chevron}
      </li>`).join("")
    : '<li class="vide">Rien ne correspond à ces filtres.</li>';
}

function majSelection(ancien) {
  [ancien, selection].forEach((lieu) => {
    if (lieu && marqueurs.has(lieu.id)) marqueurs.get(lieu.id).element.classList.toggle("selectionne", selection?.id === lieu.id);
  });
  document.querySelectorAll("#list li[data-id]").forEach((li) => {
    li.classList.toggle("selected", li.dataset.id === String(selection?.id));
  });
}

function ouvrirFiche(lieu) {
  const ancien = selection;
  selection = lieu;
  const fiche = document.getElementById("detail");
  const itineraire = `https://www.openstreetmap.org/directions?to=${lieu.lat}%2C${lieu.lng}`;
  const ligne = (ic, contenu) => `<div class="info">${ICONES[ic]}<div>${contenu}</div></div>`;
  fiche.className = `detail ${lieu.type}`;
  fiche.innerHTML = `
    <button class="close" aria-label="Fermer">${ICONES.fermer}</button>
    ${photoValide(lieu.photo) ? `<img class="photo-fiche" src="${lieu.photo}" alt="" />` : (() => {
      const ph = photoSource(lieu);
      return ph ? `<figure class="figure-fiche"><img class="photo-fiche" src="${echapper(ph.url)}" alt="" referrerpolicy="no-referrer" ${SI_ERREUR} />${ph.site ? `<span class="credit-photo">Photo : ${echapper(ph.site)}</span>` : ""}</figure>` : "";
    })()}
    <span class="etiquette">${ICONES[lieu.type]}${lieu.type === "caritatif" ? "Solidaire" : "Producteur local"}</span>
    <h2>${echapper(lieu.nom)}</h2>
    <p class="categorie">${echapper(lieu.categorie)} · ${lieu.frequence === "recurrent" ? "Récurrent" : "Ponctuel"}</p>
    <div class="bloc-description">
      ${descriptionDe(lieu).texte ? `<p class="description">${echapper(descriptionDe(lieu).texte)}</p>` : ""}
      ${mentionDescription(lieu)}
      ${lieu.publie ? "" : `<button class="lien-btn modifier-desc" data-modifier>${descriptions[lieu.id] ? "Modifier votre description" : `C'est votre ${lieu.type === "producteur" ? "ferme" : "association"} ? Écrivez votre description`}</button>`}
    </div>
    <div class="infos">
      ${ligne("calendrier", `<strong>${echapper(texteQuand(lieu))}</strong>`)}
      ${lieu.horaires ? ligne("horloge", echapper(lieu.horaires)) : ""}
      ${lieu.adresse ? ligne("lieu", `${echapper(lieu.adresse)}${reglages.zone ? `<br><b class="distance">${texteDistance(distanceLieu(lieu))} de ${echapper(reglages.zone.nom)}</b>` : ""}`) : ""}
      ${lieu.organisateur ? ligne("groupe", echapper(lieu.organisateur)) : ""}
    </div>
    <div class="actions">
      <a class="primaire" href="${itineraire}" target="_blank" rel="noopener">${ICONES.itineraire}Itinéraire</a>
      <button class="secondaire" data-discuter="${lieu.id}">${ICONES.bulle}Discuter</button>
      ${/^https:\/\//.test(lieu.source || "") ? `<a class="secondaire" href="${echapper(lieu.source)}" target="_blank" rel="noopener">${ICONES.externe}Source</a>` : ""}
    </div>`;
  fiche.querySelector(".close").onclick = fermerFiche;
  fiche.querySelector("[data-discuter]").onclick = () => { allerA("chat"); ouvrirConversation(`lieu-${lieu.id}`); };
  fiche.querySelector("[data-modifier]")?.addEventListener("click", () => formulaireDescription(lieu));
  fiche.scrollTop = 0;
  centrerSur(lieu.lat, lieu.lng);
  majSelection(ancien);
}

// L'organisateur écrit lui-même sa description (prototype : enregistrée sur cet appareil)
function formulaireDescription(lieu) {
  const bloc = document.querySelector("#detail .bloc-description");
  const actuelle = descriptions[lieu.id];
  bloc.innerHTML = `
    <form class="form-description">
      <label>Votre description
        <textarea name="texte" rows="5" maxlength="600" required placeholder="Présentez votre ${lieu.type === "producteur" ? "ferme, vos produits, votre façon de travailler" : "association et cet événement"}…">${echapper(actuelle?.texte || "")}</textarea>
      </label>
      <input name="auteur" maxlength="60" placeholder="Votre nom ou rôle (ex. gérant de la ferme)" value="${echapper(actuelle?.auteur || "")}" />
      <label class="case"><input type="checkbox" name="certifie" required /> Je représente « ${echapper(lieu.organisateur?.split(" · ")[0] || lieu.nom)} »</label>
      <div class="boutons">
        <button type="submit" class="primaire">Enregistrer</button>
        <button type="button" class="secondaire" data-annuler>Annuler</button>
        ${actuelle ? '<button type="button" class="lien-btn" data-retirer>Revenir au résumé</button>' : ""}
      </div>
    </form>`;
  const form = bloc.querySelector("form");
  form.querySelector("textarea").focus();
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    descriptions[lieu.id] = { texte: d.texte.trim(), auteur: d.auteur.trim(), t: Date.now() };
    if (!ecrire(CLES.descriptions, descriptions)) return;
    toast("Description enregistrée ✓");
    afficherFil();
    ouvrirFiche(lieu);
  });
  form.querySelector("[data-annuler]").onclick = () => ouvrirFiche(lieu);
  form.querySelector("[data-retirer]")?.addEventListener("click", () => {
    delete descriptions[lieu.id];
    ecrire(CLES.descriptions, descriptions);
    afficherFil();
    ouvrirFiche(lieu);
  });
}

function fermerFiche() {
  const ancien = selection;
  selection = null;
  document.getElementById("detail").className = "detail hidden";
  majSelection(ancien);
}
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && selection) fermerFiche(); });

const boutonsType = [...document.querySelectorAll("#filter-type .chip")];
boutonsType.forEach((bouton, i) => {
  bouton.addEventListener("click", () => {
    boutonsType.forEach((b) => b.classList.remove("active"));
    bouton.classList.add("active");
    document.getElementById("filter-type").style.setProperty("--i", i);
    filtres.type = bouton.dataset.type;
    remplirCategories();
    afficherCarte();
  });
});
[["filter-quand", "quand"], ["filter-frequence", "frequence"], ["filter-categorie", "categorie"]].forEach(([id, cle]) => {
  document.getElementById(id).addEventListener("change", (e) => { filtres[cle] = e.target.value; afficherCarte(); });
});
document.getElementById("list").addEventListener("click", (e) => {
  const item = e.target.closest("li[data-id]");
  const lieu = item && trouverLieu(item.dataset.id);
  if (lieu) ouvrirFiche(lieu);
});

async function geocoder(texte) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=fr&q=${encodeURIComponent(texte)}`;
  const reponse = await fetch(url, { headers: { "Accept-Language": "fr" } });
  const [r] = await reponse.json();
  return r ? [+r.lat, +r.lon] : null;
}

document.getElementById("search-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const ville = document.getElementById("search-input").value.trim();
  if (!ville) return;
  try {
    const pos = await geocoder(ville);
    if (pos) appliquerReglages({ ...reglages, zone: { nom: ville, lat: pos[0], lng: pos[1], rayon: reglages.zone?.rayon || RAYON_DEFAUT } });
    else toast(`Ville introuvable : ${ville}`);
  } catch { toast("Recherche indisponible pour le moment"); }
});

// Le bouton de la barre de recherche déclenche le point bleu « ma position »
document.getElementById("locate-btn").addEventListener("click", () => {
  if (!navigator.geolocation) return toast("Géolocalisation indisponible");
  geoloc.trigger();
});
geoloc.on("error", () => toast("Impossible de vous localiser"));
let suivrePosition = false; // la zone suit « ma position » seulement après un clic sur le bouton
document.getElementById("locate-btn").addEventListener("click", () => { suivrePosition = true; });
geoloc.on("geolocate", (e) => {
  if (!suivrePosition) return;
  suivrePosition = false;
  appliquerReglages({ ...reglages, zone: { nom: "Ma position", lat: e.coords.latitude, lng: e.coords.longitude, rayon: reglages.zone?.rayon || RAYON_DEFAUT } }, false);
});

// ============================================================
//  PUBLIER
// ============================================================
const miniCarte = new maplibregl.Map({
  container: "mini-carte",
  style: STYLE_CARTE,
  ...vueZone(),
  attributionControl: false,
});
miniCarte.addControl(new maplibregl.AttributionControl({ compact: true }));
let positionPub = null;   // [lat, lng]
let marqueurPub = null;
let photoPub = null;

const typePub = () => document.querySelector("#form-publier [name=type]").value;

function placerPosition(latlng, centrer = false) {
  positionPub = latlng;
  const lngLat = [latlng[1], latlng[0]];
  if (!marqueurPub) {
    // Épingle déplaçable, comme sur Google Maps
    marqueurPub = new maplibregl.Marker({ element: creerEpingle(typePub()), anchor: "bottom", draggable: true })
      .setLngLat(lngLat)
      .addTo(miniCarte);
    marqueurPub.on("dragend", () => {
      const p = marqueurPub.getLngLat();
      positionPub = [p.lat, p.lng];
    });
  } else {
    marqueurPub.setLngLat(lngLat);
  }
  if (centrer) miniCarte.flyTo({ center: lngLat, zoom: 15.5, duration: 800 });
  const aide = document.getElementById("position-aide");
  aide.textContent = "Position placée ✓ (vous pouvez déplacer l'épingle)";
  aide.classList.add("ok");
}

miniCarte.on("click", (e) => placerPosition([e.lngLat.lat, e.lngLat.lng]));
document.querySelector("#form-publier [name=type]").addEventListener("change", (e) => {
  if (marqueurPub) marqueurPub.getElement().querySelector(".pin").className = `pin ${e.target.value}`;
});

document.getElementById("geocoder-btn").addEventListener("click", async () => {
  const adresse = document.querySelector("#form-publier [name=adresse]").value.trim();
  if (!adresse) return toast("Saisissez d'abord une adresse");
  try {
    const ajout = infoVille(villeChoisie) && !adresse.toLowerCase().includes(villeChoisie.toLowerCase()) ? `, ${villeChoisie}` : "";
    const pos = await geocoder(adresse + ajout);
    if (pos) placerPosition(pos, true);
    else toast("Adresse introuvable : touchez la carte pour placer le point");
  } catch { toast("Localisation indisponible pour le moment"); }
});

// Photo : redimensionnée (1080 px max) pour rester légère
document.getElementById("photo-input").addEventListener("change", (e) => {
  const fichier = e.target.files?.[0];
  if (!fichier || !fichier.type.startsWith("image/")) return;
  const img = new Image();
  img.onload = () => {
    const echelle = Math.min(1, 1080 / Math.max(img.width, img.height));
    const toile = document.createElement("canvas");
    toile.width = Math.round(img.width * echelle);
    toile.height = Math.round(img.height * echelle);
    toile.getContext("2d").drawImage(img, 0, 0, toile.width, toile.height);
    photoPub = toile.toDataURL("image/jpeg", 0.8);
    URL.revokeObjectURL(img.src);
    const apercu = document.getElementById("photo-apercu");
    apercu.src = photoPub;
    apercu.hidden = false;
    document.getElementById("photo-zone").classList.add("avec-photo");
  };
  img.src = URL.createObjectURL(fichier);
});

document.getElementById("form-publier").addEventListener("submit", (e) => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target));
  if (!positionPub) return toast("Placez le point sur la carte (ou « Localiser »)");
  const maintenant = Date.now();
  const nouveau = {
    id: maintenant,
    publie: maintenant,
    auteur: d.organisateur?.trim() || "Vous",
    type: d.type,
    nom: d.nom.trim(),
    categorie: d.categorie.trim(),
    frequence: d.frequence,
    date: d.date || dateISO(new Date()),
    jours: d.frequence === "recurrent" ? [new Date(d.date || Date.now()).getDay()] : [],
    horaires: d.horaires.trim(),
    adresse: d.adresse.trim(),
    organisateur: d.organisateur.trim(),
    description: d.description.trim(),
    photo: photoPub,
    lat: positionPub[0],
    lng: positionPub[1],
  };
  const ajoutes = [...lire(CLES.lieux, []), nouveau];
  if (!ecrire(CLES.lieux, ajoutes)) return;
  lieux.push(nouveau);

  // Réinitialisation du formulaire
  e.target.reset();
  photoPub = null;
  positionPub = null;
  if (marqueurPub) { marqueurPub.remove(); marqueurPub = null; }
  document.getElementById("photo-apercu").hidden = true;
  document.getElementById("photo-zone").classList.remove("avec-photo");
  const aide = document.getElementById("position-aide");
  aide.textContent = "Touchez la carte ou utilisez « Localiser » pour placer le point.";
  aide.classList.remove("ok");

  filtreFil = "tout";
  remplirCategories();
  afficherFil();
  afficherCarte();
  afficherListeChat();
  allerA("accueil");
  document.getElementById("vue-accueil").scrollTo({ top: 0, behavior: "smooth" });
  toast("Publication ajoutée ✓");
});

// ============================================================
//  CHAT : discussions par événement + assistant
// ============================================================
let convActive = null;

function infosConversation(id) {
  if (id === "assistant") {
    return { nom: "Assistant Près d'ici", sous: "Trouve des idées parmi les événements", avatar: ICONES.assistant, classe: "assistant" };
  }
  const lieu = trouverLieu(id.replace("lieu-", ""));
  if (!lieu) return null;
  return { nom: lieu.nom, sous: texteQuand(lieu), avatar: contenuAvatar(lieu, lieu.organisateur || lieu.nom), classe: lieu.type, lieu };
}

function apercuDernier(id) {
  const liste = messages[id] || [];
  const dernier = liste.at(-1);
  if (!dernier) return null;
  return (dernier.moi ? "Vous : " : "") + dernier.texte;
}

function ligneConversation(id) {
  const info = infosConversation(id);
  if (!info) return "";
  return `
    <button class="conv-ligne" data-conv="${id}">
      <div class="avatar ${info.classe}">${info.avatar}</div>
      <div class="conv-texte">
        <strong>${echapper(info.nom)}</strong>
        <span>${echapper(apercuDernier(id) || info.sous)}</span>
      </div>
      ${ICONES.chevron}
    </button>`;
}

function afficherListeChat() {
  const avecMessages = Object.keys(messages)
    .filter((id) => id !== "assistant" && messages[id]?.length && infosConversation(id))
    .sort((a, b) => (messages[b].at(-1)?.t || 0) - (messages[a].at(-1)?.t || 0));
  const groupes = trierFil(lieux.filter((l) => !estPasse(l) && dansVille(l)))
    .map((l) => `lieu-${l.id}`)
    .filter((id) => !avecMessages.includes(id));

  document.getElementById("chat-liste").innerHTML = `
    <h2 class="titre-vue">Messages</h2>
    ${ligneConversation("assistant")}
    ${avecMessages.length ? `<p class="chat-section">Vos discussions</p>${avecMessages.map(ligneConversation).join("")}` : ""}
    <p class="chat-section">Groupes des événements</p>
    ${groupes.map(ligneConversation).join("")}`;
}

document.getElementById("chat-liste").addEventListener("click", (e) => {
  const ligne = e.target.closest("[data-conv]");
  if (ligne) ouvrirConversation(ligne.dataset.conv);
});

function heure(t) {
  return new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function miniCarteLieu(l) {
  return `
    <button class="mini-carte-lieu" data-ouvrir="${l.id}">
      <span class="pastille-type ${l.type}">${ICONES[l.type]}</span>
      <div><strong>${echapper(l.nom)}</strong><br><span>${echapper(texteQuand(l))}</span></div>
    </button>`;
}

function afficherMessages() {
  const info = infosConversation(convActive);
  const liste = messages[convActive] || [];
  let html = convActive === "assistant"
    ? `<div class="note-systeme">Je cherche parmi les événements et fermes de la carte. Exemples :</div>
       <div class="suggestions">
         <button class="suggestion" data-suggestion="Que faire aujourd'hui ?">Que faire aujourd'hui ?</button>
         <button class="suggestion" data-suggestion="Je veux faire du bénévolat">Faire du bénévolat</button>
         <button class="suggestion" data-suggestion="Une ferme ouverte ce week-end ?">Une ferme ouverte ce week-end ?</button>
       </div>`
    : `<div class="note-systeme">Discussion autour de « ${echapper(info.nom)} ». Prototype : les messages restent sur cet appareil.</div>`;

  html += liste.map((m) => `
    <div class="bulle ${m.moi ? "moi" : "lui"}">${echapper(m.texte)}${
      m.lieux?.length ? `<div class="mini-cartes">${m.lieux.map(trouverLieu).filter(Boolean).map(miniCarteLieu).join("")}</div>` : ""
    }<span class="heure">${heure(m.t)}</span></div>`).join("");

  const zone = document.getElementById("messages");
  zone.innerHTML = html;
  zone.scrollTop = zone.scrollHeight;
}

function ouvrirConversation(id) {
  const info = infosConversation(id);
  if (!info) return;
  convActive = id;
  document.getElementById("conv-nom").textContent = info.nom;
  document.getElementById("conv-sous").textContent = info.sous;
  const av = document.getElementById("conv-avatar");
  av.className = `avatar ${info.classe}`;
  av.innerHTML = info.avatar;
  document.getElementById("chat-liste").classList.add("hidden");
  document.getElementById("conversation").classList.remove("hidden");
  afficherMessages();
  setTimeout(() => document.getElementById("composer-input").focus(), 100);
}

function fermerConversation() {
  convActive = null;
  document.getElementById("conversation").classList.add("hidden");
  document.getElementById("chat-liste").classList.remove("hidden");
  afficherListeChat();
}
document.getElementById("conv-retour").addEventListener("click", fermerConversation);

function envoyer(texte) {
  texte = texte.trim();
  if (!texte || !convActive) return;
  const liste = messages[convActive] || (messages[convActive] = []);
  liste.push({ moi: true, texte, t: Date.now() });
  if (convActive === "assistant") liste.push({ moi: false, ...repondreAssistant(texte), t: Date.now() });
  ecrire(CLES.messages, messages);
  afficherMessages();
  afficherFil();
}

document.getElementById("composer").addEventListener("submit", (e) => {
  e.preventDefault();
  const champ = document.getElementById("composer-input");
  envoyer(champ.value);
  champ.value = "";
});

document.getElementById("messages").addEventListener("click", (e) => {
  const sugg = e.target.closest("[data-suggestion]");
  if (sugg) return envoyer(sugg.dataset.suggestion);
  const carteLieu = e.target.closest("[data-ouvrir]");
  const lieu = carteLieu && trouverLieu(carteLieu.dataset.ouvrir);
  if (lieu) { allerA("carte"); setTimeout(() => ouvrirFiche(lieu), 120); }
});

// Assistant par mots-clés (sans IA pour l'instant), sur les vraies données
function repondreAssistant(question) {
  const q = question.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (/^(bonjour|salut|hello|coucou)\b/.test(q) && q.length < 20) {
    return { texte: "Bonjour ! Dites-moi ce que vous cherchez : aider, une ferme, aujourd'hui, ce week-end…" };
  }

  // Une ville citée dans la question (« à Lyon ») prime sur la ville choisie
  const sansAccent = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const villeCitee = VILLES.find((v) => q.includes(sansAccent(v.nom)));
  const villeQ = villeCitee ? villeCitee.nom : villeChoisie;
  let resultats = lieux.filter((l) => !estPasse(l) && (villeCitee ? villeDe(l) === villeCitee.nom : dansVille(l) && correspondInterets(l)));
  const criteres = [];

  if (/aujourd|ce soir|maintenant/.test(q)) { resultats = resultats.filter(estAujourdhui); criteres.push("aujourd'hui"); }
  else if (/week|samedi|dimanche/.test(q)) { resultats = resultats.filter(estCeWeekend); criteres.push("ce week-end"); }
  else if (/noel|reveillon/.test(q)) { resultats = resultats.filter((l) => /no[eë]l|r[ée]veillon/i.test(l.nom)); criteres.push("pour Noël"); }

  if (/benevol|aider|donner un coup|participer/.test(q)) {
    resultats = resultats.filter((l) => l.type === "caritatif");
    criteres.push("pour aider");
  } else if (/marche|produ|local|acheter|manger|ferme|legume|fromage/.test(q)) {
    resultats = resultats.filter((l) => l.type === "producteur");
    criteres.push("pour acheter local");
  } else if (/collect|don\b|dons|telethon/.test(q)) {
    resultats = resultats.filter((l) => /collect|t[ée]l[ée]thon|don/i.test(`${l.categorie} ${l.nom}`));
    criteres.push("collectes et dons");
  } else if (/repas|brunch|manger ensemble/.test(q)) {
    resultats = resultats.filter((l) => /repas/i.test(l.categorie));
    criteres.push("repas solidaires");
  } else if (/animal|chat\b|chats/.test(q)) {
    resultats = resultats.filter((l) => /animaux|chats/i.test(`${l.nom} ${l.description}`));
    criteres.push("pour les animaux");
  }

  if (!criteres.length) {
    return { texte: "Je n'ai pas bien compris. Essayez par exemple : « que faire ce week-end ? », « je veux aider », « une ferme ouverte aujourd'hui »." };
  }
  if (!resultats.length) {
    return { texte: `Je n'ai rien trouvé ${criteres.join(", ")}${villeQ === "france" ? "" : ` à ${villeQ}`} pour le moment. Essayez une autre période ou une autre ville ?` };
  }
  const choix = trierFil(resultats).slice(0, 5);
  return {
    texte: `Voici ${choix.length > 1 ? `${choix.length} idées` : "une idée"} ${criteres.join(", ")}${villeQ === "france" ? "" : ` à ${villeQ}`} :`,
    lieux: choix.map((l) => l.id),
  };
}

// ============================================================
//  Démarrage
// ============================================================
// ============================================================
//  FILTRES : intérêts, lieu et distance en km
// ============================================================
// Cercle de la zone sur la carte
function cercle(lat, lng, km, n = 72) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * 2 * Math.PI;
    pts.push([lng + (km / (111.32 * Math.cos(lat * Math.PI / 180))) * Math.cos(a), lat + (km / 110.57) * Math.sin(a)]);
  }
  return { type: "Feature", geometry: { type: "Polygon", coordinates: [pts] } };
}
function majCercleZone() {
  const src = carte.getSource && carte.getSource("zone");
  if (!src) return;
  const z = reglages.zone;
  src.setData({ type: "FeatureCollection", features: z ? [cercle(z.lat, z.lng, z.rayon)] : [] });
}
carte.on("load", () => {
  carte.addSource("zone", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
  carte.addLayer({ id: "zone-fond", type: "fill", source: "zone", paint: { "fill-color": "#0f6e5a", "fill-opacity": 0.06 } });
  carte.addLayer({ id: "zone-bord", type: "line", source: "zone", paint: { "line-color": "#0f6e5a", "line-width": 2, "line-dasharray": [2, 2], "line-opacity": 0.7 } });
  majCercleZone();
});

function majBoutonZone() {
  const z = reglages.zone;
  document.getElementById("zone-texte").textContent = z ? `${z.nom} · ${z.rayon} km` : "Toute la France";
  const n = reglages.interets.length;
  const pastille = document.getElementById("pastille-filtres");
  pastille.hidden = !n;
  pastille.textContent = n;
}

// Applique de nouveaux réglages partout (fil, carte, chat)
function appliquerReglages(nouveaux, deplacerCarte = true) {
  reglages = nouveaux;
  villeChoisie = reglages.zone ? reglages.zone.nom : "france";
  ecrire(CLES.filtres, reglages);
  if (selection && !(dansVille(selection) && correspondInterets(selection))) fermerFiche();
  if (deplacerCarte) {
    if (reglages.zone) carte.flyTo({ ...vueZone(), duration: 1200 });
    else carte.fitBounds(FRANCE, { padding: 20, duration: 1200 });
    miniCarte.jumpTo(vueZone());
  }
  majBoutonZone();
  majCercleZone();
  remplirCategories();
  afficherFil();
  afficherCarte();
  afficherListeChat();
}
// Compatibilité : choisir une ville = zone centrée sur la ville avec le rayon actuel
function choisirVille(nom, deplacerCarte = true) {
  const v = infoVille(nom);
  appliquerReglages({ ...reglages, zone: v ? { nom: v.nom, lat: v.lat, lng: v.lng, rayon: reglages.zone?.rayon || RAYON_DEFAUT } : null }, deplacerCarte);
}

// ----- Feuille Filtres (brouillon appliqué au clic sur « Voir les résultats ») -----
const feuille = document.getElementById("feuille-filtres");
let brouillon = null;

function compterBrouillon() {
  const sauve = reglages;
  reglages = brouillon; // calcul avec le brouillon
  const n = lieux.filter((l) => !estPasse(l) && dansVille(l) && correspondInterets(l)).length;
  reglages = sauve;
  return n;
}

function dessinerFeuille() {
  const cats = (type) => [...new Set(lieux.filter((l) => l.type === type).map((l) => l.categorie))].sort((a, b) => a.localeCompare(b, "fr"));
  const puce = (cat, type) => `<button type="button" class="puce ${type === "caritatif" ? "solidaire" : "producteur"} ${brouillon.interets.includes(cat) ? "active" : ""}" data-interet="${echapper(cat)}">${echapper(cat)}</button>`;
  document.getElementById("choix-interets").innerHTML =
    `<button type="button" class="puce ${brouillon.interets.length ? "" : "active"}" data-interet="">Tout</button>` +
    cats("caritatif").map((c) => puce(c, "caritatif")).join("") +
    cats("producteur").map((c) => puce(c, "producteur")).join("");

  const z = brouillon.zone;
  const villesTriees = [...VILLES].sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  const zonePerso = z && !infoVille(z.nom);
  document.getElementById("choix-zones").innerHTML =
    `<button type="button" class="puce ${z ? "" : "active"}" data-zone="france">Toute la France</button>` +
    `<button type="button" class="puce ${z?.nom === "Ma position" ? "active" : ""}" data-zone="position">📍 Ma position</button>` +
    (zonePerso && z.nom !== "Ma position" ? `<button type="button" class="puce active" data-zone="perso">${echapper(z.nom)}</button>` : "") +
    villesTriees.map((v) => `<button type="button" class="puce ${z?.nom === v.nom ? "active" : ""}" data-zone="${echapper(v.nom)}">${echapper(v.nom)}</button>`).join("");

  const curseur = document.getElementById("rayon");
  curseur.disabled = !z;
  curseur.value = z ? z.rayon : RAYON_DEFAUT;
  document.getElementById("rayon-valeur").textContent = z ? `${z.rayon} km` : "toute la France";
  document.getElementById("tri-distance").checked = brouillon.triDistance;
  document.getElementById("tri-distance").disabled = !z;
  const n = compterBrouillon();
  document.getElementById("filtres-appliquer").textContent = n ? `Voir ${n} résultat${n > 1 ? "s" : ""}` : "Aucun résultat : élargissez la distance";
}

function ouvrirFiltres() {
  brouillon = JSON.parse(JSON.stringify(reglages));
  dessinerFeuille();
  feuille.classList.remove("hidden");
}
function fermerFiltres() { feuille.classList.add("hidden"); }

document.getElementById("zone-btn").addEventListener("click", ouvrirFiltres);
document.addEventListener("click", (e) => { if (e.target.closest("[data-ouvrir-filtres]")) ouvrirFiltres(); });
feuille.querySelectorAll("[data-fermer-filtres]").forEach((el) => el.addEventListener("click", fermerFiltres));
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !feuille.classList.contains("hidden")) fermerFiltres(); });

document.getElementById("choix-interets").addEventListener("click", (e) => {
  const b = e.target.closest("[data-interet]");
  if (!b) return;
  const cat = b.dataset.interet;
  if (!cat) brouillon.interets = [];
  else if (brouillon.interets.includes(cat)) brouillon.interets = brouillon.interets.filter((c) => c !== cat);
  else brouillon.interets.push(cat);
  dessinerFeuille();
});

document.getElementById("choix-zones").addEventListener("click", (e) => {
  const b = e.target.closest("[data-zone]");
  if (!b) return;
  const rayon = brouillon.zone?.rayon || RAYON_DEFAUT;
  const choix = b.dataset.zone;
  if (choix === "perso") return;
  if (choix === "france") { brouillon.zone = null; return dessinerFeuille(); }
  if (choix === "position") {
    if (!navigator.geolocation) return toast("Géolocalisation indisponible");
    b.textContent = "📍 Localisation…";
    navigator.geolocation.getCurrentPosition(
      (p) => { brouillon.zone = { nom: "Ma position", lat: p.coords.latitude, lng: p.coords.longitude, rayon }; dessinerFeuille(); },
      () => { toast("Impossible de vous localiser"); dessinerFeuille(); },
      { enableHighAccuracy: true, timeout: 10000 });
    return;
  }
  const v = infoVille(choix);
  if (v) { brouillon.zone = { nom: v.nom, lat: v.lat, lng: v.lng, rayon }; dessinerFeuille(); }
});

document.getElementById("form-zone").addEventListener("submit", async (e) => {
  e.preventDefault();
  const texte = document.getElementById("zone-input").value.trim();
  if (!texte) return;
  try {
    const pos = await geocoder(texte);
    if (!pos) return toast(`Lieu introuvable : ${texte}`);
    brouillon.zone = { nom: texte, lat: pos[0], lng: pos[1], rayon: brouillon.zone?.rayon || RAYON_DEFAUT };
    document.getElementById("zone-input").value = "";
    dessinerFeuille();
  } catch { toast("Recherche indisponible pour le moment"); }
});

document.getElementById("rayon").addEventListener("input", (e) => {
  if (!brouillon.zone) return;
  brouillon.zone.rayon = +e.target.value;
  document.getElementById("rayon-valeur").textContent = `${brouillon.zone.rayon} km`;
  const n = compterBrouillon();
  document.getElementById("filtres-appliquer").textContent = n ? `Voir ${n} résultat${n > 1 ? "s" : ""}` : "Aucun résultat : élargissez la distance";
});
document.getElementById("tri-distance").addEventListener("change", (e) => { brouillon.triDistance = e.target.checked; });
document.getElementById("filtres-reset").addEventListener("click", () => {
  brouillon = { zone: null, interets: [], triDistance: true };
  dessinerFeuille();
});
document.getElementById("filtres-appliquer").addEventListener("click", () => {
  appliquerReglages(brouillon);
  fermerFiltres();
  document.getElementById("vue-accueil").scrollTo({ top: 0, behavior: "smooth" });
});

majBoutonZone();

remplirCategories();
afficherFil();
afficherCarte();
afficherListeChat();
