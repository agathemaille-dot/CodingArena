# CodingArena

Hackathon Vibe Coding Arena

## Le projet

> _À compléter le jour J : le sujet, l'idée, le problème qu'on résout._

## L'équipe

| Membre   | Branche    | Rôle            |
|----------|------------|-----------------|
| Agathe   | `agathe`   | _à définir_     |
| Matthieu | `matthieu` | _à définir_     |
| Axel     | `axel`     | _à définir_     |
| Lucca    | `lucca`    | _à définir_     |
| Martin   | `martin`   | _à définir_     |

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

> _À compléter : commandes d'installation et de lancement (ex. `npm install` puis `npm run dev`)._
