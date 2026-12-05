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

// ---------- Carte ----------
const carte = L.map("map", { zoomControl: true }).setView(LILLE, 13);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(carte);

const calque = L.layerGroup().addTo(carte);

function icone(type) {
  return L.divIcon({
    className: "",
    html: `<div class="pin ${type}"><span>${type === "caritatif" ? "💙" : "🌱"}</span></div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 30],
  });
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
  return (lieu.jours || []).map((j) => JOURS[j]).join(", ");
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

function afficher() {
  const resultats = lieuxFiltres();

  // Marqueurs
  calque.clearLayers();
  resultats.forEach((lieu) => {
    L.marker([lieu.lat, lieu.lng], { icon: icone(lieu.type) })
      .addTo(calque)
      .bindTooltip(lieu.nom)
      .on("click", () => ouvrirFiche(lieu));
  });

  // Liste
  document.getElementById("count").textContent =
    `${resultats.length} lieu${resultats.length > 1 ? "x" : ""}`;
  const liste = document.getElementById("list");
  if (resultats.length === 0) {
    liste.innerHTML = '<li class="empty">Rien ne correspond à ces filtres.</li>';
    return;
  }
  liste.innerHTML = resultats.map((l) => `
    <li class="${l.type} ${selection?.id === l.id ? "selected" : ""}" data-id="${l.id}">
      <h3>${echapper(l.nom)}</h3>
      <div class="meta">
        <span class="badge ${l.type}">${echapper(l.categorie)}</span>
        <span class="badge gris">${l.frequence === "ponctuel" ? "Ponctuel" : "Récurrent"}</span>
      </div>
      <div class="meta">📅 ${echapper(texteQuand(l))}</div>
    </li>`).join("");
}

function ouvrirFiche(lieu) {
  selection = lieu;
  const fiche = document.getElementById("detail");
  const itineraire = `https://www.openstreetmap.org/directions?to=${lieu.lat}%2C${lieu.lng}`;
  fiche.className = `detail ${lieu.type}`;
  fiche.innerHTML = `
    <button class="close" aria-label="Fermer">✕</button>
    <span class="badge ${lieu.type}">${lieu.type === "caritatif" ? "💙 Solidaire" : "🌱 Producteur local"}</span>
    <span class="badge gris">${echapper(lieu.categorie)}</span>
    <h2>${echapper(lieu.nom)}</h2>
    <p>${echapper(lieu.description)}</p>
    <p>📅 <strong>${echapper(texteQuand(lieu))}</strong>${lieu.frequence === "recurrent" ? " (récurrent)" : ""}</p>
    ${lieu.horaires ? `<p>🕒 ${echapper(lieu.horaires)}</p>` : ""}
    ${lieu.adresse ? `<p>📍 ${echapper(lieu.adresse)}</p>` : ""}
    ${lieu.organisateur ? `<p>👥 ${echapper(lieu.organisateur)}</p>` : ""}
    ${lieu.contact ? `<p>✉️ ${echapper(lieu.contact)}</p>` : ""}
    <div class="actions">
      <a href="${itineraire}" target="_blank" rel="noopener">Y aller</a>
      ${/^https:\/\//.test(lieu.source || "") ? `<a class="secondaire" href="${echapper(lieu.source)}" target="_blank" rel="noopener">Source</a>` : ""}
    </div>`;
  fiche.querySelector(".close").onclick = fermerFiche;
  carte.setView([lieu.lat, lieu.lng], Math.max(carte.getZoom(), 15));
  afficher();
}

function fermerFiche() {
  selection = null;
  document.getElementById("detail").className = "detail hidden";
  afficher();
}

// ---------- Filtres ----------
document.querySelectorAll("#filter-type .chip").forEach((bouton) => {
  bouton.addEventListener("click", () => {
    document.querySelectorAll("#filter-type .chip").forEach((b) => b.classList.remove("active"));
    bouton.classList.add("active");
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
    if (resultat) carte.setView([+resultat.lat, +resultat.lon], 13);
    else alert(`Ville introuvable : ${ville}`);
  } catch {
    alert("La recherche de ville est indisponible pour le moment.");
  }
});

document.getElementById("locate-btn").addEventListener("click", () => {
  if (!navigator.geolocation) return alert("La géolocalisation n'est pas disponible.");
  navigator.geolocation.getCurrentPosition(
    (pos) => carte.setView([pos.coords.latitude, pos.coords.longitude], 14),
    () => alert("Impossible de te localiser (autorisation refusée ?).")
  );
});

// ---------- Ajout d'un lieu ----------
const dialogue = document.getElementById("add-dialog");
const formulaire = document.getElementById("add-form");

document.getElementById("add-btn").addEventListener("click", () => {
  positionAjout = null;
  document.getElementById("add-coords").textContent = "clique sur la carte";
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
