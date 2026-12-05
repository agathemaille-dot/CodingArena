# CodingArena

Hackathon Vibe Coding Arena

## Le projet — « ITAK »

**Arène 2 · Tech for Good.** ITAK met en relation les citoyens avec les **associations
caritatives de Lille et de la métropole lilloise (MEL)** : on répond à 4 questions
et l'appli propose les 5 à 6 associations qui vous ressemblent, avec leurs coordonnées.

**Problème :** beaucoup de gens veulent donner de leur temps mais ne savent pas
quelle association choisir, ni qui contacter.

### Le parcours

1. **Accueil** : « Trouvez l'association lilloise qui vous ressemble en 1 minute ».
2. **Questionnaire** (une question à la fois) : causes → disponibilités → zone et distance → envies et compétences.
3. **4 onglets**, qui ne montrent que les 5 à 6 associations choisies grâce au questionnaire :
   - **Carte** : les associations sur la carte (couleur = cause) et leurs fiches en dessous, avec **Rejoindre / S'affilier**.
   - **Calendrier** : une semaine type croisée avec vos disponibilités (horaires d'accueil publiés, ou créneaux indicatifs) et les prochaines dates publiées.
   - **Chat** : l'assistant ITAK répond à partir des données (qui est dispo le samedi, la plus proche, les contacts…).
   - **Profil** : prénom, réponses au questionnaire, associations mises en favori ou contactées.
4. **Contact** : email, téléphone, adresse, site et lien d'inscription, bouton « Copier l'email ».

Tout est enregistré sur l'appareil (localStorage), sans compte ; le profil permet de tout effacer.

### Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Charge React 18, Tailwind CSS, Lucide, MapLibre (CDN), la palette ITAK et les fichiers ci-dessous |
| `mockAssociations.js` | 10 vraies associations de la MEL (coordonnées relevées sur leurs sites officiels, lien dans `source`), leur agenda publié, et la fonction de filtrage `rechercherAssociations()` |
| `composants.js` | Éléments partagés : icônes, en-tête, carte d'association, fenêtre de contact |
| `questionnaire.js` | Accueil, questionnaire en 4 étapes, chargement |
| `carte.js` / `calendrier.js` / `chat.js` / `profil.js` | Les 4 onglets |
| `app.js` | Assemblage, navigation et enregistrement sur l'appareil |
| `logo.svg` | Le logo |

Les écrans sont écrits en React avec `htm` (syntaxe proche du JSX, sans compilation).

Pour brancher une vraie API plus tard, il suffit de modifier `rechercherAssociations()` dans
`mockAssociations.js` (exemple de `fetch` en commentaire).

Aucune installation : pas de Node.js, pas de build. L'appli s'ouvre même en double-cliquant sur `index.html`
(connexion Internet nécessaire pour les bibliothèques).

## L'équipe

| Membre   | Branche    | Rôle            |
|----------|------------|-----------------|
| Agathe   | `agathe`   | _à définir_     |
| Matthieu | `matthieu` | _à définir_     |
| Axel     | `axel`     | _à définir_     |
| Lucca    | `lucca`    | _à définir_     |
| Martin   | `martin`   | codeur backend     |

## Démarrer

1. Accepter l'invitation GitHub (mail ou notifications).
2. Cloner le dépôt et se placer sur **sa** branche :

```powershell
git clone https://github.com/agathemaille-dot/CodingArena.git
cd CodingArena
git switch <ton-prenom>
```

Au premier `git push`, une fenêtre GitHub s'ouvre : se connecter avec le compte invité.

## Règles Git de l'équipe

- **`main`** : uniquement la version finale montrée au jury. On n'y travaille pas directement.
- **`dev`** : la version commune qui doit toujours fonctionner. On y fusionne le travail de chacun.
- **`<prénom>`** : sa branche perso. On ne travaille que dans la sienne.

### Au quotidien

```powershell
# 1. Récupérer le travail des autres avant de commencer
git switch <ton-prenom>
git pull origin dev

# 2. Travailler, puis enregistrer
git add .
git commit -m "ce que j'ai fait"
git push
```

### Mettre son travail dans `dev`

Ouvrir une **Pull Request** sur GitHub de `<ton-prenom>` vers `dev`, prévenir l'équipe, puis fusionner.
En cas de conflit, on le règle ensemble avec la personne concernée.

### À ne jamais faire

- Pousser des clés d'API, mots de passe ou tokens : ils vont dans un fichier `.env` (ignoré par Git).
  Partager un `.env.example` avec les noms des variables, sans les valeurs.
- `git push --force` sur `dev` ou `main`.
- Modifier la branche d'un autre sans lui demander.

## Prompt à donner à Claude (obligatoire pour tout le monde)

Le fichier [`CLAUDE.md`](CLAUDE.md) contient ces règles : **Claude Code le lit automatiquement**
quand on ouvre le dossier `CodingArena`. Il faut simplement avoir récupéré la dernière version
(`git pull origin dev`) et lui dire son prénom au début.

Si vous utilisez Claude ailleurs (claude.ai, autre dossier), copier-coller ce prompt en remplaçant `<ton-prenom>` :

```text
Règles de l'équipe CodingArena — à respecter pendant toute la session :

1. Je suis <ton-prenom>. Travaille UNIQUEMENT sur ma branche `<ton-prenom>`.
   Avant toute modification, vérifie avec `git branch --show-current` qu'on est dessus,
   sinon fais `git switch <ton-prenom>`. Ne touche jamais aux branches des autres.

2. Avant de commencer et avant chaque push : `git fetch origin` puis `git pull origin dev`
   pour récupérer le travail des autres.

3. NE POUSSE JAMAIS sur `dev` ni sur `main` toi-même. Je pousse seulement sur ma branche,
   et je passe par une Pull Request vers `dev`.

4. Ne propose de mettre mon travail dans `dev` que si TOUT fonctionne :
   l'application se lance, aucune erreur dans le terminal ni dans la console,
   les tests (s'il y en a) passent. S'il reste la moindre erreur : on corrige d'abord,
   on ne pousse pas sur dev.

5. Avant de modifier une ligne de code, vérifie avec `git log -L` ou `git blame`
   si quelqu'un d'autre de l'équipe a modifié ces mêmes lignes récemment.
   Si oui : NE MODIFIE RIEN. Montre-moi sa version et la modification que tu prévois,
   et attends que je décide (garder la sienne, la mienne, ou fusionner) après en avoir
   parlé avec la personne concernée. Pareil si un `git pull` ou un merge crée un conflit :
   ne le résous jamais tout seul.

6. Jamais de `git push --force`, de `git reset --hard` ou de suppression de branche.

7. Ne mets jamais de clé d'API, mot de passe ou token dans le code :
   ils vont dans le fichier `.env` (ignoré par Git).
```

## Lancer l'application

Dans le dossier `CodingArena`, lancer un petit serveur local (Python est déjà installé) :

```powershell
python -m http.server 5173
```

Puis ouvrir http://localhost:5173 dans le navigateur.

## Mettre en ligne (URL publique)

Le site est 100 % statique : il se déploie tel quel sur **Vercel** (gratuit).
1. Se connecter sur https://vercel.com avec GitHub.
2. **Add New → Project**, importer `CodingArena`, choisir la branche, aucun réglage à changer.
3. **Deploy** → Vercel donne une URL publique du type `https://codingarena-xxx.vercel.app`.

Chaque `push` sur la branche déployée met le site à jour automatiquement.

##architecture du projet

se référer à architecture.txt pour l'architecture du projet
