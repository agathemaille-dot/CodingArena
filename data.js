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
   - date        : dansJours(nombre de jours à partir d'aujourd'hui, "HH:MM")
   - themes      : 1 ou 2 ids parmi FILTRES.themes
   - engagement  : "ponctuel" ou "regulier"
   - prix        : 0 = gratuit, sinon montant en euros
   - zone        : "lille" ou "mel"
   - lien        : site officiel (l'inscription se fait là-bas)
   ------------------------------------------------------------ */
const EVENEMENTS_INITIAUX = [
  {
    id: "evt-01",
    titre: "Collecte alimentaire d'hiver",
    asso: "Les Restos du Cœur",
    description: "Rejoignez les bénévoles à l'entrée du centre commercial pour collecter des denrées non périssables (conserves, pâtes, produits d'hygiène, aliments pour bébé). Créneaux de 2 heures, accueil et brief sur place. Aucune expérience nécessaire.",
    date: dansJours(1, "10:00"),
    lieu: "Centre commercial Euralille, entrée principale",
    quartier: "Euralille",
    zone: "lille",
    lat: 50.6366, lng: 3.0758,
    prix: 0,
    themes: ["social"],
    engagement: "ponctuel",
    lien: "https://www.restosducoeur.org"
  },
  {
    id: "evt-02",
    titre: "Maraude du soir auprès des sans-abri",
    asso: "Croix-Rouge française",
    description: "Distribution de boissons chaudes, de repas et de kits d'hygiène autour de la gare. Les nouveaux bénévoles sont accompagnés par un binôme expérimenté. Engagement souhaité : un soir par semaine.",
    date: dansJours(1, "20:00"),
    lieu: "Parvis de la gare Lille-Flandres",
    quartier: "Lille Centre",
    zone: "lille",
    lat: 50.6365, lng: 3.0704,
    prix: 0,
    themes: ["social"],
    engagement: "regulier",
    lien: "https://www.croix-rouge.fr"
  },
  {
    id: "evt-03",
    titre: "Heure du conte pour les enfants",
    asso: "Lire et Grandir à Lille",
    description: "Lecture d'albums jeunesse à voix haute pour les 4-8 ans, suivie d'un petit atelier dessin. Nous cherchons aussi des lecteurs bénévoles pour les prochaines séances.",
    date: dansJours(1, "15:00"),
    lieu: "Gare Saint-Sauveur, 17 boulevard Jean-Baptiste Lebas",
    quartier: "Saint-Sauveur",
    zone: "lille",
    lat: 50.6291, lng: 3.0725,
    prix: 0,
    themes: ["culture", "education"],
    engagement: "ponctuel",
    lien: "https://www.jeveuxaider.gouv.fr"
  },
  {
    id: "evt-04",
    titre: "Tri des dons à l'entrepôt",
    asso: "Banque Alimentaire du Nord",
    description: "Aidez à trier et conditionner les produits collectés avant leur redistribution aux associations partenaires. Chaussures fermées conseillées. Café offert aux bénévoles !",
    date: dansJours(1, "14:00"),
    lieu: "Zone d'activité de Lomme",
    quartier: "Lomme",
    zone: "mel",
    lat: 50.6440, lng: 2.9870,
    prix: 0,
    themes: ["social"],
    engagement: "ponctuel",
    lien: "https://www.banquealimentaire.org"
  },
  {
    id: "evt-05",
    titre: "Grand nettoyage de la Citadelle",
    asso: "Collectif Deûle Propre",
    description: "Ramassage des déchets le long des berges de la Deûle et dans le Bois de Boulogne. Gants, sacs et pinces fournis. Pesée des déchets collectés en fin de matinée et verre de l'amitié.",
    date: dansJours(2, "09:30"),
    lieu: "Entrée de la Citadelle, avenue du 43e Régiment d'Infanterie",
    quartier: "Citadelle / Bois de Boulogne",
    zone: "lille",
    lat: 50.6407, lng: 3.0442,
    prix: 0,
    themes: ["ecologie"],
    engagement: "ponctuel",
    lien: "https://www.jeveuxaider.gouv.fr"
  },
  {
    id: "evt-06",
    titre: "Soutien scolaire collège",
    asso: "Afev Lille",
    description: "Accompagnez un collégien dans ses devoirs et sa motivation, 2 heures par semaine. Formation des bénévoles assurée par l'association. Idéal pour les étudiants.",
    date: dansJours(2, "17:00"),
    lieu: "Centre social de Lille-Sud",
    quartier: "Lille-Sud",
    zone: "lille",
    lat: 50.6127, lng: 3.0596,
    prix: 0,
    themes: ["education", "social"],
    engagement: "regulier",
    lien: "https://www.afev.org"
  },
  {
    id: "evt-07",
    titre: "Course solidaire de la Citadelle",
    asso: "Courir pour l'Espoir",
    description: "Boucle de 5 ou 10 km autour de la Citadelle. L'intégralité des inscriptions est reversée à la recherche contre les maladies rares. Ouvert à tous les niveaux, marcheurs bienvenus.",
    date: dansJours(3, "10:00"),
    lieu: "Champ de Mars, boulevard de la Liberté",
    quartier: "Vauban-Esquermes",
    zone: "lille",
    lat: 50.6375, lng: 3.0530,
    prix: 8,
    themes: ["sport"],
    engagement: "ponctuel",
    lien: "https://www.jeveuxaider.gouv.fr"
  },
  {
    id: "evt-08",
    titre: "Atelier réparation de vélos",
    asso: "Les Clés de la Deûle",
    description: "Apprenez à réparer vous-même votre vélo (crevaison, freins, dérailleur) avec les mécaniciens bénévoles. Outils sur place. Participation libre à partir de 2 € pour l'achat de pièces.",
    date: dansJours(3, "18:00"),
    lieu: "Rue des Bois-Blancs",
    quartier: "Bois-Blancs",
    zone: "lille",
    lat: 50.6352, lng: 3.0281,
    prix: 2,
    themes: ["ecologie", "sport"],
    engagement: "regulier",
    lien: "https://www.jeveuxaider.gouv.fr"
  },
  {
    id: "evt-09",
    titre: "Braderie solidaire de Wazemmes",
    asso: "Secours populaire français",
    description: "Vêtements, jouets et livres à petits prix au profit des actions de l'association. On recherche aussi des bénévoles pour l'installation (dès 7 h) et la tenue des stands.",
    date: dansJours(4, "09:00"),
    lieu: "Place de la Nouvelle Aventure",
    quartier: "Wazemmes",
    zone: "lille",
    lat: 50.6279, lng: 3.0502,
    prix: 0,
    themes: ["social"],
    engagement: "ponctuel",
    lien: "https://www.secourspopulaire.fr"
  },
  {
    id: "evt-10",
    titre: "Visites de convivialité aux aînés",
    asso: "Petits Frères des Pauvres",
    description: "Rendez visite chaque semaine à une personne âgée isolée de votre quartier : discussions, jeux, petites sorties. Réunion d'information pour les nouveaux bénévoles.",
    date: dansJours(4, "14:30"),
    lieu: "Maison de quartier de Fives",
    quartier: "Fives",
    zone: "lille",
    lat: 50.6299, lng: 3.0890,
    prix: 0,
    themes: ["social"],
    engagement: "regulier",
    lien: "https://www.petitsfreresdespauvres.fr"
  },
  {
    id: "evt-11",
    titre: "Journée adoption au refuge",
    asso: "Refuge des Quatre Pattes",
    description: "Venez rencontrer chiens et chats en attente d'une famille, ou devenez bénévole promeneur. Présentation du parcours d'adoption et des besoins du refuge (dons de croquettes bienvenus).",
    date: dansJours(5, "11:00"),
    lieu: "Refuge, quartier de l'Épeule",
    quartier: "Roubaix",
    zone: "mel",
    lat: 50.6890, lng: 3.1650,
    prix: 0,
    themes: ["animaux"],
    engagement: "ponctuel",
    lien: "https://www.la-spa.fr"
  },
  {
    id: "evt-12",
    titre: "Tournoi de foot inclusif",
    asso: "Moulins Sport Ensemble",
    description: "Tournoi à 5 en équipes mixtes valides / personnes en situation de handicap. Inscription par équipe ou en solo (on vous trouve une équipe). Buvette au profit du club.",
    date: dansJours(5, "14:00"),
    lieu: "Salle de sport des Moulins",
    quartier: "Moulins",
    zone: "lille",
    lat: 50.6198, lng: 3.0697,
    prix: 5,
    themes: ["sport", "social"],
    engagement: "ponctuel",
    lien: "https://www.jeveuxaider.gouv.fr"
  },
  {
    id: "evt-13",
    titre: "Concert caritatif au Vieux-Lille",
    asso: "Musique en Partage",
    description: "Soirée jazz et chanson française avec des musiciens amateurs de la métropole. Les recettes financent des cours de musique gratuits pour les enfants des quartiers prioritaires.",
    date: dansJours(6, "20:30"),
    lieu: "Place aux Oignons",
    quartier: "Vieux-Lille",
    zone: "lille",
    lat: 50.6405, lng: 3.0633,
    prix: 10,
    themes: ["culture"],
    engagement: "ponctuel",
    lien: "https://www.jeveuxaider.gouv.fr"
  },
  {
    id: "evt-14",
    titre: "Permanence d'aide au numérique",
    asso: "Emmaüs Connect",
    description: "Aidez des personnes éloignées du numérique à faire leurs démarches en ligne, créer une adresse mail ou utiliser un smartphone. Une permanence de 3 heures par semaine.",
    date: dansJours(6, "09:30"),
    lieu: "Centre-ville de Tourcoing",
    quartier: "Tourcoing",
    zone: "mel",
    lat: 50.7239, lng: 3.1612,
    prix: 0,
    themes: ["education", "social"],
    engagement: "regulier",
    lien: "https://emmaus-connect.org"
  },
  {
    id: "evt-15",
    titre: "Plantation d'arbres au lac du Héron",
    asso: "Nature en Métropole",
    description: "Participez à la plantation d'une haie champêtre pour accueillir oiseaux et insectes. Matériel fourni, prévoir bottes et vêtements chauds. Activité adaptée aux familles.",
    date: dansJours(7, "10:00"),
    lieu: "Parc du Héron, chemin du lac",
    quartier: "Villeneuve-d'Ascq",
    zone: "mel",
    lat: 50.6355, lng: 3.1470,
    prix: 0,
    themes: ["ecologie"],
    engagement: "ponctuel",
    lien: "https://www.jeveuxaider.gouv.fr"
  }
];
