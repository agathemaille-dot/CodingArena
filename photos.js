// Photos des lieux : image d'aperçu (og:image) publiée par la page source de chaque lieu.
// Elles restent hébergées sur le site d'origine et sont créditées dans l'appli (« Photo : site »).
// Relevé le 5 décembre 2026. Un lieu sans photo garde sa couverture colorée.
// Une valeur [url, site] indique une photo prise sur un autre site que la source (ex. site de la ferme).
const PHOTOS_SOURCES = {
  // Photos des fermes, prises sur leur site officiel
  15: ["https://lesserresdespres.com/lesserresdespres/wp-content/uploads/2020/06/Tomas-jardinier.jpg", "lesserresdespres.com"],
  106: ["https://www.vinsdecrenisse.com/templates/yootheme/cache/6c/Les_vins_rouges-6c90b7ee.jpeg", "vinsdecrenisse.com"],
  107: ["https://image.jimcdn.com/app/cms/image/transf/dimension=2000x1500:format=jpg/path/s0c0e4ccbb83aa410/backgroundarea/i3390dc26e93ba4cb/version/1467565137/image.jpg", "lejardinfleurinois.fr"],
  122: ["https://static.wixstatic.com/media/b13466_45177197d5f64510a1e096476b592b2a~mv2.jpg/v1/fill/w_554,h_416,al_c,q_80,usm_0.66_1.00_0.01,enc_avif,quality_auto/b13466_45177197d5f6451", "lafermedelachebuette.com"],
  136: ["https://cdn.socleo.org/media/UBXWY8VL/A/1469723368376/image-journal-paysan-breton.jpg", "levivierdessaveurs.fr"],
  143: ["https://image.jimcdn.com/app/cms/image/transf/dimension=2000x1500:format=jpg/path/s90c58d35b86d63c9/backgroundarea/icbb6184fd14e2292/version/1461145677/image.jpg", "ferme-des-echelles-crolles.fr"],
  146: ["https://static.wixstatic.com/media/ed54d0_3945390ee1dd47488c86ee0359397405%7Emv2.jpg/v1/fit/w_2500,h_1330,al_c/ed54d0_3945390ee1dd47488c86ee0359397405%7Emv2.jpg", "site de la Ferme du Château"],
  147: ["https://ferme-ceres.fr/wp-content/uploads/2023/01/323983852_3423048334641141_7465848981915842808_n-1024x1024.jpeg", "ferme-ceres.fr"],
  151: ["https://www.verger-de-taille.com/images/verger-pommes-2.jpg", "verger-de-taille.com"],
  154: ["https://ferme-du-petit-marais.com/Photos/Ferme_du_Petit_Marais-0161.jpg", "ferme-du-petit-marais.com"],

  // Image d'aperçu de la page source
  1: "https://www.lille.fr/var/www/storage/images/mediatheque/mairie-de-lille/images-openagenda/telethon-2026/4170713-1-fre-FR/Telethon-2026.jpg",
  2: "https://oazis.app/api/og-image?u=https%3A%2F%2Fimg.openagenda.com%2Fmain%2F8a7182b075f44786b8c87d5f30197eeb.full.image.jpg",
  3: "https://www.lille.fr/var/www/storage/images/mediatheque/mairie-de-lille/images-openagenda/trophees-de-l-engagement-2026/4173003-1-fre-FR/Trophees-de-l-engagement-2026.jpg",
  5: "https://www.lille.fr/var/www/storage/images/mediatheque/mairie-de-lille/images-openagenda/brunch-solidaire-5eme-edition/4167078-1-fre-FR/BRUNCH-SOLIDAIRE-5eme-edition.jpg",
  7: "https://www.lille.fr/var/www/storage/images/mediatheque/mairie-de-lille/images-openagenda/noel-solidaire-des-animaux/4163779-1-fre-FR/Noel-solidaire-des-animaux.jpg",
  8: "https://www.lille.fr/var/www/storage/images/mediatheque/mairie-de-lille/images-openagenda/reveillon-de-noel-solidaire-du-bus-magique/4173945-1-fre-FR/Reveillon-de-noel-solidaire-du-Bus-Magique.jpg",
  101: "https://cdn.paris.fr/qfapv4/2026/11/27/huge-6461dd533daf3bf81cbed8c366015b78.jpg",
  102: "https://cdn.paris.fr/qfapv4/2025/12/18/huge-42454e0c9d186e2b81c6e36810f81229.jpg",
  105: "https://uploads.lebonbon.fr/source/2026/october/2095003/depuis-3-ans-lyonnais-maraudes-nourriture-plus-dem_2_1200.jpg",
  108: "https://www.jeveuxaider.gouv.fr/fresque-benevolat/images/illustrations/fresque-benevolat-image.jpg",
  109: "https://www.myprovence.fr/sites/default/files/poi/7370786/30442784_2025-05-19T15212034700031472682.jpeg",
  111: "https://metropole.toulouse.fr/sites/toulouse-fr/files/styles/facebook/public/imported-openagenda/32533517/05e5abcbda4b4b08bb6bdbe76fba0c65.full.image.jpg.webp?itok=h8A3zzmx",
  112: "https://metropole.toulouse.fr/sites/toulouse-fr/files/styles/facebook/public/imported-openagenda/48313859/7d5424f77c0f4bbf8bf7e6b7bf00de92.full.image.jpg.webp?itok=l2CtOpeV",
  115: "https://www.nice.fr/wp-content/uploads/2026/11/telethon-2026.png",
  116: "https://api.cloudly.space/resize/crop/1200/627/75/aHR0cHM6Ly9zdGF0aWMuYXBpZGFlLXRvdXJpc21lLmNvbS9maWxlc3RvcmUvb2JqZXRzLXRvdXJpc3RpcXVlcy9pbWFnZXMvMjIzLzEyMC80MzQxNTc3NS5wbmc=/image.webp",
  118: "https://api.cloudly.space/resize/crop/1200/627/75/aHR0cHM6Ly9zdGF0aWMuYXBpZGFlLXRvdXJpc21lLmNvbS9maWxlc3RvcmUvb2JqZXRzLXRvdXJpc3RpcXVlcy9pbWFnZXMvNjAvMjA1Lzc4NTEzMjQuanBn/image.webp",
  119: "https://img.openagenda.com/main/360a88699e88454fae8d62a70614ddcb.base.image.jpg",
  120: "https://medias-metropole.nantes.fr/s3fs-public/styles/facebook_meta_image/public/images/2025-11/Solidair%27hiver.jpg?itok=R37-qM1I",
  125: "https://www.citizenkid.com/uploads/medias/bd/d3/bdd33cf6ba5da0ee651463b3da5938b0d2d9857e.jpg",
  126: "https://www.hit-occitanie.com/media/hit/ois/DEGLAR034V5076XU/images/IMG-0002.jpg",
  127: "https://oazis.app/api/og-image?u=https%3A%2F%2Fwww.coze.fr%2Fcozecus%2Fupload%2F2026%2F11%2F224898-929898633_1473998054861807_1733843197381900016_njpg-thumb",
  128: "https://i0.wp.com/strasinfo.fr/wp-content/uploads/2026/11/pexels-shkrabaanthony-6207731.jpg?fit=1200%2C800&ssl=1",
  131: "https://oazis.app/api/og-image?u=https%3A%2F%2Fassets.agenda.org%2Fphoto%2F8%2F01a22d0a-0e3e-7904-9335-50a8fe538008.jpg",
  132: "https://jeveuxaider.fra1.digitaloceanspaces.com/public/production/59595/conversions/eZfmyL4KVhslNffV8z4sn336uO83WK-small.jpg?v=1737022171",
  138: "https://brocabrac.fr/cdn/event/photos/35/2a/352a137875e8156eb7214310799a4db163575ae924ed2bb25a6d0285ac49a412-large.jpg",
  139: "https://brocabrac.fr/cdn/event/photos/0e/4a/0e4a4000e06208b0b1de7d4343d756587bb7ebf2d59bb6c6cdb6ecca5b6d16bc-large.jpg",
  142: "https://www.agenda-des-sorties.com/photos/photo348245.jpg",
  144: "https://www.alpes-isere.com/app/uploads/sit/e6e2322616d457ed2dd082c82b23651c-23526682-diaporama-710x1000.jpg",
  145: "https://uploads.lebonbon.fr/source/2026/october/2095125/ignite-challenge-1-1-_2_333.jpg",
  152: "https://www.secourspopulaire.fr/app/uploads/sites/399/2026/10/chalet--819x1024.png",
  156: "https://bonjour-clermont.fr/api/image?u=https%3A%2F%2Fwww.clermontauvergnevolcans.com%2Fwp-content%2Fuploads%2Fexternal%2F43815710.png&v=2&w=1600&f=jpeg",
};

// Logos des organisateurs (site officiel de la ferme, de l'association ou de la cause), affichés
// dans le rond de profil à côté du nom. Hébergés sur le site d'origine. Relevé le 5 décembre 2026.
const ORGAS = {
  telethon: "https://www.afm-telethon.fr/sites/default/files/styles/gen/unstyle/d751713988987e9331980363e24189ce/4486_Telethon.FR_Vect.png?t=n9VJV13Z",
  secours: "https://www.secourspopulaire.fr/app/uploads/sites/3/2025/04/logo-desktop.svg",
  restos: "https://www.restosducoeur.org/wp-content/uploads/2016/04/cropped-logo-300x300.png",
  banque: "https://www.banquealimentaire.org/themes/custom/customer/logo.svg",
  emmaus: "https://emmaus-france.org/wp-content/themes/emmausfr/assets/img/logo-emmaus-france.svg",
  lille: "https://www.lille.fr/extension/yosemite_custom/design/www/images/logo.png",
  carreau: "https://www.lecarreaudutemple.eu/app/uploads/2026/09/favicon_cdt-300x300.png",
  busmagique: "https://www.lebusmagique.fr/medias/images/cropped-logo-192-180x180.png?v=1",
  ptitsgratteurs: "https://lesptitsgratteurs.fr/wp-content/uploads/icon_lpg.svg",
};
const logoPour = (url, ids) => Object.fromEntries(ids.map((id) => [id, url]));

const LOGOS_SOURCES = {
  11: "https://www.cueillettedelafermeduparadis.fr/images/facebook-images/LOGO_la-ferme-du-paradis.jpg",
  12: "https://www.aux-4-vents.fr/themes/defaut/img/elementgraphique/element_graphique_30.webp?v=1793111038",
  15: "https://lesserresdespres.com/lesserresdespres/wp-content/uploads/2022/03/Logo-SDP-avec-BL.png",
  106: "https://www.vinsdecrenisse.com/templates/yootheme/cache/d3/Logo-Domaine-Decrenisse-d312392a.jpeg",
  113: "https://www.lafermedebordebio.fr/apps/uploads/2020/08/Logo-Bordebio-couleur-Sans-fond.png",
  114: "https://fermelesfleurettes.com/apps/uploads/2021/10/logo-cropped.png",
  122: "https://static.wixstatic.com/media/8f0fa6_a47a44d57f004c2aaf8c60f83589c952~mv2.jpg/v1/fill/w_223,h_103,al_c,q_80,usm_0.66_1.00_0.01,enc_avif,quality_auto/Logo-V",
  134: "https://fermedevertessec.com/img/logo-1660639727.jpg",
  136: "https://cdn.socleo.org/media/UBXWY8VL/R/le_vivier_des_saveurs-1.jpg",
  148: "https://www.spf37.org/wp-content/themes/spf37/images/logo-Secours-Populaire-Francais.jpg",
  149: "https://www.spf37.org/wp-content/themes/spf37/images/logo-Secours-Populaire-Francais.jpg",
  151: "https://www.verger-de-taille.com/images/logo-vergers-1-350x350.png",
  150: "https://www.vergers-de-la-choisille.fr/ressources/images/424d563c7626.png",

  // Grands organisateurs et causes (logo officiel de leur site)
  ...logoPour(ORGAS.telethon, [1, 4, 111, 115, 116, 119, 142, 145, 155, 156]),
  ...logoPour(ORGAS.secours, [102, 131, 135, 138, 152]),
  ...logoPour(ORGAS.restos, [112, 124]),
  ...logoPour(ORGAS.banque, [6]),
  ...logoPour(ORGAS.emmaus, [139]),
  ...logoPour(ORGAS.lille, [3]),
  ...logoPour(ORGAS.carreau, [101]),
  ...logoPour(ORGAS.busmagique, [8]),
  ...logoPour(ORGAS.ptitsgratteurs, [132]),
};