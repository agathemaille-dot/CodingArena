/* =========================================================
   LilleAsso : données (faciles à modifier)
   - APP_NAME : le nom du site, changeable ici
   - CAUSES, RYTHMES, DISPOS, ZONES, MISSIONS, PUBLICS, CADRES : les réponses du questionnaire
   - THEMES, TYPES : thématiques et engagement des événements (carte, formulaire organisateur, base)
   - QUARTIERS : lieux proposés dans le formulaire organisateur
   - EVENEMENTS : vrais événements, vérifiés sur la page indiquée dans « source »
   ========================================================= */

const APP_NAME = "LocalisAsso";

// Couleurs foncées pour rester lisibles sur fond clair
const THEMES = [
  { id: "sport", label: "Sport", icone: "bike", couleur: "#2E7DB5", detail: "Courses, tournois, sport solidaire" },
  { id: "ecologie", label: "Écologie", icone: "leaf", couleur: "#3E8E4F", detail: "Nature, nettoyage, climat" },
  { id: "social", label: "Social & Solidarité", icone: "hand-heart", couleur: "#C4553A", detail: "Aide alimentaire, isolement" },
  { id: "culture", label: "Culture", icone: "palette", couleur: "#8E4BB0", detail: "Festivals, musique, expos" },
  { id: "animaux", label: "Animaux", icone: "paw-print", couleur: "#B7791F", detail: "Refuges, adoption, faune" },
  { id: "education", label: "Éducation", icone: "graduation-cap", couleur: "#2C7A7B", detail: "Soutien scolaire, jeunesse" },
];

const TYPES = [
  { id: "ponctuel", label: "Ponctuel", icone: "calendar-check", couleur: "#E07A5F", detail: "Une date, quand je veux" },
  { id: "regulier", label: "Régulier", icone: "repeat", couleur: "#C4553A", detail: "Un engagement suivi" },
];

/* ---------- Réponses du questionnaire ----------
   neutre: true = « pas de préférence » : la question ne filtre pas */

// 1. Causes (choix multiple)
const CAUSES = [
  { id: "solidarite", label: "Solidarité & lutte contre la précarité" },
  { id: "alimentaire", label: "Aide alimentaire" },
  { id: "ecologie", label: "Écologie & environnement" },
  { id: "animaux", label: "Protection animale" },
  { id: "education", label: "Éducation & soutien scolaire" },
  { id: "sport", label: "Sport & loisirs" },
  { id: "sante", label: "Santé & handicap" },
  { id: "lien-social", label: "Lien social & lutte contre l'isolement" },
];

// 2. Rythme (choix unique) ; niveau : 0 = ponctuel, 1 = chaque mois, 2 = chaque semaine
const RYTHMES = [
  { id: "decouverte", label: "Une mission ponctuelle, pour découvrir", niveau: 0 },
  { id: "annee", label: "Quelques fois dans l'année (collectes, événements)", niveau: 0 },
  { id: "mois", label: "1 à 2 fois par mois", niveau: 1 },
  { id: "semaine", label: "Une fois par semaine", niveau: 2 },
  { id: "plusieurs", label: "Plusieurs fois par semaine", niveau: 2 },
];

// 3. Disponibilités (choix multiple) ; la soirée commence à 18 h
const DISPOS = [
  { id: "semaine-jour", label: "En semaine, en journée" },
  { id: "semaine-soir", label: "En semaine, en soirée" },
  { id: "weekend", label: "Le week-end" },
  { id: "flexible", label: "Flexible selon les besoins", neutre: true },
];

// 4. Zone (choix unique)
const ZONES = [
  { id: "lille", label: "Lille centre uniquement", icone: "map-pin", couleur: "#C4553A" },
  { id: "mel", label: "Toute la MEL", icone: "map", couleur: "#2E7DB5", detail: "Lille, Roubaix, Tourcoing, Villeneuve-d'Ascq…" },
];

// 5. Types de mission (choix multiple)
const MISSIONS = [
  { id: "accueil", label: "Accueil et écoute" },
  { id: "maraude", label: "Maraude et accompagnement" },
  { id: "distribution", label: "Distribution alimentaire ou matérielle" },
  { id: "devoirs", label: "Aide aux devoirs et mentorat" },
  { id: "ateliers", label: "Animation d'ateliers (créatifs, sportifs, cuisine…)" },
  { id: "stand", label: "Tenue de stand et sensibilisation" },
];

// 6. Publics (choix multiple)
const PUBLICS = [
  { id: "jeunes", label: "Adolescents et jeunes" },
  { id: "adultes", label: "Adultes en difficulté" },
  { id: "familles", label: "Familles" },
  { id: "ages", label: "Personnes âgées" },
  { id: "handicap", label: "Personnes en situation de handicap" },
  { id: "animaux", label: "Animaux" },
  { id: "environnement", label: "Environnement (sans public spécifique)" },
  { id: "indifferent", label: "Sans préférence", neutre: true },
];

// 7. Cadres (choix multiple)
const CADRES = [
  { id: "exterieur", label: "En extérieur (rue, parcs, nature)" },
  { id: "ecole", label: "En école ou centre social" },
  { id: "sante", label: "En EHPAD ou établissement de santé" },
  { id: "evenements", label: "Sur des événements publics (collectes, stands, festivals)" },
  { id: "indifferent", label: "Peu importe", neutre: true },
];

// Questionnaire : missions, publics et cadres PROPOSÉS selon les causes choisies
// (les réponses « Sans préférence » / « Peu importe » restent toujours proposées).
// Le profil, lui, affiche toutes les options. Sert aussi à la mise en avant des événements.
const LIENS_CAUSES = {
  solidarite: { missions: ["accueil", "maraude", "distribution", "ateliers", "stand"], publics: ["adultes", "familles", "jeunes", "ages"], cadres: ["exterieur", "ecole", "evenements"] },
  alimentaire: { missions: ["accueil", "maraude", "distribution", "ateliers", "stand"], publics: ["adultes", "familles"], cadres: ["exterieur", "ecole", "evenements"] },
  ecologie: { missions: ["ateliers", "stand"], publics: ["environnement", "jeunes", "familles"], cadres: ["exterieur", "ecole", "evenements"] },
  animaux: { missions: ["accueil", "stand", "ateliers"], publics: ["animaux"], cadres: ["exterieur", "evenements"] },
  education: { missions: ["devoirs", "ateliers"], publics: ["jeunes", "familles"], cadres: ["ecole", "evenements"] },
  sport: { missions: ["ateliers", "stand"], publics: ["jeunes", "familles", "handicap"], cadres: ["exterieur", "evenements"] },
  sante: { missions: ["accueil", "ateliers", "stand"], publics: ["handicap", "ages"], cadres: ["sante", "evenements"] },
  "lien-social": { missions: ["accueil", "ateliers", "stand", "maraude"], publics: ["ages", "familles", "jeunes", "adultes", "handicap"], cadres: ["sante", "ecole", "evenements", "exterieur"] },
};

// Thématique (couleur et icône sur la carte) déduite de la 1re cause d'un événement publié
const THEME_DE_CAUSE = { solidarite: "social", alimentaire: "social", "lien-social": "social", sante: "social", ecologie: "ecologie", animaux: "animaux", education: "education", sport: "sport" };

// zone : "lille" pour Lille intra-muros, "mel" pour le reste de la métropole
const QUARTIERS = [
  { nom: "Vieux-Lille", lat: 50.6409, lng: 3.0626, zone: "lille" },
  { nom: "Lille Centre", lat: 50.6366, lng: 3.0635, zone: "lille" },
  { nom: "Wazemmes", lat: 50.6265, lng: 3.0505, zone: "lille" },
  { nom: "Citadelle / Vauban", lat: 50.6403, lng: 3.0447, zone: "lille" },
  { nom: "Bois-Blancs", lat: 50.6355, lng: 3.0335, zone: "lille" },
  { nom: "Euralille", lat: 50.638, lng: 3.075, zone: "lille" },
  { nom: "Fives", lat: 50.633, lng: 3.089, zone: "lille" },
  { nom: "Moulins", lat: 50.622, lng: 3.07, zone: "lille" },
  { nom: "Lille-Sud", lat: 50.6115, lng: 3.0545, zone: "lille" },
  { nom: "Roubaix", lat: 50.6905, lng: 3.1817, zone: "mel" },
  { nom: "Tourcoing", lat: 50.7239, lng: 3.1612, zone: "mel" },
  { nom: "Villeneuve-d'Ascq", lat: 50.6233, lng: 3.145, zone: "mel" },
  { nom: "Marcq-en-Barœul", lat: 50.6714, lng: 3.0975, zone: "mel" },
  { nom: "Lambersart", lat: 50.65, lng: 3.025, zone: "mel" },
];

/* Format d'un événement :
   { id, titre, asso, description, date: "AAAA-MM-JJ", heure: "HH:MM" | null, heureFin, lieu, quartier,
     lat, lng, prix (0 = gratuit, null = non communiqué), recurrence (texte facultatif), filtres: { themes: [...], type: "ponctuel" | "regulier", zone: "lille" | "mel",
       causes: [...], missions: [...], publics: [...], cadres: [...] }  (ids des listes du questionnaire ci-dessus),
     lien (inscription / site officiel), source (page où la date a été vérifiée),
     image (image publiée par la page source), credit, logo (true si l'image est un logo) } */
const EVENEMENTS = [
  {
    titre: "Week-end Téléthon 2026 : journée du dimanche",
    asso: "Collectif interassociatif Téléthon 2026, au profit de l'AFM-Téléthon",
    description: "Le matin : activités sport-santé, bar à ongles solidaire et ateliers créatifs. L'après-midi : spectacle musical, tombola et animations en famille. Une partie des recettes va à l'AFM-Téléthon.",
    date: "2026-12-06", heure: "10:00", heureFin: "17:00",
    lieu: "Salle Courmont, 2 rue Courmont, 59000 Lille", quartier: "Moulins", lat: 50.6194, lng: 3.0653,
    prix: 0, filtres: { themes: ["social", "sport"], type: "ponctuel", zone: "lille",
      causes: ["sante", "sport", "solidarite"], missions: ["ateliers", "stand"], publics: ["familles", "handicap"], cadres: ["evenements"] },
    image: "https://www.lille.fr/var/www/storage/images/mediatheque/mairie-de-lille/images-openagenda/telethon-2026/4170713-1-fre-FR/Telethon-2026.jpg", credit: "Ville de Lille",
    lien: "https://www.lille.fr/Evenements/Telethon-2026", source: "https://www.lille.fr/Evenements/Telethon-2026",
  },
  {
    titre: "Trophées de l'engagement 2026",
    asso: "Ville de Lille / Maison des Associations",
    description: "Cérémonie qui récompense les bénévoles et les initiatives associatives de Lille, Lomme et Hellemmes. Les lauréats ont été choisis par un jury citoyen.",
    date: "2026-12-07", heure: "18:30", heureFin: "20:30",
    lieu: "Hôtel de Ville de Lille, place Augustin Laurent, 59000 Lille", quartier: "Lille Centre", lat: 50.6309, lng: 3.0706,
    prix: null, filtres: { themes: ["social"], type: "ponctuel", zone: "lille",
      causes: ["solidarite", "lien-social"], missions: ["accueil"], publics: [], cadres: ["evenements"] },
    image: "https://www.lille.fr/var/www/storage/images/mediatheque/mairie-de-lille/images-openagenda/trophees-de-l-engagement-2026/4173003-1-fre-FR/Trophees-de-l-engagement-2026.jpg", credit: "Ville de Lille",
    lien: "https://www.lille.fr/Evenements/Trophees-de-l-engagement-2026", source: "https://www.lille.fr/Evenements/Trophees-de-l-engagement-2026",
  },
  {
    titre: "Petit-déjeuner solidaire du mardi",
    asso: "Entourage Hauts-de-France",
    description: "Chaque mardi matin, des bénévoles animent un petit-déjeuner qui réunit habitants et personnes sans abri ou en précarité, pour recréer du lien et rompre l'isolement.",
    date: "2026-12-08", heure: "08:30", heureFin: "10:30",
    lieu: "Salle de la Margelle, passage du Marché, 59000 Lille", quartier: "Wazemmes", lat: 50.6267, lng: 3.0511,
    prix: 0, filtres: { themes: ["social"], type: "regulier", zone: "lille",
      causes: ["solidarite", "alimentaire", "lien-social"], missions: ["accueil", "distribution"], publics: ["adultes"], cadres: [] }, recurrence: "Chaque mardi",
    image: "https://jeveuxaider.fra1.digitaloceanspaces.com/public/production/55385/KTIAIF19Emchp2ScCOLK2gKcFoEXz2.png?v=1737383842", credit: "Entourage Hauts-de-France", logo: true,
    lien: "https://www.jeveuxaider.gouv.fr/missions-benevolat/51059/benevolat-entourage-hauts-de-france-8", source: "https://www.jeveuxaider.gouv.fr/missions-benevolat/51059/benevolat-entourage-hauts-de-france-8",
  },
  {
    titre: "Brunch solidaire (5e édition)",
    asso: "Maison de Quartier Wazemmes (organisateur non précisé)",
    description: "Journée conviviale avant les fêtes : brunch sucré-salé, coupe de cheveux gratuite (places limitées), stands beauté et bien-être.",
    date: "2026-12-10", heure: "09:00", heureFin: "17:00",
    lieu: "Maison de Quartier Wazemmes, 36 rue d'Eylau, 59000 Lille", quartier: "Wazemmes", lat: 50.6229, lng: 3.0477,
    prix: null, filtres: { themes: ["social"], type: "ponctuel", zone: "lille",
      causes: ["solidarite", "alimentaire", "lien-social"], missions: ["accueil", "distribution"], publics: ["familles", "adultes"], cadres: ["ecole"] },
    image: "https://www.lille.fr/var/www/storage/images/mediatheque/mairie-de-lille/images-openagenda/brunch-solidaire-5eme-edition/4167078-1-fre-FR/BRUNCH-SOLIDAIRE-5eme-edition.jpg", credit: "Ville de Lille",
    lien: "https://www.lille.fr/Evenements/Brunch-solidaire", source: "https://www.lille.fr/Evenements/Brunch-solidaire",
  },
  {
    titre: "Plantation citoyenne au site Maryse Bastié",
    asso: "Ville de Lille",
    description: "Matinée ouverte à tous pour planter vivaces et bulbes et favoriser la biodiversité du quartier. Outils fournis, chaque participant repart avec une plante.",
    date: "2026-12-12", heure: "10:00", heureFin: "12:00",
    lieu: "Complexe sportif Maryse Bastié, 10 rue Paul Ramadier, 59800 Lille", quartier: "Vieux-Lille", lat: 50.6482, lng: 3.0617,
    prix: null, filtres: { themes: ["ecologie"], type: "ponctuel", zone: "lille",
      causes: ["ecologie"], missions: ["ateliers"], publics: ["environnement"], cadres: ["exterieur"] },
    image: "https://www.lille.fr/var/www/storage/images/mediatheque/mairie-de-lille/images-openagenda/plantation-citoyenne-au-site-maryse-bastie/4173085-1-fre-FR/Plantation-citoyenne-au-site-Maryse-Bastie.jpg", credit: "Ville de Lille",
    lien: "https://www.lille.fr/Actualites/Plantations-citoyennes-2026-2027", source: "https://www.lille.fr/Evenements/Plantation-citoyenne-au-site-Maryse-Bastie",
  },
  {
    titre: "Marché de Noël éthique et solidaire",
    asso: "Le Partenariat",
    description: "Associations et artisans proposent des cadeaux éthiques et présentent leurs projets solidaires, avec un espace immersif de 300 m² sur la culture sénégalaise.",
    date: "2026-12-12", heure: "14:00", heureFin: "18:00",
    lieu: "Centre Gaïa, 71 rue Victor Renard, 59000 Lille", quartier: "Lille-Sud", lat: 50.6113, lng: 3.0652,
    prix: 0, filtres: { themes: ["culture", "social"], type: "ponctuel", zone: "lille",
      causes: ["solidarite", "ecologie"], missions: ["stand"], publics: [], cadres: ["evenements"] },
    image: "https://www.lepartenariat.org/wp-content/uploads/2026/10/Marche-de-Noel-2026.jpg", credit: "Le Partenariat",
    lien: "https://www.lepartenariat.org/marche-noel-ethique-solidaire-lille-2026/", source: "https://www.lille.fr/Lille-Sud/content/view/full/448197",
  },
  {
    titre: "Permanence réparation vélo",
    asso: "Les Jantes du Nord",
    description: "Des bénévoles aident à faire les petites réparations et l'entretien de votre vélo, sans rendez-vous. Réservé aux adhérents : adhésion annuelle 20 € (tarif réduit 10 €).",
    date: "2026-12-16", heure: "17:00", heureFin: "20:00",
    lieu: "Maison des Droits de l'Homme Nelson Mandela, 96 chaussée de l'Hôtel de Ville, 59650 Villeneuve-d'Ascq", quartier: "Villeneuve-d'Ascq", lat: 50.6188, lng: 3.1323,
    prix: 20, filtres: { themes: ["ecologie", "sport"], type: "regulier", zone: "mel",
      causes: ["ecologie", "sport"], missions: ["ateliers"], publics: ["environnement"], cadres: [] },
    image: "https://img.openagenda.com/main/d4158e2756ae4ba1bedbecc0e2202239.base.image.jpg", credit: "Ville de Villeneuve d'Ascq",
    lien: "https://www.villeneuvedascq.fr/agenda/194/evenement/36207583/permanence-16-decembre-reparation-velo-avec-les-jantes-du-nord", source: "https://www.villeneuvedascq.fr/agenda/194/evenement/36207583/permanence-16-decembre-reparation-velo-avec-les-jantes-du-nord",
  },
  {
    titre: "Repair Café de Lille Moulins",
    asso: "Maison Régionale de l'Environnement et des Solidarités (MRES)",
    description: "Repair Café gratuit chaque mois : les bénévoles accueillent le public ou aident à réparer les objets cassés pour leur éviter la poubelle.",
    date: "2026-12-17", heure: "17:30", heureFin: "19:30",
    lieu: "Maison de quartier, 1 rue Armand Carrel, 59000 Lille", quartier: "Moulins", lat: 50.6179, lng: 3.074,
    prix: 0, filtres: { themes: ["ecologie"], type: "regulier", zone: "lille",
      causes: ["ecologie", "lien-social"], missions: ["ateliers", "accueil"], publics: ["environnement"], cadres: ["ecole"] }, recurrence: "Le 3e jeudi du mois",
    image: "https://jeveuxaider.fra1.digitaloceanspaces.com/public/production/88272/JLNqtc3qgEKGBY2dnjDisGEpXSj6bC.png?v=1739009334", credit: "MRES", logo: true,
    lien: "https://www.jeveuxaider.gouv.fr/missions-benevolat/101934/benevolat-maison-regionale-de-lenvironnement-et-des-solidarites-3", source: "https://www.jeveuxaider.gouv.fr/missions-benevolat/101934/benevolat-maison-regionale-de-lenvironnement-et-des-solidarites-3",
  },
  {
    titre: "Noël solidaire des animaux",
    asso: "Félins d'Ici et d'Ailleurs & L'Arbre à Chats",
    description: "Sur le Village de Noël, tombola et objets faits main au profit des chats libres et errants : l'argent sert à les nourrir et les soigner. Jusqu'au 30 décembre (fermé le 25).",
    date: "2026-12-18", heure: "11:00", heureFin: "22:00",
    lieu: "Village de Noël, place Rihour, 59000 Lille", quartier: "Lille Centre", lat: 50.6358, lng: 3.0632,
    prix: null, filtres: { themes: ["animaux"], type: "ponctuel", zone: "lille",
      causes: ["animaux"], missions: ["stand"], publics: ["animaux"], cadres: ["evenements", "exterieur"] },
    image: "https://www.lille.fr/var/www/storage/images/mediatheque/mairie-de-lille/images-openagenda/noel-solidaire-des-animaux/4163779-1-fre-FR/Noel-solidaire-des-animaux.jpg", credit: "Ville de Lille",
    lien: "https://www.lille.fr/Evenements/Noel-solidaire-des-animaux", source: "https://www.lille.fr/Evenements/Noel-solidaire-des-animaux",
  },
  {
    titre: "Réveillon de Noël solidaire du Bus Magique",
    asso: "Le Bus Magique (initiative citoyenne bénévole)",
    description: "Soirée de Noël gratuite avec repas partagé, musique live et jeux, pour les personnes isolées ou en difficulté et tous ceux qui veulent un moment chaleureux. Inscription obligatoire (60 places).",
    date: "2026-12-24", heure: "18:00", heureFin: "23:00",
    lieu: "Bus Magique, avenue Cuvier, 59800 Lille", quartier: "Vauban-Esquermes", lat: 50.6388, lng: 3.0518,
    prix: 0, filtres: { themes: ["social"], type: "ponctuel", zone: "lille",
      causes: ["solidarite", "alimentaire", "lien-social"], missions: ["accueil", "distribution"], publics: ["adultes"], cadres: ["evenements"] },
    image: "https://www.lille.fr/var/www/storage/images/mediatheque/mairie-de-lille/images-openagenda/reveillon-de-noel-solidaire-du-bus-magique/4173945-1-fre-FR/Reveillon-de-noel-solidaire-du-Bus-Magique.jpg", credit: "Ville de Lille",
    lien: "https://framaforms.org/reveillon-solidaire-2026-1795440892", source: "https://www.lille.fr/Evenements/Reveillon-de-noel-solidaire-du-Bus-Magique",
  },
  {
    titre: "Réveillon 2027 : un grand moment de partage pour tous",
    asso: "Les Affranchis",
    description: "Réveillon solidaire et dansant avec repas complet, boisson et soirée musicale. Seul, en famille ou entre amis. Réservation par téléphone, places limitées.",
    date: "2026-12-31", heure: "18:00", heureFin: null,
    lieu: "Foyer Belfort, boulevard de Belfort, 59100 Roubaix", quartier: "Roubaix", lat: 50.6899, lng: 3.1856,
    prix: 30, filtres: { themes: ["social", "culture"], type: "ponctuel", zone: "mel",
      causes: ["lien-social", "solidarite"], missions: ["accueil"], publics: ["adultes", "familles"], cadres: ["evenements"] },
    image: "https://img.openagenda.com/main/fe9d06e10f59402187359f5d73aca4a1.base.image.jpg", credit: "Métropole Européenne de Lille",
    lien: "https://www.lillemetropole.fr/evenements/reveillon-2027-un-grand-moment-de-partage-pour-tous", source: "https://www.lillemetropole.fr/evenements/reveillon-2027-un-grand-moment-de-partage-pour-tous",
  },
  {
    titre: "Forum des métiers : témoigner auprès de collégiens",
    asso: "Apprentis d'Auteuil",
    description: "Des bénévoles présentent leur métier et leur parcours à des collégiens en risque de décrochage et les conseillent sur leur orientation, autour de tables thématiques. L'après-midi.",
    date: "2027-01-15", heure: null, heureFin: null,
    lieu: "Collège Ressources Saint-Jacques, 1255 rue Faidherbe, 59134 Fournes-en-Weppes", quartier: "Fournes-en-Weppes", lat: 50.5842, lng: 2.8898,
    prix: 0, filtres: { themes: ["education"], type: "ponctuel", zone: "mel",
      causes: ["education"], missions: ["devoirs"], publics: ["jeunes"], cadres: ["ecole"] },
    image: "https://jeveuxaider.fra1.digitaloceanspaces.com/public/production/5043/DIwk7Ght90CBMhQCkH4wcb1Ksr6GVd.jpg?v=1737381661", credit: "Apprentis d'Auteuil", logo: true,
    lien: "https://www.jeveuxaider.gouv.fr/missions-benevolat/111638/benevolat-apprentis-dauteuil-289", source: "https://www.jeveuxaider.gouv.fr/missions-benevolat/111638/benevolat-apprentis-dauteuil-289",
  },
].map((e, i) => ({ id: `ev-${i + 1}`, ...e }));
