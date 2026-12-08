---
name: pr-todo
description: "Liste les pull requests ouvertes de Lucca Front sur lesquelles l'utilisateur peut agir pour les faire avancer vers le merge : celles où son approbation est attendue en tant que membre d'une équipe code owner (guilde-front, ux-devs, ux-admins pour les fichiers qui lui sont réservés), et ses propres PR qui attendent une action de sa part (fils de relecture, changements demandés, checks obligatoires en échec, conflits, PR à merger), plus des tableaux personnels (label, auteur…). Ajoute aussi un tableau personnel à la demande. Lecture seule, rendu en tableau. À lancer quand l'utilisateur demande quelles PR relire, ce qu'il a à faire sur les PR, ce qui attend sa review, veut suivre des PR (un label, une équipe…) dans pr-todo, ou invoque /pr-todo."
---

# pr-todo

Objectif : dire à un membre de l'équipe sur quelles PR son action débloque le merge.

Lecture seule sur GitHub : ne rien approuver, commenter ni modifier. Seule exception, hors GitHub : le fichier de tableaux personnels (voir plus bas), avec l'accord de l'utilisateur. Le résultat s'affiche dans la conversation, en français.

Prérequis : `gh` authentifié avec un compte membre de l'organisation LuccaSA.

Lancer (≈ 5 s, tous les tableaux sont calculés en parallèle) :

```bash
node .claude/skills/pr-todo/scripts/pr-todo.mjs
```

Recopier sa sortie telle quelle, sans ajouter de commentaire ni de colonne, sans retirer de ligne.

## PR à relire (`review.mjs`)

### Ce que le script retient

Une PR est listée quand l'approbation de l'utilisateur, au titre d'une de ses équipes (`guilde-front`, `ux-devs`), est attendue par les règles de merge :

- pour chaque fichier de la PR, les propriétaires sont ceux de la dernière règle qui matche dans le `CODEOWNERS` de la branche de base ;
- un fichier est en attente tant qu'aucun approbateur actuel n'appartient à une de ses équipes propriétaires (les approbations sont annulées à chaque push sur `master` et `release/*`, celles affichées sont donc valides) ;
- la PR est retenue si une équipe de l'utilisateur couvre tous les fichiers en attente, ou au moins un fichier qu'aucune autre équipe, hors admins, ne peut approuver ;
- pour un admin, la PR est aussi retenue si un fichier en attente n'est possédé que par `ux-admins` (dépendances, CI, fichiers sans règle dédiée) : la colonne Équipe affiche alors `ux-admins`.

Sont écartées : les drafts, les PR de l'utilisateur, celles qu'il a déjà approuvées. `ux-admins` peut approuver tous les fichiers : quand une autre équipe peut s'en charger, l'approbation d'un admin n'est qu'un dépannage et la PR n'est pas listée pour ce motif.

## Mes PR (`mine.mjs`)

Une PR ouverte de l'utilisateur, draft compris, est listée avec ce qu'il a à y faire :

- 💬 **à traiter** : fil de relecture non résolu, dont le dernier message n'est pas de l'utilisateur, sur du code toujours présent ;
- 🧹 **à résoudre** : même chose sur un fil « outdated » (le code commenté a changé depuis) : sans doute traité, il reste à répondre ou à fermer le fil ;
- ✋ **changements demandés** par un relecteur ;
- ❌ **check obligatoire en échec** : seuls les checks requis par la branche cible sont regardés ;
- ⚔️ **conflits** avec la branche cible ;
- ✅ **à merger** : PR approuvée, hors draft, sans aucun des signaux ci-dessus ;
- ⏳ **checks obligatoires en cours** : à la place de ✅, tant qu'un check requis n'est pas terminé.

Une PR sans aucun de ces signaux n'est pas listée : elle attend les relecteurs.

## Tableaux personnels (`extra.mjs`)

Chacun peut ajouter ses propres tableaux dans `~/.claude/pr-todo.json`, hors du repo. Chaque entrée est une recherche GitHub, toujours limitée aux PR ouvertes de lucca-front, drafts compris :

```json
[{ "title": "Accessibilité", "query": "label:\"👥 Accessibility\"" }]
```

Les tableaux s'affichent après les deux autres, dans l'ordre du fichier, avec les colonnes PR et Titre. Sans fichier, une ligne d'astuce en fin de sortie signale cette possibilité ; un fichier contenant `[]` la masque sans ajouter de tableau.

Quand l'utilisateur demande à suivre quelque chose (« ajoute un tableau avec les PR accessibilité ») :

1. Traduire la demande en recherche GitHub (`label:`, `author:`, `review-requested:`, `involves:`, `base:`, `milestone:`, mots-clés…). Vérifier le nom exact d'un label avec `gh label list -R LuccaSA/lucca-front --search <mot>`.
2. Montrer le titre et la recherche, avec le nombre de PR qu'elle trouve aujourd'hui (`gh pr list -R LuccaSA/lucca-front --search '<recherche>' --json number --jq length`).
3. Après accord, ajouter l'entrée au fichier en gardant les entrées existantes, le créer au besoin, puis relancer le script.

Le chemin du fichier peut être changé avec la variable d'environnement `PR_TODO_CONFIG`.
