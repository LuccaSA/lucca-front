---
name: pr-todo
description: "Liste les pull requests ouvertes de Lucca Front sur lesquelles l'utilisateur peut agir pour les faire avancer vers le merge : celles où son approbation est attendue en tant que membre d'une équipe code owner (guilde-front, ux-devs, ux-admins pour les fichiers qui lui sont réservés), et ses propres PR qui attendent une action de sa part (fils de relecture, changements demandés, checks obligatoires en échec, conflits, PR à merger), plus des tableaux personnels (label, auteur…). Ajoute aussi un tableau personnel à la demande, et fait le récap de ce que les autres ont fait sur le repo depuis le dernier récap. Lecture seule, rendu en tableau. À lancer quand l'utilisateur demande quelles PR relire, ce qu'il a à faire sur les PR, ce qui attend sa review, veut suivre des PR (un label, une équipe…) dans pr-todo, demande « quoi de neuf » / un récap de l'activité du repo, ou invoque /pr-todo."
---

# pr-todo

Objectif : dire à un membre de l'équipe sur quelles PR son action débloque le merge.

Lecture seule sur GitHub : ne rien approuver, commenter ni modifier. Hors GitHub, le skill n'écrit que deux fichiers personnels : la config des tableaux (avec l'accord de l'utilisateur) et la date du dernier récap (voir plus bas). Le résultat s'affiche dans la conversation, en français.

Prérequis : `gh` authentifié avec un compte membre de l'organisation LuccaSA.

Lancer (≈ 5 s, tous les tableaux sont calculés en parallèle) :

```bash
node .claude/skills/pr-todo/scripts/pr-todo.mjs
```

Recopier sa sortie telle quelle, sans ajouter de commentaire ni de colonne, sans retirer de ligne.

Chaque tableau commence par les mêmes colonnes : PR (lien), Type et Titre. Le type est `fix` ou `feat` d'après le titre, `task` pour tout le reste, suivi de la milestone de la PR (`fix · 22.1.4`). Sans milestone, elle est déduite de la branche cible et précédée de `~` (`fix · ~22.1.4`) : `release/X.Y` donne `X.Y`, `master` la milestone de patch ouverte dont l'échéance arrive en premier ; une autre branche cible (branche de feature) n’en donne aucune. Une ligne de légende sous les tableaux explique ce `~` dès qu’une milestone est déduite. Les lignes sont triées par milestone, la plus proche d'abord (`22.1.4`, `22.2`, puis `23.0`), une milestone déduite compte comme la vraie, les PR sans milestone à la fin ; à milestone égale, la plus récente d'abord.

## PR à relire (`review.mjs`)

### Ce que le script retient

Une PR est listée quand l'approbation de l'utilisateur, au titre d'une de ses équipes (`guilde-front`, `ux-devs`), est attendue par les règles de merge :

- pour chaque fichier de la PR, les propriétaires sont ceux de la dernière règle qui matche dans le `CODEOWNERS` de la branche de base ;
- un fichier est en attente tant qu'aucun approbateur actuel n'appartient à une de ses équipes propriétaires (les approbations sont annulées à chaque push sur `master` et `release/*`, celles affichées sont donc valides) ;
- la PR est retenue si une équipe de l'utilisateur couvre tous les fichiers en attente, ou au moins un fichier qu'aucune autre équipe, hors admins, ne peut approuver ;
- pour un admin, la PR est aussi retenue si un fichier en attente n'est possédé que par `ux-admins` (dépendances, CI, fichiers sans règle dédiée) : la colonne Équipe affiche alors `ux-admins`.

Sont écartées : les drafts, les PR de l'utilisateur, celles qu'il a déjà approuvées. `ux-admins` peut approuver tous les fichiers : quand une autre équipe peut s'en charger, l'approbation d'un admin n'est qu'un dépannage et la PR n'est pas listée pour ce motif.

Une équipe s'affiche en gras, précédée de 👉 et suivie de « (dépend de toi) » (`👉 **ux-devs** (dépend de toi)`), quand l'utilisateur est le seul développeur Prisme à pouvoir approuver pour elle : aucun autre membre de la liste `PRISME_DEVS` de `review.mjs`, hors auteur de la PR, n'appartient à cette équipe GitHub. La liste ne compte que les développeurs, pas les designers qui ont accès au repo ; elle se met à jour par PR quand l'équipe change.

## Mes PR (`mine.mjs`)

Une PR ouverte de l'utilisateur, draft compris, est listée avec ce qu'il a à y faire :

- 💬 **à traiter** : fil de relecture non résolu, dont le dernier message n'est pas de l'utilisateur, sur du code toujours présent ;
- 🧹 **à résoudre** : même chose sur un fil « outdated » (le code commenté a changé depuis) : sans doute traité, il reste à répondre ou à fermer le fil ;
- ✋ **changements demandés** par un relecteur ;
- ❌ **check obligatoire en échec ou annulé** : seuls les checks requis par la branche cible sont regardés ;
- ⚔️ **conflits** avec la branche cible ;
- ✅ **à merger** : PR approuvée, hors draft, sans aucun des signaux ci-dessus ;
- ⏳ **checks obligatoires en cours** ou **état de fusion en cours de calcul** : à la place de ✅, tant que GitHub n'a pas fini ;
- ⚠️ **checks illisibles** ou **plus de 100 fils** : le script n'a pas pu tout lire, il n'affiche donc jamais ✅ dans ce cas.

Une PR sans aucun de ces signaux n'est pas listée : elle attend les relecteurs.

## Tableaux personnels (`extra.mjs`)

Chacun peut ajouter ses propres tableaux dans `~/.claude/pr-todo.json`, hors du repo. Chaque entrée est une recherche GitHub, toujours limitée aux PR ouvertes de lucca-front, drafts compris :

```json
[{ "title": "Accessibilité", "query": "label:\"👥 Accessibility\"" }]
```

Les tableaux s'affichent après les deux autres, dans l'ordre du fichier, avec les colonnes communes seulement. Sans fichier, une ligne d'astuce en fin de sortie signale cette possibilité ; un fichier contenant `[]` la masque sans ajouter de tableau.

Quand l'utilisateur demande à suivre quelque chose (« ajoute un tableau avec les PR accessibilité ») :

1. Traduire la demande en recherche GitHub (`label:`, `author:`, `review-requested:`, `involves:`, `base:`, `milestone:`, mots-clés…). Vérifier le nom exact d'un label avec `gh label list -R LuccaSA/lucca-front --search <mot>`.
2. Montrer le titre et la recherche, avec le nombre de PR qu'elle trouve aujourd'hui (`gh pr list -R LuccaSA/lucca-front --search '<recherche>' --json number --jq length`).
3. Après accord, ajouter l'entrée au fichier en gardant les entrées existantes, le créer au besoin, puis relancer le script.

Le chemin du fichier peut être changé avec la variable d'environnement `PR_TODO_CONFIG`.

## Récap de ce que les autres ont fait (`recap.mjs`)

`/pr-todo` se termine par une ligne qui compte l'activité des autres depuis le dernier récap (PR mergées, PR ouvertes hors draft, releases) et propose de demander « quoi de neuf ». Rien ne s'affiche quand il ne s'est rien passé.

Quand l'utilisateur demande le récap (« quoi de neuf », « qu'est-ce qui s'est passé »), lancer :

```bash
node .claude/skills/pr-todo/scripts/pr-todo.mjs --recap
```

Avec une période explicite (« quoi de neuf depuis lundi »), passer la date de début : `--recap 2026-12-07`.

Recopier la sortie telle quelle. Le récap exclut les PR de l'utilisateur et se lit ainsi :

- **À retenir** : uniquement des signaux objectifs, avec 3 lignes au plus pour les 💥 breaking changes (label `:boom: Breaking change` ou `!` dans le titre) et les 💀 dépréciations (label `:skull: Deprecate`), et 2 au plus pour les 🔥 sujets chauds (même scope dans au moins 3 PR publiques). Le bloc est absent quand aucun signal ne ressort.
- **Mergées** et **Ouvertes** : les PR **pour les applications**, qui touchent un fichier publié sous `packages/` (hors `*.spec.ts`), sont listées (`feat`, puis `fix`, puis `refactor`, 10 au plus) ; les PR **internes** (outillage, stories, docs, CI, tests) sont seulement comptées.

La date du dernier récap est enregistrée dans `~/.claude/pr-todo.state.json`, seulement quand le récap est affiché sans date explicite : lancer `/pr-todo` ne la fait pas avancer. Sans date enregistrée, le récap couvre les 7 derniers jours. Le chemin du fichier peut être changé avec la variable d'environnement `PR_TODO_STATE`.
