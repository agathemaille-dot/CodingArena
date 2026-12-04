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

## Lancer l'application

> _À compléter : commandes d'installation et de lancement (ex. `npm install` puis `npm run dev`)._
