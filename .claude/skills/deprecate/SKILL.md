---
name: deprecate
description: Déprécie un élément de Lucca Front (classe ou mod CSS, variable CSS, mixin ou import SCSS, composant, directive, input / output / model, sélecteur Angular) et met à jour tous les fichiers concernés, jusqu'à docs/life-cycle.md. Prend un élément, ou une PR dont il repère les dépréciations incomplètes. À lancer quand l'utilisateur demande de déprécier un élément, de compléter les dépréciations d'une PR, ou invoque /deprecate.
argument-hint: '[<élément> — <action à la place> [, suppression en <version>] | <PR>] (ex. .highlightSection — remplacé par Box ; #5770)'
---

# deprecate

## Entrée et mode

| Argument | Mode |
| --- | --- |
| Numéro (`#5770`, `5770`) ou URL de PR | **PR** : section « Mode PR », puis le mode élément pour chaque élément retenu |
| Aucun argument | **PR**, sur la PR de la branche courante (`gh pr view`) ; sans PR, demander l'élément |
| Tout le reste | **Élément** : étapes 1 à 6 |

En mode élément, l'entrée est l'élément à déprécier, et ce que le consommateur doit faire à la place (un remplacement, ou « sans remplacement » et pourquoi). Facultatif : la version de suppression prévue.

Il manque l'action à faire ? La demander avant d'écrire quoi que ce soit : c'est le texte que liront les consommateurs, dans le lint, l'IDE et `life-cycle.md`.

Une version de suppression est donnée : l'écrire en `versionDeleted` (`'23.0.0'`) dans chaque entrée `.mjs` de l'élément. Stylelint l'affiche dans son message (« until … (LF 23.0.0) »), et la doc ne bascule l'entrée dans `life-cycle-deleted.md` qu'une fois cette version publiée. Le format JSDoc strict ne porte pas de version de suppression : pour un élément qui n'est décrit que par lui, ajouter une entrée `.mjs` avec `name`, `versionDeleted` et `urls.prisme` égale à l'URL du `@see` (la doc fusionne les deux sur cette URL), sans `objectPattern`.

## Mode PR

1. **Qui est l'auteur ?** Comparer `gh pr view <n> --json author` à `gh api user --jq .login`.
   - Sa propre PR : les changements s'appliqueront sur la branche de la PR.
   - La PR de quelqu'un d'autre : demander, avec la liste validée à l'étape 3 sous les yeux, entre
     - **appliquer sur sa branche** : les commits arrivent dans la PR de l'auteur, à lui signaler ;
     - **commenter la PR** : un commentaire de relecture qui liste, par élément, ce qui manque et les extraits à ajouter (entrée `.mjs`, JSDoc, lignes de story), montré avant d'être posté (`gh pr comment <n> --body-file …`). Rien n'est modifié.
2. **Repérer les candidats** dans le diff (`gh pr diff <n>`) et la description de la PR :
   - `@deprecated` ajoutés, sans entrée `.mjs` correspondante ou hors du format strict (voir « Côté Angular ») ;
   - commentaires qui annoncent une dépréciation (`deprecated`, `to be removed in`, `déprécié`) sans marqueur ni entrée ;
   - sélecteur, input ou classe renommés dont l'ancien nom reste accepté (alias, `selector: '[a],[b]'`, deux classes pour un même style) ;
   - classes déplacées dans le bloc `// DEPRECATED COMPONENTS` de `highlight-prisme.scss`, ou entourées d'un `stylelint-disable selector-disallowed-list` ;
   - entrées `.mjs` ajoutées : vérifier qu'elles sont complètes (version, action) et que `life-cycle.md` a suivi.
3. **Faire valider la liste** avant toute écriture : pour chaque candidat, l'élément, ce qui manque, et l'action comprise (tirée de la description de la PR ou du commentaire, citée telle quelle). Ne jamais décider seul : un renommage peut être un breaking change assumé, pas une dépréciation. Rien de trouvé : le dire, et s'arrêter.
4. **Appliquer** (ou rédiger le commentaire, selon le choix de l'étape 1) les étapes 1 à 6 à chaque élément retenu, avec la base de la PR pour la version. Pour appliquer, se placer sur la branche de la PR : si ce n'est pas la branche courante, demander avant `gh pr checkout <n>`, arbre de travail propre. Un seul rapport à la fin (étape 6, label compris).

## 1. Version de dépréciation

`versionDeprecated` se déduit de la branche où la dépréciation sera mergée : la base de la PR si la branche courante en a déjà une (`gh pr view --json baseRefName`), sinon la plus proche parmi `master`, `release/X.Y` et `vX.Y-lts` :

| Branche cible | `versionDeprecated` |
| --- | --- |
| `master` | patch suivant le dernier tag stable : `git describe --tags --abbrev=0 --match 'v*' --exclude '*-*' origin/master` → `v22.1.2` donne `22.1.3` |
| `release/X.Y` | `X.Y.0` |
| `vX.Y-lts` | patch suivant le dernier tag stable de cette branche, même commande sur `origin/vX.Y-lts` |

Rafraîchir les tags avant (`git fetch --tags origin`). Le filtre `--exclude '*-*'` écarte les tags de prérelease (`v22.1.0-rc.4`), mergés dans `master` eux aussi.

Annoncer la version retenue dans le rapport : l'auteur la corrige si la PR vise une autre release.

## 2. Qualifier l'élément

Chercher l'élément dans `packages/` pour savoir ce qu'il est et ce qu'il expose. Un composant a souvent les deux faces : la classe CSS (`.highlightSection`) et le composant Angular (`<lu-highlight-section>`) ; les traiter ensemble, dans la même PR.

### Le remplacement couvre-t-il tout ?

Avant d'écrire, comparer ce qu'expose l'élément déprécié à ce qu'expose son remplacement : inputs, outputs et models, contenus projetés (`ng-content select`), sous-composants et directives, mods CSS, et intégrations transverses (poignée de `Reorder`, styles CDK de `packages/ng/styles/`, schematics qui listent le sélecteur). Chaque option sans équivalent est un consommateur laissé sans solution.

Pour chacune, mesurer son usage en production avec le script de recherche du skill `breaking-luccasa`, sur un signal écrit à la main (une requête par option, ≈ 7 s chacune) :

```bash
echo '{"target":"<élément> options without equivalent","signals":[
  {"kind":"input-removed","subject":"lu-resource-card-wrapper draggable","search":["\"lu-resource-card-wrapper\" \"draggable\""]}
]}' | node .claude/skills/breaking-luccasa/scripts/search-usages.mjs
```

Relire les lignes rendues : écarter les faux positifs (`[draggable]="false"`, mot présent ailleurs dans le fichier), et compter les fichiers et les dépôts réellement concernés.

Présenter le résultat à l'utilisateur et le laisser trancher, sans décider seul :

- **déprécier quand même** : l'action dit, pour chaque option, qu'elle n'a pas encore d'équivalent et ce qui est prévu (« il arrivera bientôt dans Card avec le composant Reorder »), sans version incertaine : ce texte est publié et ne sera pas corrigé ;
- **reporter** la dépréciation jusqu'à ce que le remplacement couvre l'option.

Option non utilisée : le dire dans le rapport, l'action n'a pas à la mentionner. Seulement si la recherche est complète : une requête marquée `incomplete` se relance avec `--depth high` ; encore incomplète, l'usage est inconnu, et l'action garde la mention de l'option sans équivalent.

## 3. Fichiers à mettre à jour

### Classe ou mod CSS

- Ajouter une entrée dans `packages/stylelint-config/LFDeprecatedSelectors.mjs`, en suivant les règles d'écriture des entrées (patterns, sections, ordre) de `.claude/skills/update-deprecated-doc/SKILL.md`, et les conventions de bornes en tête du fichier. Une mod ou un état se combine avec son composant (`.dataTable` + `.mod-hover`), jamais isolé.
- Chaque sélecteur déprécié qui reste déclaré doit passer `selector-disallowed-list`. Ne pas deviner les fichiers : une fois l'entrée `.mjs` écrite, lancer Stylelint sur tout le SCSS du dépôt, et traiter chaque fichier qui remonte la nouvelle entrée.

  ```bash
  npx stylelint "packages/**/*.scss" "stories/**/*.scss" --formatter unix 2>&1 | grep selector-disallowed-list | cut -d: -f1 | sort -u
  ```

  - composant entier : `// stylelint-disable selector-disallowed-list -- Selectors are all deprecated.` en tête de chaque fichier du composant qui déclare des sélecteurs : `index.scss`, `component.scss`, et aussi `mods.scss` ou `states.scss` quand ils en contiennent ;
  - mod ou partie : commentaire `// .mod-x is deprecated` au-dessus, et un `stylelint-disable-next-line` si le lint le demande ;
  - fichier hors du composant (styles CDK de `packages/ng/styles/`, autre composant qui le cible) : `// stylelint-disable-next-line selector-disallowed-list -- .x is deprecated.` sur la ligne concernée, pas un disable de fichier. Un sélecteur au milieu d'une liste (`.a, .x, .b {}`) n'est pas couvert par un `disable-next-line`, qui vise la règle : sortir le sélecteur de la liste, ou entourer la règle d'une paire `stylelint-disable` / `stylelint-enable` ;
  - `highlight-prisme.scss` : pas de disable à poser, le sélecteur part dans le bloc `// DEPRECATED COMPONENTS`, déjà entouré d'un `stylelint-disable` (voir « Composant entier »).
  - Un avertissement `LF version not found` sur la nouvelle entrée est normal tant que sa version n'est pas publiée : il signale quand même le sélecteur à traiter.

### Jeu de classes

Plusieurs classes dépréciées dans la même PR : **une seule entrée par version**, pas une par classe. Stylelint s'arrête à la première entrée qui correspond, et `life-cycle.md` affiche une ligne par entrée, avec ses classes en liste.

- Classes de même forme (préfixe commun, suffixes listables) : **une regex qui énumère les valeurs**, `/\.u-text(XS|S|M)(?![\w-])/`. Le générateur de la doc déplie l'énumération en une liste de classes. Ne lister que les valeurs livrées par LF, jamais `\w+` ni `\d+`.
- Classes de formes différentes : **un tableau de regex** dans `objectPattern`, chaque regex précédée d'un commentaire qui dit ce qu'elle couvre (voir l'entrée des points de rupture en minuscules).
- Une seule action pour tout le jeu : une phrase. Des remplacements différents : une liste à puces dans `actions`, une puce par classe (`` * `.u-comma` => … ``).
- Séparer en plusieurs entrées seulement si les versions diffèrent, ou si une classe du jeu doit passer avant une entrée existante (ordre de précédence).
- Côté SCSS : un seul `stylelint-disable` / `stylelint-enable` autour du bloc des classes, pas un par sélecteur.

### Côté Angular : comment la doc le voit

`life-cycle.md` ne lit le code Angular que sous une forme stricte (voir `components.mjs` de `update-deprecated-doc`) :

```ts
/**
 * @deprecated since 22.1.3; use NewComponent
 * @see https://prisme.lucca.io/94310e217/p/<page Prisme de l'élément déprécié>
 */
```

Variantes acceptées : `use A or B`, `use A with \`call()\``. Sans `@see` vers Prisme, ou sous une autre forme, le marqueur est ignoré : la ligne n'apparaît pas dans la doc.

L'URL Prisme d'un composant (pour `@see` et `urls.prisme`, et pour lier le remplacement dans `actions`) : l'URL complète, **avec son slug** (`https://prisme.lucca.io/94310e217/p/44a682-resource-card`), jamais l'identifiant seul. `life-cycle.md` tire le nom de la ligne du slug, et rapproche l'entrée `.mjs` et le JSDoc par égalité stricte des URL : une URL sans slug donne une ligne nommée « 44a682 », ou deux lignes. Reprendre l'URL exacte de l'entrée `.mjs` existante quand il y en a une ; sinon la copier depuis Prisme ou depuis `search-pages` du MCP zeroheight.

Deux cas, donc :

- **Remplacé par un autre symbole, et l'élément a une page Prisme** : JSDoc au format strict ci-dessus. La doc en tire la ligne et son action (« Remplacer par `NewComponent`. »).
- **Tout le reste** (sans remplacement, action à rédiger, input / output / model, alias de sélecteur, pas de page Prisme) :
  - JSDoc libre `@deprecated <action>`, pour l'IDE des consommateurs ;
  - et une entrée dans `LFDeprecatedSelectors.mjs` avec `name` (nom du composant tel qu'affiché dans Prisme), `versionDeprecated` et `actions`, **sans `objectPattern`** si l'élément n'a pas de face CSS. Stylelint ignore une entrée sans pattern ; la doc l'affiche dans *Composants*. La placer dans la section triée par version.
  - Une entrée de même `name` existe déjà (face CSS du composant) : compléter son `actions` plutôt qu'en créer une seconde.

### Composant entier

En plus de la classe CSS :

- Marqueur `@deprecated` sur la classe Angular du composant, et sur ses sous-composants et directives exportés, selon la section précédente.
- Marqueur `@deprecated` aussi sur les types, constantes et tokens d'injection exportés par son `public-api.ts` (`RESOURCE_CARD_SIZE`, `ResourceCardSize`…) : `@deprecated since <version>; use <équivalent>.` quand le remplacement en a un, sinon l'action. Un équivalent dont la forme change (chaînes `'1'` devenues nombres `1`) se signale dans le rapport : c'est un point de migration.
- `packages/scss/src/commons/utils/highlight-prisme.scss` : retirer la classe **et les sélecteurs Angular** (`lu-*`) de la liste des composants Prisme, et les ajouter au bloc `// DEPRECATED COMPONENTS`. Un `lu-*` oublié dans la liste active garde son contour vert, en `!important`, qui masque le rouge de la dépréciation.

### Input, output, model, directive ou sélecteur Angular

- Marqueur `@deprecated` sur l'`input()` / `output()` / `model()`, ou sur la classe de la directive, selon la section « Côté Angular ».
- Sélecteur alternatif d'une directive ou d'un composant (`selector: '[a],[b]'`) : **pas de `@deprecated` sur la classe**, qui reste valable (l'IDE barrerait tous ses imports). Un commentaire de ligne au-dessus du sélecteur, qui nomme le sélecteur déprécié, sa version et son remplacement ; la doc passe par l'entrée `.mjs` sans `objectPattern` (voir #5770). Même règle pour tout élément dont seule une partie est dépréciée : le `@deprecated` ne va que sur ce qui disparaîtra.
- Stories : voir « Stories » plus bas.
- Un input déprécié qui pose une mod CSS : déprécier aussi la mod, dans la même entrée `.mjs` (voir #5505 : `.dataTable` + `.mod-hover` et l'input `hover`).

### Variable CSS

Entrée dans `packages/stylelint-config/LFDeprecatedProperties.mjs`, mêmes règles.

### Mixin ou import SCSS

Entrée dans `packages/stylelint-config/LFDeprecatedScss.mjs`, mêmes règles. Stylelint ne lit pas ce fichier : seule la doc s'en sert.

### Stories

La doc garde l'élément déprécié : il doit se voir, pas disparaître. Chercher toutes les stories qui l'utilisent (`grep -rn <élément> stories/`).

**Documentation** (`stories/documentation/`) :

- Input, output ou model : l'argType reste visible, avec son control, mais passe dans la catégorie `deprecated 💀` (`table: { category: 'deprecated 💀' }`, outputs compris), toujours affichée en dernier (`.storybook/plugins/argtypes-category-order.ts`) ; sa `description` commence par `[Deprecated] <action>.` (« Remplacé par <code>x</code>. », « Sans remplacement : … »). Jamais `table: { disable: true }`.
- Valeur dépréciée d'un input : finir la `description` de l'argType par « La valeur <code>x</code> est dépréciée au profit de <code>y</code>. ».
- Composant entier : `parameters.docs.description.component` commence par `⚠️ Déprécié : <action>.` ; la story reste.

**QA** (`stories/qa/<composant>/`) :

- Une ligne `<Variante> (Deprecated)` en dernière position du tableau concerné, avec l'usage déprécié dans la colonne HTML et dans la colonne Angular.
- Les autres lignes du tableau passent à la forme recommandée.

### Migration automatique : `deprecated-resolver`

Un élément Angular dont la dépréciation n'est qu'une correspondance mécanique se migre par le schematic `deprecated-resolver` : ajouter sa correspondance dans `packages/ng/schematics/deprecated-resolver/index.ts`, dans la même PR que la dépréciation.

| Dépréciation | Correspondance |
| --- | --- |
| NgModule remplacé par un symbole | `modules: { LuXModule: 'LuXComponent' }` |
| NgModule remplacé par plusieurs symboles du même entrypoint | `modules: { LuXModule: { LuXComponent: 'lu-x', LuXDirective: '[luX]', LuXPipe: '| luX' } }`, chaque symbole avec le sélecteur de son décorateur (`| nom` pour un pipe) : le schematic ne les pose que dans l'import et les tableaux `imports` / `exports`, n'ajoute aux `imports` d'un composant que ceux que son template utilise, et rapporte les autres usages |
| NgModule qui fournit des services, ou sans équivalent | `reportedModules: { LuXModule: '<action>' }` : chaque usage est listé dans le rapport du schematic, sans être modifié |
| Type, constante ou token renommé | `types: { OldName: 'NewName' }` ; un nom trop courant (`Hx`) va dans `importedTypes`, renommé seulement dans les fichiers qui l'importent de Lucca Front |
| Input, output ou model renommé | `inputsOutputs: { 'lu-x': { oldInput: 'newInput' } }` |
| Valeur d'input renommée | `inputsOutputs: { 'lu-x': { input: { old: 'new' } } }` |
| Input sans effet, à retirer | `inputsOutputs: { 'lu-x': { input: '' } }` |

Pas de correspondance quand la migration demande de connaître l'intention : type qui change (`label` → `labelFn`), sémantique différente (`operationIds` → `uniqueOperationIds`), input qui a encore un effet, choix selon la valeur. Le dire dans le rapport.

Pour chaque correspondance, ajouter un cas aux fixtures `packages/ng/schematics/deprecated-resolver/tests/` (`*.input.*` / `*.output.*`) et la ligne attendue dans `deprecated-resolver-migration-report.output.md`.

## 4. Documentation

Lancer le skill `update-deprecated-doc` : il régénère `docs/life-cycle.md` depuis les sources mises à jour. Relire le diff de la doc ; une cellule fausse se corrige dans sa source, jamais dans le `.md`.

Contrôler que **chaque élément déprécié a sa ligne, avec une action renseignée** (pas de `–` dans la colonne Actions). Une ligne absente côté Angular vient presque toujours d'un JSDoc hors format strict : appliquer le second cas de « Côté Angular ».

## 5. Vérifier

```bash
npx stylelint --report-needless-disables --report-unscoped-disables --report-invalid-scope-disables <fichiers .scss touchés>
npx eslint --quiet <fichiers .ts touchés de packages/> <fichiers .html touchés, stories comprises>
npx prettier --check <stories touchées>
```

Les options de Stylelint sont celles de `npm run lint:style` : sans elles, un disable inutile passe ici et échoue en CI. ESLint ignore `stories/**/*.ts` : passer ces fichiers à `npx eslint` échoue (« all of the files … are ignored ») sans rien vérifier, Prettier est leur seul contrôle. Le HTML des stories (QA) reste vérifié par ESLint (règles de template Angular). Si Prettier signale un écart, `npx prettier --write` sur les mêmes fichiers, puis relire le diff.

Puis tester les patterns de l'entrée en Node, sans passer par un fichier : chaque sélecteur déprécié doit tomber sur **la nouvelle entrée** (Stylelint prend la première qui correspond : une entrée plus haute masquerait la sienne), et les sélecteurs voisins qui restent autorisés — classe de remplacement, préfixe proche (`.highlightSectionX`), même mod sur un autre composant — sur aucune.

```bash
node --input-type=module -e "
const { default: list } = await import('./packages/stylelint-config/LFDeprecatedSelectors.mjs');
const hit = (s) => list.findIndex((e) => [e.objectPattern].flat().some((p) => p && (p instanceof RegExp ? p.test(s) : p === s)));
for (const s of process.argv.slice(1)) console.log(s, '→', hit(s) < 0 ? 'autorisé' : 'entrée ' + hit(s) + ' : ' + list[hit(s)].versionDeprecated + ' ' + (list[hit(s)].name ?? ''));
" '.highlightSection' '.highlightSection-title' '.highlightSectionX' '.box'
```

Une correspondance ajoutée à `deprecated-resolver` : lancer son spec.

```bash
npx vitest run --project schematics packages/ng/schematics/deprecated-resolver
```

Même test avec `LFDeprecatedProperties.mjs` pour une variable CSS. Un sélecteur sur une mauvaise entrée, ou un voisin attrapé : corriger le pattern ou la position de l'entrée avant d'aller plus loin.

## 6. Rapport

Court, en français :

- l'élément, sa version de dépréciation et d'où elle vient ;
- les options sans équivalent dans le remplacement, avec leur usage mesuré (fichiers, dépôts) ;
- les fichiers touchés, groupés par étape ;
- la correspondance ajoutée à `deprecated-resolver`, ou pourquoi l'élément n'en a pas ;
- ce qui n'a pas été fait et pourquoi (pas de story de doc, élément sans face CSS…) ;
- label `:skull: Deprecate` : si la branche a une PR (`gh pr view --json number,labels`) qui ne le porte pas, proposer de le poser (`gh pr edit <n> --add-label ":skull: Deprecate"`) et ne le faire qu'après accord ; sans PR, le rappeler pour son ouverture ;
- ne pas mettre à jour les `CHANGELOG.md` de composants (faits à la release) ;
- **à faire hors skill** :
  - passer la page Prisme de l'élément en « déprécié » sur zeroheight (toute écriture zeroheight se fait avec l'accord explicite de l'utilisateur) ;
  - ajouter l'élément au skill de migration de la prochaine version (`.github/skills/lucca-front-migrate-*`) ;
  - pour une dépréciation sans correspondance dans `deprecated-resolver`, évaluer si un schematic dédié (`packages/ng/schematics/`) peut automatiser la migration ; s'il existe, renseigner `urls.schematics` dans l'entrée `.mjs`.

Ne rien commiter.
