# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Vue d'ensemble du repo

Lucca Front est le framework front-end de Lucca : un monorepo npm workspaces avec versioning unifié aligné sur les majeures Angular (LF 22.x ↔ Angular 22). La version de Node est fixée via Volta (`volta.node` dans package.json).

**Le repo est public** : ne pas y mettre d'information interne à Lucca.

La branche par défaut est **`master`** : elle reçoit principalement les PR de fix. Les features d'un cycle ciblent la branche de release correspondante (`release/X.Y`).

## Commandes

```bash
npm start                    # Serveur Storybook (port 6006) — le principal moyen de lancer les composants
npm test                     # Vitest, tous les specs (projet `lucca-front` + projet `schematics`)
npx vitest run packages/ng/button/button.spec.ts   # un seul fichier de test
npx vitest run -t "nom du test"                     # un seul test par son nom
npm run test:eslint-plugin   # tests du plugin ESLint local (workspace dédié)
npm run test-storybook       # tests d'interaction Storybook (vitest --project=storybook)
npm run start:scenarios      # app de scénarios (port 4300) : les composants dans une vraie app Angular, avec le router
npm run test-scenarios       # parcours Playwright sur l'app de scénarios (dialogs routés, historique, axe) ; lance l'app tout seul
npm run lint                 # lint:es (eslint packages/ apps/) + lint:style (stylelint SCSS)
npm run lint:fix             # les deux, avec --fix
npm run build                # build:ng (prisme + ng via le builder `@angular/build:library`) puis build.js (scss, icons, schematics) → dist/
npm run i18n:update          # récupère les traductions depuis Lokalise et prettifie les translations.ts
```

Environnement de test : Vitest + `@analogjs/vite-plugin-angular`, `happy-dom`, globals activés, `TZ=UTC` forcé (voir `vitest.shared-config.ts`). Les specs utilisent `describe(MyComponent.name, ...)` — un plugin Vite maison réécrit `.name` pour la découverte des tests.

## Architecture des packages

Cinq workspaces sous `packages/`, publiés avec les dépendances `ng → scss → icons` :

- **`@lucca-front/ng`** — composants Angular métier et logique spécifique Lucca. Chaque dossier de premier niveau (`button/`, `modal/`, `core-select/`…) est son **propre entrypoint secondaire** (déclaré dans `exports` de `packages/ng/package.json`, à compléter pour tout nouveau dossier), donc son propre bundle. Les imports inter-entrypoints se font via `@lucca-front/ng/<name>` ; ESLint interdit les imports relatifs `packages/ng` ou `dist/ng`.
- **`@lucca-front/prisme`** — composants purs du Design System (open source, atomiques/moléculaires, sans logique métier). Les nouveaux composants DS vont ici, pas dans `ng`.
- **`@lucca-front/scss`** — framework SCSS ; **`@lucca-front/icons`** — police d'icônes (régénérée par le script `icons:update`).
- **`@lucca-front/eslint-plugin`** — règles ESLint locales (chargées dans `eslint.config.mjs` sous `@lucca-front/*`).

`packages/stylelint-config` (`@lucca/stylelint-config-prisme`) est une config Stylelint partageable, référencée en dépendance `file:`.

`packages/ng/schematics` contient les migrations `ng add`/`ng update`. Ses specs tournent dans un projet Vitest dédié (`schematics`, config `vitest.schematics.config.ts` + setup `vitest.schematics-setup.ts`) : environnement Node avec un loader ts-node, car `SchematicTestRunner` charge les factories via un `require` CommonJS natif hors du pipeline Vite. Ils sont inclus dans `npm test`.

### Conventions composants

- Composants standalone, `changeDetection: OnPush` (imposé par ESLint), `ViewEncapsulation.None` (les styles sont du SCSS global), styles SCSS (défauts schematics d'angular.json).
- Sélecteurs préfixés `lu` (`lu-kebab-case` pour les composants, `luCamelCase` pour les directives attribut).
- APIs signal-based : `input()` / `input.required()` / `output()`. Chaque input public a un commentaire JSDoc.
- Un composant qui a un style dédié déclare `styleUrl: './<name>.component.scss'`, et ce fichier commence par `@use '@lucca-front/scss/src/components/<nameCamelCase>';` — c'est ce `@use` qui embarque le CSS du composant. L'oublier livre le composant sans style, sans erreur de build. Un composant dont le template porte en HTML les classes d'un autre composant Prisme importe aussi ses styles dans son propre, sauf si un composant Angular du même template les apporte déjà. Un composant Angular embarqué (`<lu-*>`, `luButton`…) apporte déjà les siens : les réimporter duplique le CSS dans le bundle du consommateur.
- Host bindings via la métadonnée `host: {}` : classe CSS de base posée directement (`class: 'numericBadge'`), conditionnels via `[class.is-X]` (voir `numeric-badge` pour la forme canonique).
- Garder les composants design system « dumb » ; les connecter aux APIs Lucca via des directives séparées (ex. `simple-select`/`multi-select` + directives API). L'accessibilité clavier est une priorité.
- Règles DX de contributing.md : utiliser les transforms `luBooleanAttribute`/`luNumberAttribute` (ou leurs variantes `luOptional*`) de `@lucca/prisme/core`, réexportés par `@lucca-front/ng/core`, jamais `booleanAttribute`/`numberAttribute` qui acceptent n'importe quelle valeur, éviter les noms d'inputs génériques (`config`, `param`), typer les inputs avec des unions de strings pour l'autocomplétion, ne jamais entrer en collision avec un input natif de l'hôte, un input booléen est à `false` par défaut (le nommer d'après le comportement qu'il active, ex. `hiddenLabel`). Les contrats d'inputs/outputs publiés sont des breaking changes.
- Avant de nommer un input, consulter l'annuaire [docs/property-names.md](docs/property-names.md) : réutiliser le nom, le type et la description existants pour un même concept (`size`, `heading`, `headingLevel`…) et éviter les noms listés comme à proscrire (`hx`, `small`…). Un concept absent s'y ajoute dans la PR qui l'introduit.
- L'anglais est la langue par défaut pour les discussions, commentaires et commits.

### Règles CSS / SCSS

Les règles complètes (nommage, structure de fichiers, exemples) vivent dans `.apm/instructions/scss.instructions.md` : Claude Code les charge dès qu'il touche un `.scss` (via `.claude/rules/scss.md`), la relecture Copilot les applique aux `.scss` d'une PR (via `.github/instructions/`). Invariants non négociables :

- Nommage BEM à plat : `.composant-descendant` (camelCase pour les noms à plusieurs mots), pas d'ID, pas de sélecteur d'élément HTML, pas d'imbrication de nom de classe via `&-`.
- `.mod-*` / `.is-*` / `.palette-*` sont toujours rattachés à une classe de composant, jamais isolés.
- **Propriétés logiques uniquement** (`inline-size`, `margin-inline-start`… — jamais `width`, `margin-left`).
- Toujours utiliser les tokens/variables (`--pr-t-*`, `--palettes-*`, `--components-<name>-*`), jamais de valeur en dur.
- Les styles vivent dans des `@layer` (`reset → base → components → mods → product → utils`) ; le SCSS d'un composant suit le découpage de `_sample/` (`index`/`component`/`vars`/`mods`/`states`/`exports`).
- Tout nouveau composant doit être enregistré dans `packages/scss/src/commons/utils/highlight-prisme.scss`.
- Le SCSS d'un composant n'est chargé par son composant Angular que via le `@use '@lucca-front/scss/src/components/<name>'` de son `.component.scss` : toujours vérifier ce câblage en créant ou déplaçant un composant.

Référence : [Guidelines dev UI](https://prisme.lucca.io/94310e217/p/929c63-guidelines-dev-ui) (Prisme). Le formatage (tabs, ordre alphabétique, hexadécimaux en majuscules…) est vérifié par `npm run lint:style`.

### i18n

Chaque entrypoint qui affiche du texte a un `translations.ts` indexé par locale (`fr-FR`, `en`, `de`…). Les composants les consomment via `getIntl()` / `intlInputOptions()` de `packages/ng/core/translate`, qui résout `LOCALE_ID` (exact → 2 lettres → fallback `en`) et expose un input `[intl]` acceptant des overrides partiels fusionnés avec les défauts. Ne jamais éditer à la main les valeurs traduites des autres locales — les traductions sont gérées dans Lokalise (`npm run i18n:update`).

## Storybook

**Deux versions de TypeScript.** `typescript` reste en 6.x (le compilateur d'Angular et typescript-eslint l'exigent) et c'est lui qui sert au build, à ESLint et aux tests. `@typescript/native` (alias de `typescript` 7.1) ne sert qu'à la docgen Storybook, via `typescript.docgenSpecifier` dans `.storybook/main.ts` : ne pas l'utiliser ailleurs. Son binaire écrase `node_modules/.bin/tsc` (`npx tsc` lance donc TS 7.1) : pour compiler avec la version du repo, utiliser `node node_modules/typescript/bin/tsc`.

`stories/` est découpé en `documentation/` (docs publiques, groupées par thème : forms, overlays, navigation…), `qa/` (pages QA par composant), `e2e/` (tests d'interaction `play`) et `helpers/`. Le lint est fortement assoupli pour `stories/**`. La doc d’API (tables d’inputs) est extraite des sources TypeScript par le docgen de `@storybook/angular-vite`.

- **Stories QA** (`stories/qa/<composant>/`) : un `@Component` wrapper dans `<composant>.stories.ts` avec `templateUrl` pointant vers `<composant>.stories.html`, qui contient une `<table class="demo-QAtable">` comparant côte à côte la version HTML (classes CSS pures) et la version Angular (composants `<lu-*>`). La colonne Angular doit utiliser de vrais composants `lu-*`, jamais du HTML brut avec des classes.
- **Stories de documentation** (`stories/documentation/<catégorie>/<composant>/`) : `Meta`/`StoryObj` standards sur la classe du composant, titre reflétant l'arborescence (`Documentation/<Catégorie>/<Composant>/Angular/<Variante>`) ; les variantes Angular et HTML vivent dans des dossiers frères `angular/` et `html&css/`. Utiliser `generateInputs(inputs, argTypes)` de `stories/helpers/stories`. Aucune story de test (`play`, `*TEST`) dans ce dossier : elles vont dans `stories/e2e/`.
  - **Convention `argTypes`** : chaque arg est rangé dans une `table.category` — `inputs` (`input()`), `outputs` (`output()`), `models` (`model()`). Un output est en plus exposé comme action loggée (`action: '<nom>'`, `control: false`), documente le type émis via `table.type.summary` (`void` si l'`output()` n'a pas de type, sinon `T`) et est bindé dans le template du `render` (`(nom)="nom($event)"`, avec les args passés en `props`). Voir `stories/documentation/_sample/angular/basic.stories.ts`.
  - **Ordre des catégories** : `inputs` > `models` > `story` (contrôles propres à la story) > `outputs` > `translations` > `deprecated 💀`, les catégories de sous-composants (`inputs (<sous-composant>)`) juste après celle du composant. Il est appliqué automatiquement par `.storybook/plugins/argtypes-category-order.ts`, à la page Docs comme à zeroheight : une story n’a pas à déclarer ses argTypes dans cet ordre, mais tout argType doit avoir une catégorie, sinon il s’affiche en tête. zeroheight intègre la story seule et ne montre que les argTypes qu’elle déclare.
  - **Longueur des descriptions** : 120 caractères au plus (hors balises), soit environ trois lignes dans la colonne Description de zeroheight. Une phrase qui dit ce que fait le contrôle ; les précisions (cas limites, exemples, directives à poser) vont dans la page zeroheight ou la JSDoc. Dépasser seulement si c’est indispensable à la compréhension.
- **Tests e2e** (`stories/e2e/`) : un dossier par composant testé, sans catégorie ni `angular/` (`stories/e2e/<composant>/<fichier-de-doc>.stories.ts`). Titre `E2E/<Composant>` quand le composant n'a qu'un fichier, `E2E/<Composant>/<Variante>` s'il en a plusieurs (`E2E/Button/Basic`, `E2E/Button/Counter`…). Le composant est celui réellement testé : une story « field » de la doc (`forms/fields/text/`) va sous `text-input/`, `E2E/TextInput`. Les stories ne sont pas dupliquées : le fichier importe la méta et les stories du fichier de doc (`import meta, { Basic } from '@/stories/…'`), réexporte `export default { ...meta, title: 'E2E/…', tags: ['!autodocs'] }` et déclare les tests via `createTestStory(Basic, play)` (export suffixé `TEST`). Une variante qui n'existe que pour un test est déclarée (non exportée) dans le fichier e2e. Voir `stories/e2e/_sample/basic.stories.ts` et le skill `generate-e2e-test`.

## Git & PR

Ne jamais commit ni push sans demande explicite. Les fix ciblent `master`, les features la branche `release/X.Y` du cycle en cours.

- **Nommage de branche** : `type/kebab-case-description`, avec les mêmes types que les commits (`feat`, `fix`, `chore`, `docs`, `test`, `refactor`) — `fix/select-option-aria-disabled`, `feat/tag-only-icon`. Description courte (50 caractères max), pas de point ni de slash supplémentaire. Le nom de branche n'est **pas** le titre de commit slugifié : ni parenthèses, ni deux-points, ni la phrase entière.
- **Titres de PR et messages de commit** : conventional commits, en anglais, sujet à l'impératif — `type(scope): subject`. Types autorisés : `feat`, `fix`, `chore`, `docs`, `test`, `refactor`. Le scope est le nom de l'entrypoint en kebab-case (`core-select`, `date2`, `approbation-inbox`). Les PR étant squash-mergées, le titre de la PR devient le message de commit conservé dans l'historique : c'est le même exercice. Exception : les PR de release et les PR de synchronisation entre `master` et `release/X.Y` (`chore/sync-*`) se mergent en merge commit, jamais en squash — sinon l'historique commun aux deux branches est écrasé et les mêmes changements réapparaissent aux merges suivants. Leur titre échappe aux conventional commits, il ne devient pas un message de commit.
- **Consultation préalable** : avant d'écrire du code, vérifier dans [contributing.md](contributing.md#before-you-start) si le changement demande d'en discuter d'abord avec l'équipe Prisme ; si oui, le signaler à l'auteur au lieu de commencer.
- **Recette avant PR** : avant tout `gh pr create` d'une branche `fix/*`, lancer le skill `recette-pr-fix` ; ne pas ouvrir la PR si son verdict est ❌, proposer les corrections à la place. Un hook `PreToolUse` refuse `gh pr create` tant que la recette n'a pas enregistré son verdict (`scripts/gate.mjs` du skill).
- **Recette d'une feature** : avant de passer une PR `feat/*` en *Ready for review* (ou de l'ouvrir directement prête), lancer le skill `recette-pr-feature` ; ne pas la passer prête si son verdict est ❌. Pas de hook : une PR de feature peut être ouverte en draft pour avancer pas à pas.
- **Draft ou prête ?** : avant tout `gh pr create`, demander à l'auteur si la PR est prête à être relue — ne jamais choisir le draft par prudence. Prête : PR normale. Pas prête : `--draft`, avec en tête de description une ligne qui dit ce qui reste à faire. Un draft n'est pas regardé par les relecteurs : c'est à l'auteur de passer la PR en *Ready for review*, quand elle remplit les critères de [contributing.md](contributing.md#draft-or-ready-for-review).
- **Description de PR** : partir du template qui correspond au type de PR : `gh pr create --template bugfix.md` pour un `fix`, `--template feature.md` pour un `feat`, sans `--template` pour les autres (`chore`, `docs`, `test`, `refactor`), qui prennent le template par défaut `.github/pull_request_template.txt`. Le premier bloc est la description fonctionnelle reprise dans le changelog, le second — facultatif — est le contexte technique pour les relecteurs. Les séparateurs `-----` sont parsés par c-3po (`check-functional-description`, `release-drafter`) : ne pas les retirer.
- **Écrire pour un humain** : la description est lue par des relecteurs, pas par un outil — elle doit être courte et facile à comprendre. Phrases simples, pas d'énumération du diff (le relecteur l'a sous les yeux). Un changement local et sans ambiguïté se résume en une phrase ; garder les descriptions détaillées pour ce qui touche plusieurs composants, modifie un comportement existant ou demande de justifier un choix d'implémentation. Relire et raccourcir avant de soumettre.
- **Labels** : poser le label de type (`FIX`, `Feature`, `Technical`…).
- **Scope maîtrisé** : rester dans le périmètre demandé, ne pas refactorer en passant. Si un changement hors périmètre paraît nécessaire, le signaler plutôt que de le faire. À la fin du travail, lister explicitement ce qui a été touché en dehors du périmètre demandé — fichier déplacé, helper introduit, nettoyage annexe, dépendance ajoutée — pour que l'auteur de la PR le voie avant de soumettre.
- **Issues** : toute issue a un type (`Bug`, `Feature`, `Task`), qui sert au tri des issues entrantes. Les templates de `.github/ISSUE_TEMPLATE/` le posent quand l'issue est créée depuis GitHub, mais ce frontmatter est ignoré en CLI : toujours passer `gh issue create --type <Bug|Feature|Task>`, avec le corps du template correspondant.

Attentes détaillées côté relecture : [contributing.md](contributing.md#pull-requests).

## Docs & skills

- `docs/*.md` — documents de conception internes de certains composants.
- **Où ranger un skill** — selon qui le lance :
  - Un contributeur de Lucca Front, dans ce repo (recette, stories, tests, release) : `.apm/skills/<nom>/`.
  - Un développeur d'application, dans son projet (migrations, APIs dépréciées) : `.github/skills/<nom>/`, avec un `apm.yml` (`name`, `version`, `description`) à côté du `SKILL.md`, et une ligne dans `.github/skills/README.md`. Les projets l'installent avec APM depuis ce chemin. Un skill qui génère un autre skill pour les applications l'écrit là.
- **Où ranger une règle du repo** (convention de code que Claude doit suivre en écrivant et que la relecture Copilot doit appliquer) : `.apm/instructions/<sujet>.instructions.md`, avec un `applyTo` qui borne les fichiers visés.
- **`.apm/` est la seule source** des skills et des règles internes au repo. `apm install` les déploie dans `.claude/skills/`, `.claude/rules/` et `.github/instructions/` : ces copies sont commitées et ne s'éditent pas à la main (`.agents/`, la copie pour Copilot, est ignorée par git). Après toute modification sous `.apm/`, relancer `apm install` (CLI : `brew install apm`) et commiter le diff ; le job CI `APM audit` échoue sinon, comme pour tout fichier de ces trois dossiers qu'`apm install` n'a pas déployé. La racine du repo n'est pas un paquet pour les applications : elles n'installent que des chemins `.github/skills/<nom>`. Le repo étant public, `apm.yml` ne déclare aucune dépendance vers un dépôt privé.
- `.github/skills/lucca-front/` — skill agent du Design System, écrite à la main, que les projets consommateurs installent avec APM : un pointeur vers la documentation livrée dans `@lucca-front/ng` (`node_modules/@lucca-front/ng/llms.txt`). Cette documentation est générée depuis `scripts/generate-skills/` dans `.github/skills/_lucca-front/llms/`, et régénérée par le hook pre-commit à chaque commit qui touche le code (`npm run skills:update`) (avec les métadonnées du générateur dans `.github/skills/_lucca-front/`), puis copiée dans le package par `scripts/llms-skill`. Les autres dossiers de `.github/skills/` sont écrits à la main.
- La référence du Design System vit sur zeroheight (Prisme).
- **Scripts de skills** — tout script embarqué ou appelé par un skill est écrit en **Node** (JS/TS), en **C#/.NET** ou en **shell** — jamais en Python ou autre langage, pour garder une cohérence globale entre les dépôts.
