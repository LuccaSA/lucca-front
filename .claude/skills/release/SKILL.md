---
name: release
description: 'Prépare la sortie d’une version Lucca Front (`/release 22.1`, `/release 22.0.6`) : changelog GitHub, CHANGELOG.md des composants, contenu ZeroHeight de la skill lucca-front, PR de sync vers les releases en cours (patch, puis mineure ou majeure une fois sortie), pour une mineure ou une majeure PR release → master, utilitaire highlight-prisme, glossaire des inputs, liste UI diff et propositions de migrations.'
argument-hint: '<version> (ex. 22.1, 23.0, 22.0.6)'
disable-model-invocation: true
---

# Skill : release

Orchestre tout ce qui doit être fait au moment de sortir la version **`$ARGUMENTS`**. Ce skill ne publie rien (pas de tag, pas de GitHub Release, pas de `npm publish`) : il prépare le changelog, ouvre les PR de mise à jour et propose les migrations.

Suivre les étapes avec `TodoWrite` (une tâche par étape applicable), et s'arrêter pour demander confirmation **avant chaque commit, push ou création de PR**.

---

## Étape 0 — Cadrer la version

Sans argument, demander la version et s'arrêter.

Mineure ou majeure déjà sortie (`git fetch --quiet origin --tags`, puis `git tag -l vX.Y.0` non vide) : ne pas lancer le contexte complet, qui échouerait (version taguée, milestone sans doute fermé). Lancer `node scripts/release/context.mjs X.Y --sync-only`, l'annoncer en une ligne, puis passer directement à l'étape 3 bis et au rapport final.

Sinon, lire le contexte de la release :

```bash
node scripts/release/context.mjs $ARGUMENTS
```

Le script récupère les tags, puis rend un objet JSON : `type` (`major`, `minor` ou `patch`), `version` (`X.Y.Z`), `milestone`, `source` (la branche source), `prevTag` (`PREV_TAG`), `components`, `changelogBranch`, `syncTargets` et `releasePr`. Les étapes suivantes s'en servent au lieu de recalculer. Il porte les contrôles de cadrage : milestone existant, branche source (`release/X.Y`, `master` ou `vX.Y-lts`), `PREV_TAG` cohérent avec le type et contenu dans la branche source, version pas encore taguée. Un `{"error": …}` arrête le skill : le rapporter tel quel.

Annoncer en une ligne : type, branche source, `PREV_TAG`, étapes qui vont s'exécuter.

---

## Étape 1 — Changelog GitHub (tous types)

Lancer le skill `generate-version-changelog-markdown` (outil `Skill`) avec la version du milestone (`22.1`, `22.0.6`…).

Il produit un bloc markdown à copier-coller : le reprendre tel quel dans le rapport final. Le garder aussi sous la main, les étapes 3 et 5 s'en servent (sections `✅ Actions required to update`, `💥`, `💀 Deprecated`, `🤖 Schematics`).

---

## Étape 2 — CHANGELOG.md des composants et contenu ZeroHeight de la skill (tous types)

### Branche

Partir de la branche source de l'étape 0 :

```bash
git switch -c docs/components-changelog-X.Y.Z origin/<branche source>
```

(`docs/components-changelog-22.1.0`, `docs/components-changelog-22.0.6`.) Si le working tree n'est pas propre, s'arrêter et le signaler au lieu de stasher.

### Composants à traiter

Ce sont les dossiers de `components.withChangelog` du contexte : chaque fichier publié modifié depuis `PREV_TAG` y est rattaché au `CHANGELOG.md` le plus proche. `components.withoutChangelog` est listé dans le rapport, pas créé.

Si `withChangelog` est vide (release purement technique ou documentaire), le dire et passer directement à « Contenu ZeroHeight de la skill » : la branche ne porte alors que ce rafraîchissement.

### Mise à jour

Appliquer le skill `update-components-changelog` à chacun de ces composants, avec **une seule adaptation** : la version `X.Y.Z` n'est pas encore taguée, mais c'est elle qu'on documente. Les commits de `<PREV_TAG>..origin/<branche source>` vont sous `### X.Y.Z`, au lieu d'être écartés comme « non publiés ». Les versions déjà publiées et non documentées suivent la règle normale du skill.

Recouper avec le changelog de l'étape 1 : une entrée de composant sans PR correspondante dans le milestone (ou l'inverse) est signalée, pas tranchée en silence.

### Contenu ZeroHeight de la skill

Le hook pre-commit et la CI régénèrent la documentation LLM (`.github/skills/_lucca-front/llms`) hors ligne, depuis les baselines committées (`scripts/generate-skills/baselines/zeroheight/`) : sans ce rafraîchissement, le tag livre le contenu ZeroHeight du dernier run en ligne, aussi ancien soit-il. Ne jamais lancer `npm run skills:generate -- --version X.Y` ici : sur une branche qui suit le code, ce mode écrit une skill de release que `skills:check` rejette.

Sauter cette sous-étape, et le dire dans le rapport, si `.github/skills/_lucca-front/versions.json` ne porte pas `"followsCode": true` (cas des `vX.Y-lts`).

**Déclarer la release d'abord.** La skill fige dans son manifeste la mineure qu'elle documente (pour un `.0`, dont le tag n'existe pas encore) et la borne de ses changelogs (`lastTag`, le dernier tag publié, `PREV_TAG`) : un tag posé après le merge ne réécrit donc aucune page dans la PR suivante. Le point de départ des changelogs (`sinceTag`, dernier tag publié de la majeure précédente) avance avec cette borne. La déclaration part dans le même commit que le rafraîchissement :

```bash
npm run skills:update -- --release X.Y.Z
```

**Choisir la release ZeroHeight.** La mineure que documente la skill, `M.m`, est celle de son manifeste (la mineure déclarée, ou celle du dernier tag publié pour un patch) :

```bash
node -p "require('./.github/skills/_lucca-front/versions.json').minor"   # ex. 22.2
```

Ouvrir le sélecteur de versions de Prisme (https://prisme.lucca.io/94310e217/) et regarder `M.m` dans `scripts/generate-skills/zh-release-ids.json` :

| Situation | Option |
|---|---|
| Patch, et Prisme n'a pas figé de release `vM.m` | `--zh-latest M.m` |
| Patch, et Prisme a déjà figé `vM.m` (il documente la mineure suivante en « latest ») | `--zh-id M.m=<id>`, l'ID lu dans l'URL `/v/<id>/` de la release |
| Mineure ou majeure (`M.m` = la mineure déclarée) | `--zh-latest M.m` : « latest » documente la nouvelle mineure. Si Prisme a figé la mineure précédente et qu'elle manque à `zh-release-ids.json`, l'y épingler en ajoutant `--zh-id <précédente>=<id>` |

Une mineure déjà dans `zh-release-ids.json` n'a besoin d'aucune option.

**Rafraîchir**, depuis la branche `docs/components-changelog-X.Y.Z` :

```bash
npm run skills:generate -- --ref HEAD --zh-latest M.m   # ou --zh-id M.m=<id>
npm run skills:generate -- --retry-failed --zh-latest M.m   # même option ZH que le premier run (inutile après --zh-id) ; mineure pas encore taguée : relancer la ligne précédente. 3 passes au plus tant que .github/skills/_fetch-failures.json liste des échecs
npm run skills:update
```

Un échec `shrink` restant signale une page ZeroHeight qui a perdu une section ou plus de 20 % de son contenu. Ne passer `--accept-shrink` (sur le premier run) qu'après avoir vérifié sur Prisme que la suppression est voulue ; sinon, garder la baseline et le noter dans le rapport.

Lister les pages dont le contenu a changé, pour la PR et le rapport :

```bash
git status --porcelain --untracked-files=all -- scripts/generate-skills/baselines/zeroheight | awk '{print $NF}' \
  | xargs -I{} sh -c 'grep -m1 "^title:" "{}" 2>/dev/null || echo "{} (supprimée)"'
```

Si rien n'a changé et que la liste des composants était vide, supprimer la branche locale (`git switch - && git branch -d docs/components-changelog-X.Y.Z`) et passer à l'étape suivante sans PR.

### PR

Montrer le `git diff --stat` et demander confirmation :

- **Refus** : ne rien commiter, laisser les modifications sur la branche locale et le noter dans le rapport.
- **Accord partiel** (« pousse », sans parler de PR) : ne faire que ce qui a été validé, et proposer le reste dans le rapport.
- **Les modifications ont déjà été commitées par l'utilisateur** (`git status` propre, commit en avance sur la base) : ne pas recommiter, reprendre directement au push.

Pour chaque étape validée :

```bash
git add -- scripts/generate-skills/baselines/zeroheight scripts/generate-skills/zh-release-ids.json .github/skills/_lucca-front/llms .github/skills/_lucca-front/versions.json scripts/generate-skills/component-metadata.json
git commit -m "chore(skills): refresh the ZeroHeight content for X.Y.Z"
git add -- ':(glob)packages/**/CHANGELOG.md'
git commit -m "docs(changelog): update components changelog for X.Y.Z"
npm run skills:check
git push -u origin docs/components-changelog-X.Y.Z
gh pr create --base <release/X.Y | master | vX.Y-lts> --template feature.md \
  --title "docs(changelog): update components changelog for X.Y.Z" \
  --label ":book: Documentation changes"
```

Ne faire que le commit qui a quelque chose à commiter. S'il ne reste que le rafraîchissement, titrer la PR `chore(skills): refresh the ZeroHeight content for X.Y.Z` avec le label `:hammer: Technical`. Le rafraîchissement passe en premier : le hook pre-commit relit les baselines sur le disque, et les commits suivants régénèrent la skill avec elles. `npm run skills:check` doit passer avant le push : c'est le contrôle que la CI refera.

Remplir le template sans retirer les séparateurs `-----` : une phrase dans le premier bloc, la liste des composants touchés et des pages ZeroHeight modifiées dans le second. Ajouter le milestone de la version (`--milestone X.Y` / `X.Y.Z`).

**Pour une mineure ou une majeure, passer à l'étape 3.** Un patch continue à l'étape 2 bis.

---

## Étape 2 bis — PR de sync vers les releases en cours (patch depuis master)

Un fix publié depuis `master` doit redescendre dans chaque branche `release/A.B` d'une version supérieure à `X.Y`, sinon il manque à la prochaine mineure. Un patch publié depuis `vX.Y-lts` n'est pas concerné : il rétroporte un fix déjà sur `master`. Le dire et aller au rapport final.

### Branches cibles

Ce sont les entrées de `syncTargets` : chaque `release/A.B` d'une version supérieure à `X.Y`, pas encore sortie et qui ne contient pas déjà `master`, avec le nom de branche de sync (`branch`) et la sync déjà ouverte (`existingPr`). Le `syncTargets` de l'étape 0 est périmé dès que la PR de l'étape 2 est mergée dans `master` : une branche qui contenait `master` ne le contient plus. Une fois cette PR mergée, relancer `node scripts/release/context.mjs X.Y.Z --sync-only` (il refait le `git fetch`, et accepte un patch déjà tagué) et lire le nouveau `syncTargets`. Si la liste est vide, le dire et aller au rapport final.

### Une PR par branche cible

Pour chaque entrée, selon `existingPr` :

- **Elle existe** : y merger `origin/master` (sur sa branche) au lieu d'en ouvrir une autre, après confirmation.
- **Elle n'existe pas** : après confirmation, la créer.

```bash
git switch -c chore/sync-X.Y.Z-to-A.B origin/release/A.B
git merge --no-ff origin/master -m "chore(sync): X.Y.Z to A.B"
git push -u origin chore/sync-X.Y.Z-to-A.B
gh pr create --base release/A.B --title "chore(sync): X.Y.Z to A.B" --template feature.md \
  --label ":hammer: Technical"
```

Corps : le template `feature.md` avec `Sync X.Y.Z to A.B` dans le premier bloc, séparateurs `-----` conservés.

En cas de conflit, s'arrêter et montrer les fichiers en conflit : ne pas les résoudre sans validation.

Si la PR de l'étape 2 n'est pas encore mergée, la sync ne contient pas le changelog des composants. Le signaler et proposer d'attendre son merge, ou de pousser maintenant puis de la compléter plus tard. Dans les deux cas, lancer `git fetch origin` après le merge de cette PR, avant de merger `origin/master` dans la branche de sync : sinon la référence locale est périmée et le changelog manque toujours.

Rappeler dans le rapport que ces PR se mergent en **merge commit, jamais en squash**.

**Pour un patch, le skill s'arrête ici** → aller au rapport final.

---

## Étape 3 — PR release/X.Y → master (mineure / majeure)

La PR ouverte, s'il y en a une, est `releasePr` du contexte.

- **Elle existe** : donner son lien, ne rien modifier.
- **Elle n'existe pas** : après confirmation, la créer en draft, sur le modèle de #5459 :

```bash
gh pr create --draft --head release/X.Y --base master \
  --title "chore(release): X.Y" --milestone X.Y --body-file <fichier>
```

Corps : le template `feature.md`, avec le changelog de l'étape 1 dans le premier bloc (description fonctionnelle) et les séparateurs `-----` conservés. Labels : un par section présente dans le changelog — `:boom: Breaking change` (✅ Actions required ou 💥), `:bookmark::sparkles: Feature`, `:bookmark::bug: FIX`, `:hammer: Technical`, `:book: Documentation changes`, `:skull: Deprecate`.

Rappeler dans le rapport que cette PR se merge en **merge commit, jamais en squash**.

---

## Étape 3 bis — PR de sync vers les releases suivantes (mineure / majeure, après la sortie)

Une fois `release/X.Y` mergée dans `master` et la version taguée, chaque branche `release/A.B` d'une version supérieure doit recevoir `master` : sinon elle ne contient ni les features de X.Y ni les fix mergés sur `master` depuis, et ses PR divergent jusqu'au merge de la prochaine release. Sans PR mergée ni tag, le dire, rappeler de relancer `/release X.Y` après la sortie pour faire cette étape, et passer à la suivante.

Après la sortie, lancer `node scripts/release/context.mjs X.Y --sync-only` et lire `syncTargets` (celui de l'étape 0 est périmé). Pour chaque entrée, même déroulé qu'à l'étape 2 bis (`existingPr`, branche `chore/sync-X.Y.0-to-A.B`, merge `--no-ff` de `origin/master`, conflits montrés sans être résolus, merge commit), avec `Sync X.Y.0 to A.B` dans le premier bloc du corps.

Avant de pousser, compiler la branche de sync (`node node_modules/typescript/bin/tsc -p packages/ng/tsconfig.src.json --noEmit`, erreurs `TS6059` et `schematics/` mises à part) : un merge sans conflit peut ne plus compiler quand `release/A.B` a changé une signature que du code de `master` utilise. Montrer la correction proposée avant de l'appliquer.

Puis lancer `npm run skills:update` et commiter ce qu'il modifie (`chore(skills): regenerate the LLM docs after the sync`)  : le commit de merge peut laisser la documentation LLM périmée, en particulier la colonne de version des schematics (`references/migrations.md`), qui change avec le tag de X.Y (vu sur #5972). Sinon le check « Skill in sync with the code » échoue.

---

## Étape 4 — Utilitaire highlight-prisme (mineure / majeure)

Fichier : `packages/scss/src/commons/utils/highlight-prisme.scss`. Il liste chaque composant en quatre blocs (`HTML COMPONENTS OUTSIDE` / `INSIDE`, `ANGULAR COMPONENTS OUTSIDE` / `INSIDE`), rangés par catégorie (`// Actions`, `// Forms`, `// Structure`…), plus un bloc `DEPRECATED COMPONENTS` en rouge.

### Détecter les écarts depuis `PREV_TAG`

```bash
# Nouveaux composants SCSS
git log --oneline --diff-filter=A <PREV_TAG>..origin/release/X.Y -- 'packages/scss/src/components/*/index.scss'
# Composants SCSS supprimés
git log --oneline --diff-filter=D <PREV_TAG>..origin/release/X.Y -- 'packages/scss/src/components/*/index.scss'
# Nouveaux sélecteurs Angular publics (hors tests et stories)
git diff <PREV_TAG>..origin/release/X.Y -- packages/ng packages/prisme ':!**/*.spec.ts' ':!**/stories/**' ':!**/schematics/**' \
  | grep -E '^\+\s*selector:'
# Nouvelles dépréciations
git diff <PREV_TAG>..origin/release/X.Y -- packages/stylelint-config/LFDeprecatedSelectors.mjs
```

Croiser avec les entrées `New component` et `💀 Deprecated` du changelog de l'étape 1, puis vérifier chaque candidat contre le fichier : il est peut-être déjà présent.

### Appliquer

- **Nouveau composant** : sa classe racine dans le bloc HTML, son sélecteur `lu-*` (ou `[luX]`) dans le bloc Angular, sous la catégorie de sa doc Storybook (`stories/documentation/<catégorie>/`). `OUTSIDE` par défaut ; `INSIDE` (outline négatif) pour un composant qui occupe toute la largeur de son conteneur (dialog, footer, navigation, ligne de tableau). Si le host Angular n'a pas de rendu propre, cibler la classe interne (`lu-tag .tag`).
- **Composant déprécié** : le retirer de ses blocs et l'ajouter à `DEPRECATED COMPONENTS`.
- **Composant supprimé** : le retirer partout, `DEPRECATED COMPONENTS` compris.

Lancer `npx stylelint packages/scss/src/commons/utils/highlight-prisme.scss`. S'il n'y a rien à changer, le dire et passer à l'étape 4 bis.

### PR

Même déroulé que l'étape 2, sur une branche dédiée partant de `origin/release/X.Y` :

- branche `chore/highlight-prisme-X.Y`
- titre `chore(scss): update the highlight-prisme utility for X.Y`
- base `release/X.Y`, milestone `X.Y`, label `:hammer: Technical`.

---

## Étape 4 bis — Glossaire des inputs (mineure / majeure)

Fichier : `docs/property-names.md`. Il doit être mis à jour dans la PR qui introduit un input, et cette étape sert de filet de rattrapage. C'est aussi le dernier moment où renommer un input ne coûte rien : ceux ajoutés pendant le cycle ne sont pas encore publiés. Après le tag, un renommage demande une dépréciation.

### Détecter les inputs ajoutés depuis `PREV_TAG`

```bash
bash .claude/skills/release/scripts/new-inputs.sh <PREV_TAG> origin/release/X.Y
```

Le script liste `nom<TAB>fichier` pour chaque `input()` / `model()`, typé ou non, absent du même fichier à `PREV_TAG`. Un `@Input()` de même nom à `PREV_TAG` compte comme déjà présent : une conversion décorateur → signal garde le binding déjà publié, ce n'est pas un nouvel input. Le script ne lit pas les `alias:` : pour ceux-là, c'est l'alias qui fait foi, et un alias qui reprend un `@Input()` existant n'est pas nouveau. Un input simplement déplacé dans un autre fichier ressort comme nouveau : l'écarter. Écarter aussi `intl`, l'override de traductions commun à tous les composants.

### Croiser avec le glossaire

Pour chaque input :

1. **Nom à éviter.** Le nom figure dans la colonne « Avoid » d'un concept et l'input porte bien ce concept (ex. `open` pour un état déplié → `expanded`). Proposer de le renommer avant le tag, sans rien renommer sans accord. Un nom de la colonne « Avoid » reste valable pour un autre concept (`level` sur `lu-priority-level`).
2. **Concept partagé absent.** Le concept est transverse (même nom sur plusieurs composants, ou concept visiblement réutilisable) et le glossaire ne l'a pas : proposer une ligne avec le type, la description et les noms à éviter. Les inputs propres à un composant (`minimumFractionDigits`) restent hors du glossaire.
3. **Même nom, autre contrat.** Le nom est dans le glossaire, mais avec un type différent (ex. `headingLevel` typé en string) : proposer d'aligner le type, ou d'ajouter l'écart à « Known deviations ».

Revérifier ensuite chaque ligne de « Known deviations » sur `origin/release/X.Y`. Si le bon nom existe désormais sur le composant (l'ancien étant déprécié), l'écart est résolu : retirer le composant de la ligne, et retirer la ligne quand elle n'en cite plus aucun.

### PR

Montrer les propositions sous forme de tableau (input, composant, cas 1/2/3 ou écart résolu, proposition) et demander lesquelles appliquer. Les renommages touchent du code : chacun a sa propre PR `refactor(<scope>)` sur `release/X.Y`, à ouvrir seulement si l'utilisateur le demande.

Les modifications du glossaire suivent le même déroulé que l'étape 2, sur une branche dédiée partant de `origin/release/X.Y` :

- branche `docs/property-names-X.Y`
- titre `docs: update the input names directory for X.Y`
- base `release/X.Y`, milestone `X.Y`, label `:book: Documentation changes`.

S'il n'y a rien à changer, le dire et passer à l'étape 4 ter.

---

## Étape 4 ter — Liste UI diff (mineure / majeure)

L'outil d'UI diff capture les stories QA listées dans un Google Sheet interne, une ligne par story : `Path`, `Login`, `Description`, `DelayBeforeCaptureInMs`, `FullPage`, `DisableAnimations`. Cette étape y ajoute les stories QA créées pendant le cycle et retire celles qui n'existent plus.

### Prérequis

- Le serveur MCP `mcp-gateway-sheets` connecté (outils `get_spreadsheet`, `get_sheet_values`, `update_values`, `update_spreadsheet`). Sinon, sauter l'étape et le dire dans le rapport.
- L'id du Sheet dans la variable d'environnement `LF_UIDIFF_SHEET_ID` (`echo "$LF_UIDIFF_SHEET_ID"`). Absente : demander le lien du Sheet ; l'id est entre `/d/` et `/edit`. Ne jamais l'écrire dans le repo, qui est public.

### Détecter

```bash
# Stories QA créées ou disparues pendant le cycle
node .claude/skills/release/scripts/qa-stories.mjs origin/release/X.Y --since <PREV_TAG>
# Toutes les stories QA de la branche
node .claude/skills/release/scripts/qa-stories.mjs origin/release/X.Y
```

Chaque story est `{ id, description, file }`. Lire le Sheet (`get_spreadsheet` pour le nom et le `sheetId` de la feuille, puis `get_sheet_values` sur ses colonnes `A:H`) : l'id d'une ligne est entre `?path=/story/` et le `&` suivant.

- **À ajouter** : les `added` du premier appel absents du Sheet. Seulement eux : une story plus ancienne que `PREV_TAG` absente du Sheet en a été écartée volontairement, ne pas la reproposer.
- **À supprimer** : toute ligne du Sheet dont l'id ne figure pas dans le second appel, quel que soit son âge.

### Présenter

Un tableau, une ligne par proposition : action (ajouter / supprimer), id, description, ligne du Sheet pour une suppression. Demander lesquelles appliquer ; l'utilisateur peut en écarter, ou donner des réglages propres à une story (`FullPage`, délai, `DisableAnimations`). S'il n'y a rien à proposer, le dire et passer à l'étape 5.

### Appliquer

- **Ajout** : sous la dernière ligne remplie, avec `update_values` sur une plage explicite (`'<feuille>'!A<n>:F<m>`) : `?path=/story/<id>&panel=false&nav=false`, `Login` vide, la `description` du script, `1500`, `false`, `false` (booléens, pas de texte), sauf réglage donné.
- **Suppression** : relire chaque ligne visée pour vérifier son contenu, puis `update_spreadsheet` avec un `deleteDimension` par ligne, de la plus basse à la plus haute (les numéros ne bougent pas en cours de route).
- **Tri** : `update_spreadsheet` avec un `sortRange` sur les lignes de données (de la 2e à la dernière) et toutes les colonnes (`A:Z`), par `Description` croissante : chaque ligne garde ses réglages et ses colonnes annexes.

Relire le Sheet pour vérifier, puis passer à l'étape 5.

---

## Étape 5 — Proposer les migrations (mineure / majeure)

Analyse et proposition seulement : **ne rien implémenter sans accord explicite.**

### Recenser

1. Les entrées `✅ Actions required to update`, `💥` et `💀 Deprecated` du changelog de l'étape 1. Ouvrir chaque PR concernée (`gh pr view <N> --json body,files`) pour connaître l'avant/après exact.
2. Ce qui existe déjà : `packages/ng/schematics/collection.json`, la section `🤖 Schematics` du changelog, et pour une majeure le skill `lucca-front-migrate-<X-1 → X>` s'il a été amorcé (`.github/skills/lucca-front-migrate-*`).
3. La table des schematics publiée sur zeroheight (`docs/schematics.md`) : `npm run schematics:doc -- --check` sur la branche de release. Le hook pre-commit la régénère à chaque modification de `collection.json` et après chaque nouveau tag, mais laisse passer un schematic sans `documentation`. Si `--check` en signale : rédiger pour chacun, dans `collection.json`, `"documentation": { "description": "…" }` en français, sur le modèle des descriptions existantes (à partir de sa `description` anglaise et de sa PR), ou `"documentation": false` s'il ne doit pas être publié, puis `npm run schematics:doc`. Cette mise à jour part avec la PR du contenu ZeroHeight de l'étape 2. Lister au rapport final les lignes « Prochaine version » : elles prendront le numéro de la version livrée au premier commit qui suit le tag, puis apparaîtront sur zeroheight (synchronisé depuis `master`).

### Classer chaque changement

| Proposition | Quand |
|---|---|
| **Schematic** | Transformation mécanique et sans ambiguïté : renommage de classe, de variable CSS, de token, d'input ou de sélecteur, suppression d'un import, remplacement de valeur. Tout ce qu'un `replace` ou un parcours d'AST couvre sans connaître l'intention. S'inspirer des schematics existants (`palettes`, `tokens-*`, `deprecated-resolver`). |
| **Section du skill de migration** | Changement contextuel : restructuration de template, choix entre plusieurs alternatives, nullabilité à gérer, comportement modifié, résiduel d'un schematic. Pour une majeure, c'est une référence de `lucca-front-migrate-X` (modèle : `lucca-front-migrate-22`, un fichier `references/<Sujet>.md` par refacto). Un nouveau `lucca-front-migrate-X` se crée sous `.github/skills/`, avec un `apm.yml` (`name`, `version`, `description`) et une ligne dans `.github/skills/README.md`, que le job CI `APM audit` exige. |
| **Rien** | La ligne du changelog suffit (ex. montée de peer dependency), ou le changement est déjà couvert. |

Une dépréciation d'une mineure n'appelle pas forcément de migration immédiate : proposer le schematic seulement s'il est simple, sinon noter qu'il faudra le prévoir avant la majeure qui supprimera l'API.

### Présenter

Un tableau, une ligne par changement : composant, changement, PR, proposition (schematic / skill / rien), justification en une phrase, effort estimé (S/M/L). Finir par une recommandation : quoi faire en priorité, puis demander lesquels implémenter.

### Skill de migration

Une fois le choix fait, lancer le skill `generate-migration-skill` pour la version, avec la liste retenue : chaque schematic, existant ou à écrire, devient une étape « schematic » du skill `lucca-front-migrate-X-Y`, et chaque section devient une étape « manuelle ». Lui transmettre aussi ce qui a été écarté pour plus tard.

---

## Rapport final

Court, dans cet ordre :

1. Le changelog GitHub en bloc markdown à copier-coller (étape 1), avec le compte de PRs et les PRs encore ouvertes.
2. Les liens des PR ouvertes ou existantes : changelog des composants et contenu ZeroHeight, sync vers les releases en cours (étape 2 bis ou 3 bis), release → master, highlight-prisme, glossaire des inputs, liste UI diff (étape 4 ter).
3. Les écarts relevés : composants sans CHANGELOG.md, divergences changelog GitHub / CHANGELOG des composants, étapes sautées et pourquoi.
4. Mineure / majeure : la liste UI diff (étape 4 ter), avec le nombre de stories ajoutées et supprimées, ou pourquoi l'étape a été sautée.
5. Mineure / majeure : le tableau des migrations proposées et les renommages d'inputs proposés avant le tag (étape 4 bis), en attente de décision, puis les nouveaux schematics de la version (`docs/schematics.md`), ou l'échec de `schematics:doc -- --check`.
6. Le rafraîchissement ZeroHeight de la skill : l'option utilisée (`--zh-latest` ou `--zh-id`), les pages modifiées, ou pourquoi il a été sauté. Le tag coupé après le merge de la PR est celui dont le package npm livre ce contenu.
7. Mineure / majeure : la mineure déclarée pour la documentation LLM (`--minor X.Y`, étape 2), ou pourquoi elle ne l'a pas été. Sans elle, le package `.0` livre une documentation nommée d'après la mineure précédente (cf. `scripts/generate-skills/README.md`, « Une documentation qui suit le code »).
