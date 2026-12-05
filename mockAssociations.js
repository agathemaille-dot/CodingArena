// ITAK : associations de Lille et de la métropole + filtrage

// ============================================================
//  Agenda publié par les associations (relevé le 5 décembre 2026)
//  - evenements : dates précises annoncées sur leurs sites officiels
//  - creneaux   : horaires d'accueil / d'ouverture publiés (jours : 1 = lundi … 7 = dimanche)
//  Une association absente ici n'a rien publié : l'appli affiche alors des créneaux indicatifs.
// ============================================================
const PDF_BLONGIOS = "https://firebasestorage.googleapis.com/v0/b/les-blongios-1289b.appspot.com/o/pdf%2Fchantiers-calendars%2FCalendrier%20S2%202026_compressed.pdf?alt=media&token=ca7d4750-85b6-4ed2-aa37-c456d26f584e";
const AGENDA = {
  3: { creneaux: [
    { jours: [2, 3], debut: null, fin: null, libelle: "Après-midi", detail: "Animations au local, mardi et mercredi après-midi", lien: "https://www.petitsfreresdespauvres.fr/nos-implantations/fraternite-des-hauts-de-france/les-petits-freres-des-pauvres-de-tourcoing/" },
  ] },
  5: { evenements: [
    { date: "2026-12-05", debut: null, titre: "Chantier nature : coupe de ligneux, ouverture de fossés et prairies", lieu: "Marais de Fenain", lien: PDF_BLONGIOS },
    { date: "2026-12-11", debut: null, titre: "Assemblée générale d'hiver", lieu: "MRES, Lille", lien: PDF_BLONGIOS },
    { date: "2026-12-12", debut: null, titre: "Chantier nature : creusement de mare", lieu: "Terril Sainte-Marie, Auberchicourt", lien: PDF_BLONGIOS },
  ] },
  6: { creneaux: [
    { jours: [2, 3, 4, 5], debut: "13:30", fin: "17:30", detail: "Ouverture du refuge", lien: "https://www.la-spa.fr/etablissement/maison-spa-de-tourcoing/" },
    { jours: [6], debut: "10:00", fin: "12:30", detail: "Ouverture du refuge", lien: "https://www.la-spa.fr/etablissement/maison-spa-de-tourcoing/" },
    { jours: [6], debut: "13:30", fin: "17:30", detail: "Ouverture du refuge", lien: "https://www.la-spa.fr/etablissement/maison-spa-de-tourcoing/" },
  ] },
  7: { creneaux: [
    { jours: [1, 2, 3, 4, 5], debut: "09:30", fin: "12:00", detail: "Permanence de l'antenne", lien: "https://afev.org/hauts-france/lille-metropole" },
    { jours: [1, 2, 3, 4, 5], debut: "14:00", fin: "17:30", detail: "Permanence de l'antenne", lien: "https://afev.org/hauts-france/lille-metropole" },
  ] },
  8: { creneaux: [
    { jours: [1, 2, 3, 4], debut: "08:30", fin: "12:30", detail: "Accueil du Comité du Nord", lien: "https://www.ligue-cancer.net/nord" },
    { jours: [1, 2, 3, 4], debut: "13:30", fin: "17:00", detail: "Accueil du Comité du Nord", lien: "https://www.ligue-cancer.net/nord" },
    { jours: [5], debut: "13:30", fin: "16:30", detail: "Accueil du Comité du Nord", lien: "https://www.ligue-cancer.net/nord" },
  ] },
  10: {
    evenements: [
      { date: "2026-12-12", debut: "11:00", fin: "12:00", titre: "Réunion d'information « Devenir bénévole »", lieu: "En visioconférence", lien: "https://benevolat.croix-rouge.fr/association/croix-rouge-de-lille/devenir-benevole-reunion-dinformation-uvsoqbsojvu8" },
    ],
    creneaux: [
      { jours: [1, 2, 3, 4, 5], debut: "09:00", fin: "12:00", detail: "Accueil de l'unité locale", lien: "https://www.croix-rouge.fr/unite-locale-de-lille-metropole" },
      { jours: [1, 2, 3, 4], debut: "14:00", fin: "17:00", detail: "Accueil de l'unité locale", lien: "https://www.croix-rouge.fr/unite-locale-de-lille-metropole" },
    ],
  },
};
// Associations réelles de Lille et de la métropole (MEL).
// Coordonnées relevées sur le site officiel de chaque association (lien dans « source ») en décembre 2026.
// email / telephone = null quand l'association ne publie qu'un formulaire de contact.
const ASSOCIATIONS = [
  {
    nom: "Secours populaire français – Fédération du Nord",
    cause: "Social & Solidarité", causes: ["Social & Solidarité", "Éducation & Jeunesse"],
    ville: "Lille", adresse: "18 rue Cabanis, 59800 Lille", lat: 50.6355, lng: 3.0967,
    email: null, telephone: "03 20 34 41 41",
    site: "https://www.secourspopulaire.fr/59/", inscription: "https://www.secourspopulaire.fr/59/devenir-benevole/",
    description: "Aide alimentaire, vestimentaire et accès aux vacances pour les familles en difficulté du Nord.",
    disponibilites: ["En semaine", "Le week-end", "Missions ponctuelles"],
    competences: ["Action sur le terrain", "Écoute & Accompagnement", "Logistique", "Communication & Événementiel"],
    source: "https://www.secourspopulaire.fr/59/devenir-benevole/",
  },
  {
    nom: "Banque Alimentaire du Nord",
    cause: "Social & Solidarité", causes: ["Social & Solidarité", "Écologie & Environnement"],
    ville: "Lille", adresse: "2ème rue – Bâtiment A, Port fluvial de Lille, 59000 Lille", lat: 50.6345, lng: 3.038,
    email: "ba590@banquealimentaire.org", telephone: "03 20 93 93 93",
    site: "https://ba59.banquealimentaire.org/", inscription: "https://ba59.banquealimentaire.org/devenir-benevole-7188",
    description: "Collecte, tri et redistribution de denrées aux associations d'aide alimentaire, contre le gaspillage.",
    disponibilites: ["En semaine", "Le week-end", "Missions ponctuelles"],
    competences: ["Logistique", "Action sur le terrain", "Administratif & Gestion", "Communication & Événementiel"],
    source: "https://ba59.banquealimentaire.org/",
  },
  {
    nom: "Petits Frères des Pauvres – Tourcoing",
    cause: "Social & Solidarité", causes: ["Social & Solidarité"],
    ville: "Tourcoing", adresse: "96 rue de Lille, 59200 Tourcoing", lat: 50.7227, lng: 3.1527,
    email: null, telephone: "03 20 26 91 45",
    site: "https://www.petitsfreresdespauvres.fr/nos-implantations/fraternite-des-hauts-de-france/les-petits-freres-des-pauvres-de-tourcoing/",
    inscription: "https://www.petitsfreresdespauvres.fr/agir/donner-du-temps/devenir-benevole/",
    description: "Visites et moments conviviaux pour rompre l'isolement des personnes âgées, à domicile ou en établissement.",
    disponibilites: ["En semaine", "Le week-end", "Missions ponctuelles"],
    competences: ["Écoute & Accompagnement", "Communication & Événementiel"],
    source: "https://www.petitsfreresdespauvres.fr/nos-implantations/fraternite-des-hauts-de-france/les-petits-freres-des-pauvres-de-tourcoing/",
  },
  {
    nom: "Habitat et Humanisme Nord-Pas-de-Calais",
    cause: "Social & Solidarité", causes: ["Social & Solidarité"],
    ville: "Croix", adresse: "49 rue des Ogiers, 59170 Croix", lat: 50.6788, lng: 3.1444,
    email: "nord-pas-de-calais@habitat-humanisme.org", telephone: "03 20 52 47 10",
    site: "https://www.habitat-humanisme.org/associations/habitat-humanisme-nord-pas-de-calais/",
    inscription: "https://www.habitat-humanisme.org/benevolat/benevolat-nord-pas-de-calais/",
    description: "Logement et accompagnement de personnes en difficulté : suivi des locataires, petits travaux, animation.",
    disponibilites: ["En semaine", "Missions ponctuelles"],
    competences: ["Écoute & Accompagnement", "Action sur le terrain", "Administratif & Gestion", "Communication & Événementiel"],
    source: "https://www.habitat-humanisme.org/associations/habitat-humanisme-nord-pas-de-calais/",
  },
  {
    nom: "Les Blongios",
    cause: "Écologie & Environnement", causes: ["Écologie & Environnement"],
    ville: "Lille", adresse: "5 rue Jules de Vicq, 59800 Lille", lat: 50.6325, lng: 3.0863,
    email: "contact@lesblongios.fr", telephone: "03 20 53 98 85",
    site: "https://lesblongios.fr/", inscription: null,
    description: "Chantiers nature bénévoles pour entretenir et restaurer les milieux naturels du Nord et du Pas-de-Calais.",
    disponibilites: ["Le week-end", "Missions ponctuelles"],
    competences: ["Action sur le terrain"],
    source: "https://lesblongios.fr/",
  },
  {
    nom: "La SPA – Refuge de Tourcoing",
    cause: "Protection animale", causes: ["Protection animale"],
    ville: "Tourcoing", adresse: "5 place de la Croix Rouge, 59200 Tourcoing", lat: 50.7321, lng: 3.18,
    email: "tourcoing@la-spa.fr", telephone: "03 20 25 54 55",
    site: "https://www.la-spa.fr/etablissement/maison-spa-de-tourcoing/",
    inscription: "https://www.la-spa.fr/sengager/apporter-son-aide/devenir-benevole/offres-de-benevolat/",
    description: "Refuge qui accueille chiens, chats et NAC abandonnés, les soigne et leur cherche une famille.",
    disponibilites: ["En semaine", "Le week-end"],
    competences: ["Action sur le terrain", "Logistique", "Communication & Événementiel"],
    source: "https://www.la-spa.fr/etablissement/maison-spa-de-tourcoing/",
  },
  {
    nom: "AFEV – Antenne Lille Métropole",
    cause: "Éducation & Jeunesse", causes: ["Éducation & Jeunesse", "Social & Solidarité"],
    ville: "Villeneuve-d'Ascq", adresse: "32 bis chemin des Visiteurs, 59650 Villeneuve-d'Ascq", lat: 50.6258, lng: 3.1294,
    email: "lille@afev.org", telephone: "06 14 56 65 79",
    site: "https://afev.org/hauts-france/lille-metropole", inscription: "https://form.jotform.com/202963305824354",
    description: "Mentorat par des étudiants : 2 h par semaine pour accompagner un enfant ou un jeune dans sa scolarité.",
    disponibilites: ["En semaine", "Le soir"],
    competences: ["Écoute & Accompagnement"],
    source: "https://afev.org/hauts-france/lille-metropole",
  },
  {
    nom: "Ligue contre le cancer – Comité du Nord",
    cause: "Santé", causes: ["Santé"],
    ville: "Lille", adresse: "4/6 rue Pierre Dupont, 59000 Lille", lat: 50.6342, lng: 3.0618,
    email: "cd59@ligue-cancer.net", telephone: "03 20 06 06 05",
    site: "https://www.ligue-cancer.net/nord", inscription: null,
    description: "Soutien aux malades et à leurs proches, actions de prévention et collecte de fonds pour la recherche.",
    disponibilites: ["En semaine", "Missions ponctuelles"],
    competences: ["Écoute & Accompagnement", "Communication & Événementiel", "Action sur le terrain"],
    source: "https://www.ligue-cancer.net/sites/default/files/media/downloadable-files/2024-09/Flyer%20accompagnements%20Proches%20Aidants.pdf",
  },
  {
    nom: "Le Non-Lieu",
    cause: "Culture", causes: ["Culture"],
    ville: "Roubaix", adresse: "Usine Cavrois-Mahieu, 117 rue Montgolfier, 59100 Roubaix", lat: 50.6822, lng: 3.1869,
    email: null, telephone: "03 20 80 99 68",
    site: "https://non-lieu.fr/", inscription: "https://non-lieu.fr/contact",
    description: "Lieu culturel dans une ancienne usine textile, qui mêle patrimoine industriel, mémoire et création.",
    disponibilites: ["Le week-end", "Missions ponctuelles"],
    competences: ["Communication & Événementiel", "Action sur le terrain"],
    source: "https://non-lieu.fr/contact",
  },
  {
    nom: "Croix-Rouge française – Unité locale de Lille Métropole",
    cause: "Social & Solidarité", causes: ["Social & Solidarité", "Santé"],
    ville: "Lille", adresse: "10-12 rue Guy de Dampierre, 59800 Lille", lat: 50.6233, lng: 3.0782,
    email: null, telephone: "03 20 16 98 60",
    site: "https://www.croix-rouge.fr/unite-locale-de-lille-metropole",
    inscription: "https://benevolat.croix-rouge.fr/association/croix-rouge-de-lille/devenir-benevole-reunion-dinformation-uvsoqbsojvu8",
    description: "Aide alimentaire, maraudes, cours de français, aide aux devoirs et boutiques solidaires dans la métropole.",
    disponibilites: ["En semaine", "Le soir", "Le week-end", "Missions ponctuelles"],
    competences: ["Action sur le terrain", "Écoute & Accompagnement", "Logistique", "Administratif & Gestion"],
    source: "https://www.croix-rouge.fr/unite-locale-de-lille-metropole",
  },
].map((a, i) => ({ id: i + 1, ...a, evenements: [], creneaux: [], ...AGENDA[i + 1] }));

// ============================================================
//  Référentiels du questionnaire
// ============================================================
const CAUSES = [
  { id: "Social & Solidarité", label: "Social & Solidarité", icone: "HandHeart", couleur: "#C2563A", detail: "Précarité, aide alimentaire, isolement" },
  { id: "Écologie & Environnement", label: "Écologie & Environnement", icone: "Leaf", couleur: "#3F7F62", detail: "Nature, climat, zéro déchet" },
  { id: "Protection animale", label: "Protection animale", icone: "PawPrint", couleur: "#A8641B", detail: "Refuges, adoption, faune sauvage" },
  { id: "Éducation & Jeunesse", label: "Éducation & Jeunesse", icone: "GraduationCap", couleur: "#3D5A98", detail: "Soutien scolaire, animation, insertion" },
  { id: "Santé", label: "Santé", icone: "HeartPulse", couleur: "#B23A5B", detail: "Malades, hôpital, prévention" },
  { id: "Culture", label: "Culture", icone: "Palette", couleur: "#7A4E9E", detail: "Accès à la culture, lecture, arts" },
];

const DISPONIBILITES = [
  { id: "En semaine", label: "En semaine", icone: "CalendarDays", detail: "En journée, du lundi au vendredi" },
  { id: "Le soir", label: "Le soir", icone: "Moon", detail: "Après le travail ou les cours" },
  { id: "Le week-end", label: "Le week-end", icone: "Sun", detail: "Samedi et dimanche" },
  { id: "Missions ponctuelles", label: "Missions ponctuelles", icone: "Zap", detail: "Un événement, une collecte, de temps en temps" },
];

// Centre approximatif de chaque zone (pour calculer les distances)
const ZONES = [
  { id: "lille", label: "Lille Centre", icone: "Landmark", detail: "Vieux-Lille, centre, Wazemmes, Moulins…", lat: 50.6365, lng: 3.0635 },
  { id: "roubaix-tourcoing", label: "Roubaix / Tourcoing", icone: "Factory", detail: "Roubaix, Tourcoing, Wattrelos…", lat: 50.7055, lng: 3.1700 },
  { id: "villeneuve", label: "Villeneuve-d'Ascq", icone: "TreePine", detail: "Cité scientifique, Pont-de-Bois, Hôtel de ville…", lat: 50.6233, lng: 3.1450 },
  { id: "mel", label: "Toute la métropole lilloise", icone: "Map", detail: "Toute la MEL, sans limite de distance", lat: 50.6330, lng: 3.0590 },
];

const DISTANCES = [
  { km: 5, label: "5 km" },
  { km: 10, label: "10 km" },
  { km: 999, label: "20 km et +" },
];

const COMPETENCES = [
  { id: "Action sur le terrain", label: "Action sur le terrain", icone: "HandHelping", detail: "Distributions, maraudes, chantiers" },
  { id: "Administratif & Gestion", label: "Administratif & Gestion", icone: "FileText", detail: "Accueil, comptabilité, dossiers" },
  { id: "Écoute & Accompagnement", label: "Écoute & Accompagnement", icone: "Ear", detail: "Soutien, visites, aide aux démarches" },
  { id: "Communication & Événementiel", label: "Communication & Événementiel", icone: "Megaphone", detail: "Réseaux sociaux, affiches, événements" },
  { id: "Logistique", label: "Logistique", icone: "Truck", detail: "Transport, stocks, tri, collectes" },
];

// ============================================================
//  Filtrage : renvoie les 5 à 6 associations les plus adaptées
// ============================================================
function distanceKm(lat1, lng1, lat2, lng2) {
  const r = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * r) / 2) ** 2 +
    Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lng2 - lng1) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}

function trouverAssociations(criteres, liste = ASSOCIATIONS) {
  const zone = ZONES.find((z) => z.id === criteres.zone) || ZONES.find((z) => z.id === "mel");
  const toutLaMel = zone.id === "mel";
  const communs = (a = [], b = []) => a.filter((x) => b.includes(x)).length;

  const notees = liste.map((asso) => {
    const d = toutLaMel ? null : distanceKm(zone.lat, zone.lng, asso.lat, asso.lng);
    const dansLaZone = toutLaMel || d <= criteres.distance;
    const score =
      (criteres.causes.includes(asso.cause) ? 5 : 0) +              // cause principale
      2 * communs(asso.causes.filter((c) => c !== asso.cause), criteres.causes) + // causes secondaires
      1 * communs(asso.disponibilites, criteres.disponibilites) +
      1.5 * communs(asso.competences, criteres.competences) +
      (dansLaZone ? 3 : -1) -              // une cause qui compte reste devant une asso hors sujet mais proche
      (d || 0) * 0.05;                                               // départage : la plus proche
    return { ...asso, distanceKm: d, score };
  });

  notees.sort((a, b) => b.score - a.score);
  const pertinentes = notees.filter((a) => a.score > 3).length;
  return notees.slice(0, pertinentes >= 6 ? 6 : 5);
}

// Point d'entrée unique pour l'interface. Pour brancher une vraie API plus tard :
//   return fetch("/api/associations/recherche", { method: "POST", body: JSON.stringify(criteres) }).then((r) => r.json());
async function rechercherAssociations(criteres) {
  return trouverAssociations(criteres);
}
