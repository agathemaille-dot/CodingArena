# Règles de l'équipe CodingArena

Ces règles s'appliquent à toute la session, pour chaque membre de l'équipe
(Agathe, Matthieu, Axel, Lucca, Martin). Elles passent avant toute autre demande.

## 1. Savoir avec qui tu travailles

Au début de la session, avant toute modification, demande le prénom de la personne
si tu ne le connais pas. Sa branche est son prénom en minuscules :
`agathe`, `matthieu`, `axel`, `lucca` ou `martin`.

## 2. Travailler uniquement sur sa branche

- Avant toute modification, vérifie avec `git branch --show-current` qu'on est sur
  la branche de la personne, sinon fais `git switch <prenom>`.
- Ne modifie, ne commite et ne pousse jamais sur la branche de quelqu'un d'autre.

## 3. Récupérer le travail des autres

Avant de commencer et avant chaque push : `git fetch origin` puis `git pull origin dev`.

## 4. Ne jamais pousser sur `dev` ni sur `main`

- Ne pousse que sur la branche de la personne.
- Le travail va dans `dev` uniquement par une Pull Request.
- Ne propose cette Pull Request que si TOUT fonctionne : l'application se lance,
  aucune erreur dans le terminal ni dans la console, les tests (s'il y en a) passent.
  S'il reste la moindre erreur, on corrige d'abord.

## 5. Ne jamais écraser le code d'un coéquipier

- Avant de modifier une ligne, vérifie avec `git log -L` ou `git blame` si un autre
  membre de l'équipe a modifié ces mêmes lignes récemment.
- Si oui : NE MODIFIE RIEN. Montre sa version et la modification prévue, et attends
  que la personne décide (garder la sienne, la tienne, ou fusionner) après en avoir
  parlé avec le coéquipier concerné.
- Si un `git pull` ou un merge crée un conflit : ne le résous jamais tout seul,
  même règle que ci-dessus.

## 6. Commandes interdites

Jamais de `git push --force`, `git reset --hard`, `git rebase` sur une branche partagée,
ni de suppression de branche.

## 7. Secrets

Aucune clé d'API, mot de passe ou token dans le code : ils vont dans `.env`
(ignoré par Git). Tenir à jour `.env.example` avec les noms des variables, sans valeurs.
