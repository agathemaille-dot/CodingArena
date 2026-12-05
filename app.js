// ============================================================
//  Près d'ici — carte des événements solidaires et producteurs
// ============================================================

const LILLE = [50.6292, 3.0573];
const STOCKAGE = "pres-d-ici-lieux-ajoutes";
const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

// Lieux de démo + lieux ajoutés par l'utilisateur (gardés dans le navigateur)
let lieux = [...LIEUX_DEMO, ...chargerLieuxAjoutes()];

const filtres = { type: "tous", quand: "tout", frequence: "tout", categorie: "tout" };
let selection = null;
let positionAjout = null;
let marqueurAjout = null;

// ---------- Icônes (SVG, style sobre) ----------
const ICONES = {
  caritatif: '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.4h2c.7-1.2 2.2-2.4 4.3-2.4 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21Z"/></svg>',
  producteur: '<svg viewBox="0 0 24 24"><path d="M20 4c-9 0-15 4.5-15 11 0 1.3.3 2.6.8 3.7L4 20.5 5.5 22l1.8-1.8c1.1.5 2.4.8 3.7.8 6.5 0 11-6 11-15V4h-2Zm-9 15c-.8 0-1.6-.1-2.3-.4l6-6-1.4-1.4-6 6A6 6 0 0 1 7 15c0-4.4 4-8.1 11-8.9-.8 7-4.5 12.9-7 12.9Z"/></svg>',
  calendrier: '<svg viewBox="0 0 24 24"><path d="M7 2h2v2h6V2h2v2h3a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3V2Zm12 8H5v9h14v-9ZM5 6v2h14V6H5Z"/></svg>',
  horloge: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm1 3v4.6l3.2 3.2-1.4 1.4L11 12.4V7h2Z"/></svg>',
  lieu: '<svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z"/></svg>',
  groupe: '<svg viewBox="0 0 24 24"><path d="M9 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm0-2a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm8 2a3 3 0 1 1 0-6 3 3 0 0 1 0 6ZM1 20c0-3.9 3.6-6 8-6s8 2.1 8 6h-2c0-2.4-2.5-4-6-4s-6 1.6-6 4H1Zm16.5-5.9c3 .4 5.5 2.1 5.5 5.9h-2c0-2.3-1.3-3.5-3.5-3.9v-2Z"/></svg>',
  mail: '<svg viewBox="0 0 24 24"><path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm17 3.2-8 5.3-8-5.3V17h16V8.2ZM4.4 7 12 11.9 19.6 7H4.4Z"/></svg>',
  itineraire: '<svg viewBox="0 0 24 24"><path d="M21 3 3 10.5l7.2 2.3L12.5 20 21 3Z"/></svg>',
  externe: '<svg viewBox="0 0 24 24"><path d="M14 3h7v7h-2V6.4l-8.3 8.3-1.4-1.4L17.6 5H14V3ZM5 5h6v2H6v11h11v-5h2v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z"/></svg>',
  fermer: '<svg viewBox="0 0 24 24"><path d="m12 10.6 5.6-5.6 1.4 1.4-5.6 5.6 5.6 5.6-1.4 1.4-5.6-5.6-5.6 5.6L5 17.6l5.6-5.6L5 6.4 6.4 5l5.6 5.6Z"/></svg>',
  chevron: '<svg class="chevron" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7-1.4-1.4 5.6-5.6-5.6-5.6L9 5Z"/></svg>',
};

// ---------- Carte (fond gris sobre) ----------
const carte = L.map("map", { zoomControl: false }).setView(LILLE, 13);
L.control.zoom({ position: "bottomright" }).addTo(carte);
// Tuiles OpenStreetMap (gratuites, sans clé), adoucies en gris par le CSS
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(carte);

const calque = L.layerGroup().addTo(carte);

function icone(type, selectionne = false) {
  return L.divIcon({
    className: "",
    html: `<div class="pin ${type} ${selectionne ? "selectionne" : ""}">${ICONES[type]}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

// Décale le centrage pour que le point ne soit pas caché par les panneaux
function centrerSur(lat, lng) {
  const mobile = window.innerWidth <= 760;
  const zoom = Math.max(carte.getZoom(), 15);
  const point = carte.project([lat, lng], zoom);
  const decalage = mobile ? L.point(0, window.innerHeight * 0.22) : L.point(-10, 0);
  carte.flyTo(carte.unproject(point.add(decalage), zoom), zoom, { duration: 0.6 });
}

// ---------- Utilitaires ----------
function echapper(texte) {
  const div = document.createElement("div");
  div.textContent = texte ?? "";
  return div.innerHTML;
}

function dateISO(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Jours du prochain week-end (ou du week-end en cours)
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

function alieuLe(lieu, jour) {
  if (lieu.frequence === "ponctuel") {
    const j = dateISO(jour);
    return j >= lieu.date && j <= (lieu.dateFin || lieu.date);
  }
  return (lieu.jours || []).includes(jour.getDay());
}

function correspondQuand(lieu) {
  if (filtres.quand === "tout") return true;
  if (filtres.quand === "aujourdhui") return alieuLe(lieu, new Date());
  return joursDuWeekend().some((jour) => alieuLe(lieu, jour));
}

function lieuxFiltres() {
  return lieux.filter(
    (l) =>
      (filtres.type === "tous" || l.type === filtres.type) &&
      (filtres.frequence === "tout" || l.frequence === filtres.frequence) &&
      (filtres.categorie === "tout" || l.categorie === filtres.categorie) &&
      correspondQuand(l)
  );
}

function texteQuand(lieu) {
  if (lieu.frequence === "ponctuel" && lieu.date) {
    const format = (iso, options) => new Date(iso + "T12:00:00").toLocaleDateString("fr-FR", options);
    if (lieu.dateFin && lieu.dateFin !== lieu.date) {
      return `du ${format(lieu.date, { day: "numeric", month: "long" })} au ${format(lieu.dateFin, { day: "numeric", month: "long" })}`;
    }
    return format(lieu.date, { weekday: "long", day: "numeric", month: "long" });
  }
  if (lieu.jours?.length === 7) return "Tous les jours";
  const jours = [...(lieu.jours || [])].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((j) => JOURS[j]);
  const texte = jours.length > 1 ? `${jours.slice(0, -1).join(", ")} et ${jours.at(-1)}` : (jours[0] || "");
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

// ---------- Affichage ----------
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

const marqueurs = new Map();

function afficher() {
  const resultats = lieuxFiltres();

  // Marqueurs
  calque.clearLayers();
  marqueurs.clear();
  resultats.forEach((lieu) => {
    const m = L.marker([lieu.lat, lieu.lng], { icon: icone(lieu.type, selection?.id === lieu.id) })
      .addTo(calque)
      .bindTooltip(lieu.nom, { direction: "top", offset: [0, -18] })
      .on("click", () => ouvrirFiche(lieu));
    marqueurs.set(lieu.id, m);
  });

  // Liste
  document.getElementById("count").textContent =
    `${resultats.length} lieu${resultats.length > 1 ? "x" : ""}`;
  const liste = document.getElementById("list");
  if (resultats.length === 0) {
    liste.innerHTML = '<li class="empty">Rien ne correspond à ces filtres.</li>';
    return;
  }
  liste.innerHTML = resultats.map((l, i) => `
    <li class="${l.type} ${selection?.id === l.id ? "selected" : ""}" data-id="${l.id}" style="animation-delay:${Math.min(i, 10) * 25}ms">
      <span class="pastille-type">${ICONES[l.type]}</span>
      <div class="li-texte">
        <h3>${echapper(l.nom)}</h3>
        <div class="meta">${echapper(l.categorie)} · ${echapper(texteQuand(l))}</div>
      </div>
      ${ICONES.chevron}
    </li>`).join("");
}

// Met à jour la sélection sans tout redessiner (plus fluide)
function majSelection(ancien) {
  [ancien, selection].forEach((lieu) => {
    if (lieu && marqueurs.has(lieu.id)) {
      marqueurs.get(lieu.id).setIcon(icone(lieu.type, selection?.id === lieu.id));
    }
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
    <span class="etiquette">${ICONES[lieu.type]}${lieu.type === "caritatif" ? "Solidaire" : "Producteur local"}</span>
    <h2>${echapper(lieu.nom)}</h2>
    <p class="categorie">${echapper(lieu.categorie)} · ${lieu.frequence === "recurrent" ? "Récurrent" : "Ponctuel"}</p>
    ${lieu.description ? `<p class="description">${echapper(lieu.description)}</p>` : ""}
    <div class="infos">
      ${ligne("calendrier", `<strong>${echapper(texteQuand(lieu))}</strong>`)}
      ${lieu.horaires ? ligne("horloge", echapper(lieu.horaires)) : ""}
      ${lieu.adresse ? ligne("lieu", echapper(lieu.adresse)) : ""}
      ${lieu.organisateur ? ligne("groupe", echapper(lieu.organisateur)) : ""}
      ${lieu.contact ? ligne("mail", echapper(lieu.contact)) : ""}
    </div>
    <div class="actions">
      <a class="primaire" href="${itineraire}" target="_blank" rel="noopener">${ICONES.itineraire}Itinéraire</a>
      ${/^https:\/\//.test(lieu.source || "") ? `<a class="secondaire" href="${echapper(lieu.source)}" target="_blank" rel="noopener">${ICONES.externe}Source</a>` : ""}
    </div>`;
  fiche.querySelector(".close").onclick = fermerFiche;
  fiche.scrollTop = 0;
  centrerSur(lieu.lat, lieu.lng);
  majSelection(ancien);
}

function fermerFiche() {
  const ancien = selection;
  selection = null;
  document.getElementById("detail").className = "detail hidden";
  majSelection(ancien);
}

document.addEventListener("keydown", (e) => { if (e.key === "Escape" && selection) fermerFiche(); });

// ---------- Filtres ----------
const boutonsType = [...document.querySelectorAll("#filter-type .chip")];
boutonsType.forEach((bouton, i) => {
  bouton.addEventListener("click", () => {
    boutonsType.forEach((b) => b.classList.remove("active"));
    bouton.classList.add("active");
    document.getElementById("filter-type").style.setProperty("--i", i);
    filtres.type = bouton.dataset.type;
    remplirCategories();
    afficher();
  });
});

[["filter-quand", "quand"], ["filter-frequence", "frequence"], ["filter-categorie", "categorie"]]
  .forEach(([id, cle]) => {
    document.getElementById(id).addEventListener("change", (e) => {
      filtres[cle] = e.target.value;
      afficher();
    });
  });

document.getElementById("list").addEventListener("click", (e) => {
  const item = e.target.closest("li[data-id]");
  if (!item) return;
  const lieu = lieux.find((l) => String(l.id) === item.dataset.id);
  if (lieu) ouvrirFiche(lieu);
});

// ---------- Recherche de ville & géolocalisation ----------
document.getElementById("search-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const ville = document.getElementById("search-input").value.trim();
  if (!ville) return;
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=fr&q=${encodeURIComponent(ville)}`;
    const reponse = await fetch(url, { headers: { "Accept-Language": "fr" } });
    const [resultat] = await reponse.json();
    if (resultat) carte.flyTo([+resultat.lat, +resultat.lon], 13, { duration: 0.8 });
    else alert(`Ville introuvable : ${ville}`);
  } catch {
    alert("La recherche de ville est indisponible pour le moment.");
  }
});

document.getElementById("locate-btn").addEventListener("click", () => {
  if (!navigator.geolocation) return alert("La géolocalisation n'est pas disponible.");
  navigator.geolocation.getCurrentPosition(
    (pos) => carte.flyTo([pos.coords.latitude, pos.coords.longitude], 14, { duration: 0.8 }),
    () => alert("Impossible de te localiser (autorisation refusée ?).")
  );
});

// ---------- Ajout d'un lieu ----------
const dialogue = document.getElementById("add-dialog");
const formulaire = document.getElementById("add-form");

document.getElementById("add-btn").addEventListener("click", () => {
  positionAjout = null;
  document.getElementById("add-coords").textContent = "touche la carte";
  formulaire.reset();
  dialogue.returnValue = "";
  dialogue.showModal();
});

// Le dialogue se ferme le temps de cliquer sur la carte, puis se rouvre
document.querySelector("#add-form .hint").addEventListener("click", () => dialogue.close("placer"));
carte.on("click", (e) => {
  if (!dialogue.open && dialogue.returnValue !== "placer") return;
  positionAjout = e.latlng;
  if (marqueurAjout) marqueurAjout.remove();
  marqueurAjout = L.marker(e.latlng).addTo(carte);
  document.getElementById("add-coords").textContent =
    `${e.latlng.lat.toFixed(4)}, ${e.latlng.lng.toFixed(4)}`;
  if (!dialogue.open) dialogue.showModal();
});

dialogue.addEventListener("close", () => {
  if (dialogue.returnValue !== "ok") {
    if (dialogue.returnValue === "cancel" && marqueurAjout) marqueurAjout.remove();
    return;
  }
  const d = Object.fromEntries(new FormData(formulaire));
  const centre = carte.getCenter();
  const nouveau = {
    id: Date.now(),
    type: d.type,
    nom: d.nom,
    categorie: d.categorie,
    frequence: d.frequence,
    date: d.date || dateISO(new Date()),
    jours: d.frequence === "recurrent" ? [new Date().getDay()] : [],
    horaires: d.horaires,
    adresse: d.adresse,
    description: d.description,
    contact: "",
    lat: positionAjout?.lat ?? centre.lat,
    lng: positionAjout?.lng ?? centre.lng,
  };
  lieux.push(nouveau);
  sauverLieuxAjoutes();
  if (marqueurAjout) marqueurAjout.remove();
  remplirCategories();
  ouvrirFiche(nouveau);
});

function chargerLieuxAjoutes() {
  try { return JSON.parse(localStorage.getItem(STOCKAGE)) || []; }
  catch { return []; }
}

function sauverLieuxAjoutes() {
  const ajoutes = lieux.filter((l) => !LIEUX_DEMO.some((d) => d.id === l.id));
  localStorage.setItem(STOCKAGE, JSON.stringify(ajoutes));
}

// ---------- Démarrage ----------
remplirCategories();
afficher();
