/* ============================================================
   data.js — Données de LilleAsso (facile à éditer)
   ------------------------------------------------------------
   Ce fichier contient UNIQUEMENT des données :
   - le nom de l'application (APP_NAME)
   - les filtres (thématiques, engagement, budget, zone)
   - les quartiers proposés dans le formulaire organisateur
   - les événements de départ
   Pour ajouter un événement : copier un bloc { ... } dans
   EVENEMENTS_INITIAUX et changer les valeurs.
   ============================================================ */

/* Nom de l'application : changer ici, il est repris partout. */
const APP_NAME = "LilleAsso";

/* ------------------------------------------------------------
   FILTRES
   - id      : identifiant interne (ne pas mettre d'espace)
   - label   : texte affiché
   - icone   : classe FontAwesome (https://fontawesome.com/icons)
   - couleur : couleur du marqueur sur la carte (thématiques)
   ------------------------------------------------------------ */
const FILTRES = {
  themes: {
    titre: "Thématiques",
    question: "Quelles causes vous donnent envie de vous engager ?",
    options: [
      { id: "sport",     label: "Sport",                icone: "fa-person-running",   couleur: "#E07A5F" },
      { id: "ecologie",  label: "Écologie",             icone: "fa-leaf",             couleur: "#5B8E55" },
      { id: "social",    label: "Social / Solidarité",  icone: "fa-hand-holding-heart", couleur: "#C8553D" },
      { id: "culture",   label: "Culture",              icone: "fa-masks-theater",    couleur: "#8E5572" },
      { id: "animaux",   label: "Animaux",              icone: "fa-paw",              couleur: "#B5835A" },
      { id: "education", label: "Éducation",            icone: "fa-book-open",        couleur: "#3D7EA6" }
    ]
  },
  engagement: {
    titre: "Type d'engagement",
    question: "Quel type d'engagement recherchez-vous ?",
    options: [
      { id: "ponctuel", label: "Ponctuel (une fois)",         icone: "fa-bolt" },
      { id: "regulier", label: "Régulier (chaque semaine/mois)", icone: "fa-rotate" }
    ]
  },
  budget: {
    titre: "Budget",
    question: "Quel budget êtes-vous prêt·e à y consacrer ?",
    options: [
      { id: "gratuit", label: "Gratuit", icone: "fa-gift" },
      { id: "payant",  label: "Payant",  icone: "fa-euro-sign" }
    ]
  },
  zone: {
    titre: "Zone",
    question: "Où souhaitez-vous participer ?",
    options: [
      { id: "lille", label: "Lille (tous quartiers)",        icone: "fa-city" },
      { id: "mel",   label: "Métropole (MEL, hors Lille)",   icone: "fa-map" }
    ]
  }
};

/* Ordre des questions du QCM d'accueil (une question par catégorie). */
const ORDRE_QCM = ["themes", "engagement", "budget", "zone"];

/* ------------------------------------------------------------
   QUARTIERS / COMMUNES proposés aux organisateurs.
   Les coordonnées GPS sont celles d'un point central réel.
   zone : "lille" ou "mel" (doit exister dans FILTRES.zone)
   ------------------------------------------------------------ */
const QUARTIERS = [
  { id: "vieux-lille",   nom: "Vieux-Lille",            zone: "lille", lat: 50.6405, lng: 3.0633 },
  { id: "centre",        nom: "Lille Centre",           zone: "lille", lat: 50.6369, lng: 3.0635 },
  { id: "euralille",     nom: "Euralille",              zone: "lille", lat: 50.6366, lng: 3.0758 },
  { id: "citadelle",     nom: "Citadelle / Bois de Boulogne", zone: "lille", lat: 50.6407, lng: 3.0442 },
  { id: "vauban",        nom: "Vauban-Esquermes",       zone: "lille", lat: 50.6330, lng: 3.0450 },
  { id: "wazemmes",      nom: "Wazemmes",               zone: "lille", lat: 50.6279, lng: 3.0502 },
  { id: "bois-blancs",   nom: "Bois-Blancs",            zone: "lille", lat: 50.6352, lng: 3.0281 },
  { id: "moulins",       nom: "Moulins",                zone: "lille", lat: 50.6198, lng: 3.0697 },
  { id: "fives",         nom: "Fives",                  zone: "lille", lat: 50.6299, lng: 3.0890 },
  { id: "saint-sauveur", nom: "Saint-Sauveur",          zone: "lille", lat: 50.6291, lng: 3.0725 },
  { id: "lille-sud",     nom: "Lille-Sud",              zone: "lille", lat: 50.6127, lng: 3.0596 },
  { id: "roubaix",       nom: "Roubaix",                zone: "mel",   lat: 50.6909, lng: 3.1817 },
  { id: "tourcoing",     nom: "Tourcoing",              zone: "mel",   lat: 50.7239, lng: 3.1612 },
  { id: "villeneuve",    nom: "Villeneuve-d'Ascq",      zone: "mel",   lat: 50.6232, lng: 3.1450 },
  { id: "lomme",         nom: "Lomme",                  zone: "mel",   lat: 50.6440, lng: 2.9870 },
  { id: "marcq",         nom: "Marcq-en-Barœul",        zone: "mel",   lat: 50.6720, lng: 3.0960 }
];

/* ------------------------------------------------------------
   Outil de date : renvoie la date "aujourd'hui + n jours"
   au format "AAAA-MM-JJTHH:MM" (heure locale).
   Ainsi les événements de démonstration sont toujours à venir,
   quel que soit le jour où le site est ouvert.
   ------------------------------------------------------------ */
function dansJours(n, heure) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const aaaa = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const jj = String(d.getDate()).padStart(2, "0");
  return `${aaaa}-${mm}-${jj}T${heure}`;
}

/* ------------------------------------------------------------
   ÉVÉNEMENTS DE DÉPART
   Vide : les événements sont publiés par les associations depuis
   l'Espace Association et stockés dans la base Supabase.
   (Format d'un événement : voir les colonnes de la table
   `evenements` dans supabase.sql.)
   ------------------------------------------------------------ */
const EVENEMENTS_INITIAUX = [];
