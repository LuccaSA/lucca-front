---
name: release-luccasa-qa
description: 'Fait tourner la QA des principaux projets consommateurs sur une version de Lucca Front (`/release-luccasa-qa 22.2.0`, `/release-luccasa-qa 22.2.0-rc.1`) : ouvre une PR draft de montée de version dans Cleemy.Procurement, Poplee.Talent, Figgo, Poplee.Engagement et Talent.Training, un dépôt à la fois : lance la QA Webservice (🎮) une fois sa CI front verte, fait le rapport du run, ferme la PR, puis passe au dépôt suivant.'
argument-hint: '<version> (ex. 22.2.0, 22.2.0-rc.1)'
disable-model-invocation: true
---

# Skill : release-luccasa-qa

Vérifie qu'une version de Lucca Front ne casse pas les projets qui l'utilisent le plus, avant de la diffuser : chaque projet reçoit une PR draft qui monte LF à **`$ARGUMENTS`**, sa CI front joue le build, puis sa QA Webservice joue les tests E2E, UI diff et Swagger diff.

Tout passe par un script :

```bash
node .claude/skills/release-luccasa-qa/scripts/qa-luccasa.mjs (open|status|close) <version> [--repos A,B]
```

Les dépôts passent **un par un**, jamais en parallèle : une seule PR est ouverte à la fois, ce qui fait moins de bruit pour les équipes des BU. Pour chaque dépôt : ouvrir la PR, attendre la CI front, lancer la QA, faire le rapport, fermer la PR et supprimer sa branche, puis passer au suivant. Toutes les commandes du script prennent `--repos <dépôt>` pour ne viser que le dépôt en cours.

L'attente (CI front, puis QA) ne se fait jamais au premier plan : lancer une commande en arrière-plan qui relance `status` toutes les 2 minutes et rend la main quand la QA est finie ou que la CI front échoue (voir l'étape 2), puis reprendre à sa fin.

## Prérequis

- `gh` authentifié, avec les droits de push sur les cinq dépôts.
- `git` configuré pour signer les commits (LuccaSA impose les commits signés).
- npm : le lockfile de chaque projet est recalculé avec `npm install --package-lock-only`. Les paquets déjà verrouillés ne sont pas retéléchargés, mais si npm doit relire un paquet privé `@lucca/*`, un `E404` veut dire que le token npm de `~/.npmrc` n'y donne pas accès.
- Pour le rapport : `lucca dd api` (devtools ≥ 6.10.0 : avant, les captures des UI diff sortent corrompues ; mettre à jour avec `dotnet tool update -g devtools`) et WARP. Les devtools s'installent dans `~/.dotnet/tools`, que le shell de l'agent n'a pas toujours dans son `PATH` : si le rapport répond `cannot run lucca` alors que `lucca --version` marche dans un terminal, préfixer la commande par `PATH="$HOME/.dotnet/tools:$PATH"`.

## 1. Préparer : dry-run et confirmation

La version doit être publiée sur npm pour `@lucca-front/ng`, `scss`, `icons` et `@lucca/prisme` : la QA installe depuis le registre. Une pré-version (`22.2.0-rc.1`) convient.

D'abord à blanc, pour montrer à l'utilisateur ce qui va se passer :

```bash
node .claude/skills/release-luccasa-qa/scripts/qa-luccasa.mjs open <version> --dry-run
```

Pour chaque dépôt, le script clone la branche par défaut, épingle les paquets LF de chaque `package.json` qui les déclare sur la version exacte, et recalcule le lockfile qui gouverne chacun, une seule fois, même s'il est dans un dossier parent (workspaces). La version est épinglée sans le préfixe du dépôt (`~`, `^`), car npm pourrait sinon résoudre une version plus récente que celle testée ; ces PR ne sont jamais mergées. Le script vérifie ensuite que le lockfile ne résout que la version demandée, et s'arrête sinon. Les paquets LF publiés se déclarent en peers exacts les uns des autres (`@lucca-front/icons@22.1.2` exige `@lucca/prisme@22.1.2`), et npm ne sait pas déplacer ce groupe verrouillé paquet par paquet : le script retire donc les quatre paquets LF du lockfile avant de le recalculer. Il ajoute aussi des `overrides` qui épinglent les quatre paquets dans le `package.json` du lockfile. Sans eux, les libs internes qui déclarent LF en peer refuseraient la version : une plage comme `^22.0.0` exclut les pré-versions, et un peer en `~22.1.3` refuse une nouvelle mineure. La QA vérifie que le projet fonctionne sur la version, pas que ses dépendances la déclarent déjà. Un autre conflit de peers apparaît à cette étape, avant tout push. Il saute un dépôt avec sa raison quand :

- ce dépôt est sur une autre majeure de LF (une majeure se migre, elle ne se bump pas) ;
- il est déjà sur la version ;
- la branche `chore/lucca-front-<version>` existe déjà : avec une PR ouverte (`already open`), c'est celle d'un passage interrompu, à reprendre (voir l'étape 2) ; sans PR ouverte, la supprimer ou rouvrir sa PR.

**S'arrêter et demander confirmation** en montrant la sortie à blanc : la suite pousse une branche et ouvre une PR dans chaque dépôt, et les équipes des BU la voient. La même confirmation couvre toute la boucle de l'étape 2 : le 🎮, puis la fermeture de chaque PR une fois son rapport fait.

## 2. Pour chaque dépôt, l'un après l'autre

D'abord, si le dry-run a trouvé une PR déjà ouverte (`already open`, passage interrompu), la reprendre à l'étape b et la mener jusqu'à sa fermeture (étape d) avant d'ouvrir une autre PR : il ne doit y avoir qu'une PR ouverte à la fois.

Puis, dans l'ordre de la liste (Cleemy.Procurement, Poplee.Talent, Figgo, Poplee.Engagement, Talent.Training), traiter les dépôts restants et sauter ceux que le dry-run a écartés pour une autre raison.

### a. Ouvrir la PR (`open`)

```bash
node .claude/skills/release-luccasa-qa/scripts/qa-luccasa.mjs open <version> --repos <dépôt>
```

Chaque PR est un draft labellisé `:hammer: Technical`, avec un commit signé `chore(deps): update lucca-front to <version>` et une description qui passe le contrôle c-3po des dépôts qui l'activent. Elle explique aux équipes que la PR est un test, à ne pas merger, et pourquoi la version est épinglée avec des `overrides`.

Si GitHub refuse la création de la PR alors que la branche est poussée (erreur GraphQL, HTTP 500), ne pas réessayer `gh pr create` à la main : le hook `qa-fix-check` le bloque. Donner à l'utilisateur le lien `https://github.com/LuccaSA/<dépôt>/compare/<branche par défaut>...chore/lucca-front-<version>?expand=1` pour qu'il l'ouvre en draft, puis reprendre au suivi. Les modifications de la PR passent alors par l'API REST (`gh api -X PATCH repos/LuccaSA/<dépôt>/pulls/<n>`).

### b. Suivre et lancer la QA (`status`)

```bash
node .claude/skills/release-luccasa-qa/scripts/qa-luccasa.mjs status <version> --repos <dépôt> --trigger [--json]
```

En arrière-plan, relancer cette commande toutes les 2 minutes tant qu'elle sort en code 3, et s'arrêter aussi dès que `front` vaut `fail` (la QA ne partira jamais). Le tableau donne la PR, l'état de `front / ci` (build, lint et tests du front), l'état de la QA et le run dd. Avec `--trigger`, le script poste le 🎮 sur chaque PR dont `front / ci` est vert et qui n'en a pas encore : on ne lance jamais une QA sur un front qui ne builde pas.

- `front / ci` en échec : c'est le résultat le plus important. Lire le log du job (`gh run view --job <id> --log-failed --repo LuccaSA/<repo>`, ou `gh api repos/LuccaSA/<repo>/actions/jobs/<id>/logs` tant que le run complet n'est pas fini) et trouver l'étape qui casse :
  - **build ou tests** : la version casse ce projet. Retrouver dans lucca-front le changement en cause (`git log origin/master..origin/release/<X.Y> -- <entrypoint>`) et le citer, puis fermer la PR sans QA (étape d) ;
  - **lint seulement**, build et tests verts (typiquement des dépréciations de la version traitées en erreur par `no-deprecated`) : le front est déployable. **Demander à l'utilisateur** s'il veut quand même la QA ; si oui, poster le 🎮 à la main (`--trigger` ne le fait que sur un `front / ci` vert) avec `gh api -X POST repos/LuccaSA/<repo>/issues/<n>/comments -f body=🎮`, puis suivre sans `--trigger`.
- `missing` : la CI n'a pas encore démarré.
- `queued` : le 🎮 est posté, le run QA n'a pas encore commencé.
- `running` puis `done` : le check `QA Webservice` de la PR suit le run dd.

Code de sortie 3 tant qu'une QA n'est pas finie. Sur les 100 derniers runs mesurés le 2026-11-17, la QA a duré 9 min en médiane et 23 min au 90ᵉ percentile, à quoi s'ajoutent quelques minutes de CI front.

### c. Faire le rapport du dépôt

Une fois la QA à `done`, faire le rapport du run dd donné par `status`, et le donner à l'utilisateur avant de passer à la suite.

- Avec le skill `dd-qa-report` (ai-tools) : `node <dd-qa-report>/scripts/qa-report.mts --run <run>`. Il classe chaque échec en nouveau, déjà en échec sur la branche par défaut, ou corrigé, et dit combien d'autres branches échouent sur le même test.
- Sans lui : `lucca dd api api/qa/v2/test-run/<run>` pour l'état et les compteurs, puis `api/qa/test-runs/<run>/e2e-results`, `…/ui-diff-results` et `…/swagger-diff-results` pour les tests ; un test échoue quand son `status` n'est ni `Passed` ni `Skipped`.

Pour chaque UI diff en échec, regarder ses deux captures. L'`id` du résultat (dans `…/ui-diff-results`) les donne :

```bash
dir=$(mktemp -d)
lucca dd api api/qa/ui-diff-results/<id>/reference-screenshot > "$dir/<id>-reference.jpg"
lucca dd api api/qa/ui-diff-results/<id>/candidate-screenshot > "$dir/<id>-candidate.jpg"
```

Les écrire hors du dépôt, puis lire les deux images et décrire ce qui change entre la référence et le candidat (la PR) : quel élément, quel composant LF, et si le reste de l'écran est identique. Si `file` ne voit pas un JPEG, les devtools sont trop anciens (voir les prérequis). Pas de capture quand `referenceTimeout` ou `candidateTimeout` vaut `true` : le dire. Pour un groupe d'écrans au score identique (un élément commun qui a changé), une paire suffit.

Donner, du score le plus bas au plus haut, le lien de comparaison de chaque écran avec cette description, en signalant les écrans qui n'échouent sur aucune autre branche et les groupes d'écrans au score identique. Un UI diff dont le changement vient d'un composant changé dans cette version de LF est attendu : le dire en nommant le composant, sans le classer en régression. Seul l'utilisateur tranche entre changement voulu et régression.

### d. Fermer la PR (`close`) et passer au dépôt suivant

Une fois le rapport du dépôt fait (ou la CI front en échec diagnostiquée), sans attendre d'autre demande : la confirmation de l'étape 1 la couvre.

```bash
node .claude/skills/release-luccasa-qa/scripts/qa-luccasa.mjs close <version> --repos <dépôt>
```

Ferme la PR ouverte sur `chore/lucca-front-<version>` et supprime sa branche. Puis reprendre en a avec le dépôt suivant.

## 3. Synthèse

Une fois le dernier dépôt fermé, `status <version>` sans `--repos` doit montrer `none` partout. Faire alors une synthèse en tête du rapport : par dépôt, CI front (et l'étape qui casse), run dd, nombre d'échecs nouveaux par suite, et ce qui pointe vers LF, avec les PR lucca-front en cause.

## Tests du script

```bash
node --test .claude/skills/release-luccasa-qa/scripts/qa-luccasa.test.mjs
```

`status` et `close` sont testés avec un faux `gh` sur le `PATH`. `open` n'a pas de test de bout en bout : sa mise à jour des `package.json` est testée dans `lib.mjs`, le reste se vérifie avec `--dry-run`.
