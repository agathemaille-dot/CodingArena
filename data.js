// Vrais événements et marchés à Lille — relevés le 5 décembre 2026.
// Sources : agenda de la Ville de Lille (lille.fr), Oazis (oazis.app), guides des marchés.
// Toujours vérifier auprès de l'organisateur : les informations peuvent changer.
//
// Format d'un lieu :
//   type       : "caritatif" | "producteur"
//   frequence  : "ponctuel" (date "AAAA-MM-JJ", et dateFin si sur plusieurs jours)
//              | "recurrent" (jours : 0 = dimanche, 1 = lundi … 6 = samedi)
//   source     : lien vers la page d'origine
const LIEUX_DEMO = [
  // ---------- 💙 Événements solidaires ----------
  {
    id: 1, type: "caritatif", nom: "Téléthon 2026 — week-end solidaire",
    categorie: "Collecte de dons", frequence: "ponctuel", date: "2026-12-05", dateFin: "2026-12-06",
    horaires: "Samedi 14h - 22h, dimanche 10h - 17h", adresse: "Salle Courmont, 2 rue Courmont, Lille-Moulins",
    lat: 50.61952, lng: 3.06591,
    description: "Guinguette, loto (sur inscription par téléphone), spectacle pour enfants et tombola, au profit de l'AFM-Téléthon. Tout public, entrée libre.",
    organisateur: "Collectif interassociatif Téléthon 2026, avec la Ville de Lille",
    source: "https://www.lille.fr/Evenements/Telethon-2026",
  },
  {
    id: 2, type: "caritatif", nom: "Collecte de boîtes cadeaux solidaires",
    categorie: "Collecte", frequence: "ponctuel", date: "2026-12-05", dateFin: "2026-12-24",
    horaires: "Dépôt des boîtes jusqu'au 24 décembre", adresse: "La Nouvelle Aventure, 356 rue Léon Gambetta, Lille",
    lat: 50.62701, lng: 3.04860,
    description: "Préparez une boîte (quelque chose de chaud, un soin, une gourmandise, un loisir, un mot doux). Elles seront distribuées le 27 décembre sous La Tente des Glaneurs. Une boîte = un billet de tombola.",
    organisateur: "Agenda de Wazemmes",
    source: "https://oazis.app/evenements/collecte-solidaire-au-profit-des-beneficiaires-de-la-tente",
  },
  {
    id: 3, type: "caritatif", nom: "Trophées de l'engagement 2026",
    categorie: "Bénévolat", frequence: "ponctuel", date: "2026-12-07",
    horaires: "18h30 - 20h30", adresse: "Hôtel de Ville, place Augustin Laurent, Lille",
    lat: 50.63102, lng: 3.07093,
    description: "Cérémonie qui met à l'honneur les bénévoles et citoyens engagés de Lille, Lomme et Hellemmes. Ouvert à toutes et tous.",
    organisateur: "Ville de Lille et Maison des Associations",
    source: "https://www.lille.fr/Evenements/Trophees-de-l-engagement-2026",
  },
  {
    id: 4, type: "caritatif", nom: "Téléthon : goûter et vente solidaire",
    categorie: "Collecte de dons", frequence: "ponctuel", date: "2026-12-08", dateFin: "2026-12-10",
    horaires: "Du mardi 16h au jeudi 17h", adresse: "Le Plaza, 91 rue Nationale, Lille",
    lat: 50.63498, lng: 3.05802,
    description: "Goûter, vente solidaire, loto, tombola et repas au profit de l'AFM-Téléthon.",
    organisateur: "Euridis Management",
    source: "https://oazis.app/en/event/telethon-2026-a-lille-gouter-et-vente-solidaire",
  },
  {
    id: 5, type: "caritatif", nom: "Brunch solidaire",
    categorie: "Repas solidaire", frequence: "ponctuel", date: "2026-12-10",
    horaires: "9h - 17h", adresse: "Maison de quartier de Wazemmes, 36 rue d'Eylau, Lille",
    lat: 50.62286, lng: 3.04775,
    description: "5e édition : brunch sucré-salé, coupe de cheveux gratuite (places limitées) et stands beauté et bien-être.",
    organisateur: "",
    source: "https://www.lille.fr/Evenements/Brunch-solidaire",
  },
  {
    id: 6, type: "caritatif", nom: "Bénévolat : retrait et distribution de la Banque alimentaire",
    categorie: "Bénévolat", frequence: "ponctuel", date: "2026-12-10",
    horaires: "À partir de 9h30", adresse: "Banque alimentaire, 2e rue, Port de Lille",
    lat: 50.62993, lng: 3.03574,
    description: "Venez aider à retirer les dons à la Banque alimentaire du Port de Lille, puis à les distribuer aux habitants des lieux d'occupation solidaire.",
    organisateur: "Banque alimentaire",
    source: "https://oazis.app/en/event/retrait-et-distribution-de-la-banque-alimentaire-lille-2026-12-10",
  },
  {
    id: 7, type: "caritatif", nom: "Noël solidaire des animaux",
    categorie: "Vente solidaire", frequence: "ponctuel", date: "2026-12-18", dateFin: "2026-12-30",
    horaires: "11h - 20h30 (22h vendredi et samedi), 18h le 24, fermé le 25", adresse: "Village de Noël, place Rihour, Lille",
    lat: 50.63578, lng: 3.06323,
    description: "Tombola et vente d'objets faits main au profit des chats libres et errants.",
    organisateur: "Félins d'Ici et d'Ailleurs et L'Arbre à Chats",
    source: "https://www.lille.fr/Evenements/Noel-solidaire-des-animaux",
  },
  {
    id: 8, type: "caritatif", nom: "Réveillon de Noël solidaire du Bus Magique",
    categorie: "Repas solidaire", frequence: "ponctuel", date: "2026-12-24",
    horaires: "18h - 23h", adresse: "Bus Magique, 8 avenue Cuvier, Lille",
    lat: 50.63884, lng: 3.05181,
    description: "Réveillon pour les personnes seules, isolées ou en précarité : repas, musique, jeux. Gratuit, sur inscription, 60 places.",
    organisateur: "Le Bus Magique",
    source: "https://www.lille.fr/Evenements/Reveillon-de-noel-solidaire-du-Bus-Magique",
  },

  // ---------- 🟢 Marchés et producteurs (horaires à confirmer) ----------
  {
    id: 11, type: "producteur", nom: "Marché de Wazemmes",
    categorie: "Marché", frequence: "recurrent", jours: [0, 2, 4],
    horaires: "Mardi, jeudi et dimanche, 7h - 14h", adresse: "Place de la Nouvelle Aventure, Lille",
    lat: 50.62615, lng: 3.05024,
    description: "Le grand marché populaire de Lille, avec de nombreux maraîchers et producteurs de la région. Le dimanche est le jour le plus animé.",
    organisateur: "",
    source: "https://www.lonelyplanet.fr/destinations/france/lille/que-faire/le-marche-de-wazemmes",
  },
  {
    id: 12, type: "producteur", nom: "Halles de Wazemmes",
    categorie: "Marché couvert", frequence: "recurrent", jours: [0, 2, 3, 4, 5, 6],
    horaires: "Mardi au samedi 8h - 20h, dimanche 8h - 15h, fermé le lundi", adresse: "Place de la Nouvelle Aventure, Lille",
    lat: 50.62669, lng: 3.04997,
    description: "Marché couvert : fromagers, bouchers, primeurs et spécialités du Nord.",
    organisateur: "",
    source: "https://www.bottin.fr/fiche-locale/bhfegidgbaegfccgbbbb--les-halles-de-wazemmes--lille.htm",
  },
  {
    id: 13, type: "producteur", nom: "Marché du Concert (Vieux-Lille)",
    categorie: "Marché", frequence: "recurrent", jours: [0, 3, 5],
    horaires: "Mercredi, vendredi et dimanche, 7h - 14h", adresse: "Place du Concert, Vieux-Lille",
    lat: 50.64286, lng: 3.06149,
    description: "Marché de quartier plus calme que Wazemmes, avec des producteurs locaux et des stands bio.",
    organisateur: "",
    source: "https://tablejourney.com/france/lille/markets/",
  },
  {
    id: 14, type: "producteur", nom: "Marché Sébastopol",
    categorie: "Marché", frequence: "recurrent", jours: [3, 6],
    horaires: "Mercredi et samedi, 7h - 14h", adresse: "Place Sébastopol, Lille",
    lat: 50.62921, lng: 3.05738,
    description: "Marché de centre-ville : fruits et légumes, fromages, poissonniers et producteurs régionaux.",
    organisateur: "",
    source: "https://www.arrivalguides.com/en/Travelguide/LILLE/shopping/marche-sebastopol-122337",
  },
];
