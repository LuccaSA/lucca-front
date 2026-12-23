---
name: qa-feature-check
description: "Recette d'une branche de feature Lucca Front avant de passer sa PR en Ready for review : contexte de la branche, contrat d'API public (inputs/outputs/models ajoutés, breaking changes, JSDoc, transforms, nommage) et câblage d'un nouveau composant (@use SCSS, highlight-prisme, entrypoint, traductions, stories, tests) par script, lint et tests ciblés sur le diff, casse éventuelle des applications LuccaSA (skill qa-luccasa-breaking-check, profondeur low), points de vigilance et marche à suivre pour tester. Rapide (~30 s) : build et suites complètes restent à la CI. Une fois la PR ouverte, démonstration dans Chromium depuis la preview Storybook — chaque nouvelle variante capturée, clavier/ARIA observés, audit d'accessibilité axe et erreurs console —, publiée en commentaire de la PR. À lancer avant de passer une PR feat/* en Ready for review (ou de l'ouvrir prête), ou quand l'utilisateur demande une recette / une vérification de sa branche de feature."
argument-hint: "[--base origin/<branche>] [--issue <n>]"
---

# qa-feature-check

Objectif : en **trente secondes**, dire à l'auteur d'une feature si sa branche est prête à partir en PR, et sinon quoi corriger. Une feature n'a pas de bug à rejouer : la recette vérifie que **le contrat public est propre et complet**, que **le composant est câblé** comme le build ne le vérifie pas, puis **montre ce qui est nouveau**. Le build, le lint complet, la suite de tests et les e2e sont rejoués par la CI : ne jamais les lancer ici.

Périmètre : branches `feat/*` du dépôt lucca-front. À lancer depuis la racine du dépôt ; ailleurs, s'arrêter et le signaler. Ne rien corriger ni commiter de soi-même : rapporter, puis proposer. Seule exception : la doc LLM régénérée par `skills:check` (étape 2), laissée non commitée pour que l'auteur relise le diff.

Ce skill réutilise les scripts de preuve du skill `qa-fix-check` du dépôt (`.claude/skills/qa-fix-check/scripts/`).

## 1. Contexte, contrat et câblage (≈ 2 s)

```bash
node .claude/skills/qa-feature-check/scripts/feature-context.mjs [--base origin/<branche>] [--issue <n>]
```

Le script compare l'état courant (commité, non commité, non suivi) à la base — celle de la PR si elle existe, sinon la plus proche parmi `release/*` et `master`. Il sort une ligne par constat (`✅` `⚠️` `❌` `ℹ️`) et le code 1 s'il y a au moins un `❌`. Il couvre :

- **Branche et base** : `feat/kebab-case` (50 caractères max), base `release/X.Y` du cycle.
- **Contrat public** : membres `input()`/`model()`/`output()` des composants et directives **exportés par le `public-api.ts` de leur entrypoint**, tel que déclaré dans les `exports` de `packages/{ng,prisme}/package.json` (les composants internes sont listés et ignorés), avant/après :
  - ajoutés (`ℹ️ New API`) et contrôlés : JSDoc sur chaque input et model, transform `luBooleanAttribute`/`luNumberAttribute` dans un paquet dont le `core` les exporte (`booleanAttribute`/`numberAttribute` sinon : `prisme` sur `master` avant la 22.2), nom générique, collision avec un attribut HTML natif, `string` là où une union de littéraux s'impose ;
  - supprimés, renommés ou modifiés (type, défaut, y compris un objet, `required`, transform), classes parentes non exportées comprises : `⚠️ Breaking?` — à trancher à l'étape 3 ;
  - exports retirés d'un `public-api.ts`, décorateurs `@Input`/`@Output` ajoutés.
- **Câblage** : `@use`/`@forward '@lucca-front/scss/src/components/<name>'` dans le `.component.scss` d'un nouveau composant (⚠️ à confirmer : certains n'ont que des styles locaux) ou perdu par un composant existant (❌), nouveau composant SCSS enregistré dans `highlight-prisme.scss`, nouvel entrypoint déclaré dans les `exports` de son `package.json` (`"./<name>": "./<name>/public-api.ts"`), avec un `public-api.ts` existant, nouvelles clés de `translations.ts` présentes dans toutes les locales.
- **Docs et tests** : nouvelle API sans story de documentation, sans story QA, sans spec ni e2e ; `CHANGELOG.md` de composant touché (mis à jour à la release, pas dans la PR).
- **Périmètre** (`ℹ️`) : entrypoints et composants SCSS touchés, cibles de lint, issue liée. Les réutiliser, ne pas les recalculer.

Ne pas revérifier à la main ce que le script couvre.

## 2. Lint, tests ciblés et doc générée (en arrière-plan, ≈ 15 s)

Lancer **en arrière-plan** (`run_in_background`), dès la sortie du script, et passer à l'étape 3 sans attendre :

```bash
MB=$(git merge-base <base> HEAD)
FILES=$( (git diff --name-only --diff-filter=d $MB; git ls-files --others --exclude-standard) | sort -u)
TS=$(echo "$FILES" | grep -E '^packages/.+\.(ts|mjs|js)$')
SCSS=$(echo "$FILES" | grep -E '^packages/.+\.scss$')
[ -n "$TS" ] && npx eslint --quiet ${=TS}
[ -n "$SCSS" ] && npx stylelint ${=SCSS}
[ -n "$TS" ] && npx vitest related --run ${=TS}
```

(`${=VAR}` : découpage en mots sous zsh ; sous bash, `$VAR` suffit.) Sauter une commande dont la liste est vide. Pas de build ni de `tsc` : la compilation est vérifiée par la CI.

**Doc LLM générée** — en parallèle, rejouer le job CI « Skill in sync with the code » : une feature change presque toujours l'API ou les stories qu'il documente.

```bash
git status --porcelain -- .github/skills/_lucca-front scripts/generate-skills/component-metadata.json
npm run skills:check
```

Ne lancer `skills:check` que si la première commande ne sort rien : il régénère les fichiers avant de les comparer, et écraserait des modifications en cours. Il génère depuis `HEAD` (`--ref HEAD`) : les modifications non commitées ne sont pas vues — s'il y en a dans `packages/` ou `stories/`, le dire dans « Non vérifié » et le relancer après le commit. S'il échoue, les fichiers régénérés restent dans le working tree : c'est la correction, à laisser **non commitée** pour que l'auteur relise le diff (`git diff --stat -- .github/skills/_lucca-front`).

**Casse dans les applications LuccaSA** — une feature part en mineure : elle peut ajouter, mais ne doit casser aucune application. Extraire la surface publique modifiée (≈ 3 s) :

```bash
node .claude/skills/qa-luccasa-breaking-check/scripts/extract-surface.mjs --base <base> --json > <scratchpad>/surface.json
```

Si `signals` est vide, le contrôle est fait (✅). Sinon, chercher les usages en profondeur `low` puis classer chaque fichier trouvé selon l'étape 3 du skill `qa-luccasa-breaking-check`, et en tirer son verdict 🟢 / 🟠 / 🔴 :

```bash
node .claude/skills/qa-luccasa-breaking-check/scripts/search-usages.mjs --depth low --json < <scratchpad>/surface.json > <scratchpad>/usages.json
```

La recherche coûte ≈ 6,5 s par terme : une feature qui ne fait qu'ajouter n'en a en général aucun, mais un refactoring du composant peut en produire beaucoup. Annoncer le nombre de termes et la durée estimée au lancement, et préparer l'étape 3 pendant la recherche.

## 3. Points de vigilance et test manuel

Appliquer le skill `review-pr-audit` **en mode branche locale** (sans argument), avec la base donnée par le script, en ne produisant que deux de ses sections :

- **Points de vigilance** — échelle 🔴🟡🔵, trois points au maximum, section omise s'il n'y a rien. Pour une feature, regarder en priorité :
  1. **les `⚠️ Breaking?` du script** : un changement de contrat publié dans une mineure est 🔴, sauf s'il est rétrocompatible pour tout consommateur (défaut équivalent, type élargi) — le dire. Le verdict LuccaSA de l'étape 2 dit si des applications l'utilisent : un 🟢 ne rend pas le changement rétrocompatible (les consommateurs externes et les branches non par défaut ne sont pas cherchés), il en réduit seulement l'impact ;
  2. **le glossaire des inputs** : croiser chaque `input`/`model` de la ligne `ℹ️ New API` avec `docs/property-names.md` (écarter `intl`, l'override de traductions commun à tous les composants) :
     - **nom à éviter** — le nom figure dans la colonne « Avoid » d'un concept et l'input porte bien ce concept (ex. `open` pour un état déplié → `expanded`) : 🟡, proposer le nom du glossaire. Un nom « Avoid » reste valable pour un autre concept (`level` sur `lu-priority-level`) ;
     - **même nom, autre contrat** — le nom est dans le glossaire avec un autre type ou une autre description (ex. `headingLevel` typé en string) : 🟡, proposer d'aligner ;
     - **concept partagé absent** — concept transverse (même nom sur plusieurs composants, ou visiblement réutilisable) absent du glossaire : 🔵, proposer la ligne à ajouter dans la PR (type, description, noms à éviter). Un input propre à un composant (`minimumFractionDigits`) reste hors du glossaire ;
  3. **la conformité à la demande** : l'issue liée (ligne `ℹ️ Linked issue`) et, si elle pointe une guideline Prisme ou une maquette Figma, la page zeroheight (`search-pages` → `get-page`) : variantes, valeurs d'inputs et comportements attendus ;
  4. **ce que le script ne voit pas** : accessibilité clavier et ARIA du nouveau comportement, styles des composants embarqués par le template importés dans le `.component.scss`, args de story égaux aux défauts du composant, effets sur les usages existants du composant.
- **Comment tester** — trois à cinq étapes, utilisables telles quelles dans la description de la PR.

Ne pas répéter un constat déjà fait par le script. Ne lire au-delà du diff que si c'est nécessaire.

## 4. Rapport

Attendre la fin de l'étape 2, puis répondre en français, court, sans préambule :

```markdown
**Recette `<branche>`** · base `<base>` · <n> fichiers · <verdict>

### Vérifications
<lignes ❌ et ⚠️ du script, telles quelles ; « ✅ Contrat et câblage » s'il n'y en a aucune>
<ligne ℹ️ New API, telle quelle>
<✅ ou ❌ Lint (eslint/stylelint) — en cas d'échec, les erreurs utiles>
<✅ ou ❌ Tests (n fichiers, n tests) — en cas d'échec, le test et l'assertion>
<✅ ou ❌ Doc LLM générée — en cas d'échec, les fichiers régénérés, à commiter ; ℹ️ sauté si des fichiers générés étaient déjà modifiés>
<✅ / ⚠️ / ❌ Applications LuccaSA — ✅ sans signal ou 🟢 ; ⚠️ 🟠 (usages à risque ou recherche incomplète) ; ❌ 🔴, suivi des usages cassés au format du skill `qa-luccasa-breaking-check`>

### Points de vigilance   ← omise s'il n'y a rien
- 🟡 …

### Comment tester
1. …

### Non vérifié
- <ce que la recette n'a pas contrôlé et pourquoi : build et e2e (CI), démonstration à venir, conformité Figma sans maquette liée…>
```

« Non vérifié » est toujours présent : un manque passé sous silence se lit comme « couvert ». Y rappeler, quand le contrôle LuccaSA a tourné, qu'il ne voit que les changements commités et les branches par défaut des applications.

Une casse 🔴 peut être acceptable quand elle révèle un bug de l'application (signal non appelé, valeur d'un mauvais type) : seul l'auteur en décide. S'il l'accepte explicitement, la ligne passe en ⚠️ avec sa raison, et les usages concernés vont dans la description de la PR, pour prévenir les équipes.

Verdict, en un mot : **✅ Prête** (aucun ❌, aucun 🔴), **⚠️ À vérifier** (des ⚠️ ou 🟡 seulement), **❌ À corriger** (au moins un ❌ ou 🔴).

Si le verdict est ❌, ne pas passer la PR en Ready for review (ni l'ouvrir prête) : proposer les corrections et attendre l'accord de l'utilisateur. Sinon :

- **PR déjà ouverte en draft** (cas courant : draft ouvert tôt, recette avant la relecture) : vérifier que sa description suit le template ci-dessous et la compléter si besoin (`gh pr edit`), puis, avec l'accord de l'auteur — c'est à lui de passer sa PR en Ready for review —, lancer `gh pr ready <n>`.
- **Pas encore de PR** : elle peut être ouverte avec le template `feature.md` (`gh pr create --template feature.md`) : premier bloc = description fonctionnelle reprise dans le changelog, en langage utilisateur ; « Comment tester » traduit en anglais dans le second bloc ; label `:bookmark::sparkles: Feature` (`--label ":bookmark::sparkles: Feature"`). Les cases de la checklist sont des constats de l'auteur : les lui laisser.

## 5. Démonstration (une fois la PR ouverte ou passée en Ready for review)

**Enchaîner sans demander.** Dans la même réponse que `gh pr create` ou `gh pr ready`, lancer l'attente de la preview en arrière-plan et préparer les scénarios pendant le déploiement. Seule la publication du commentaire attend l'accord de l'utilisateur.

Une feature se démontre sur **la preview de la PR seule** : `release/*` n'est pas déployée, et `master` n'a pas les autres features du cycle — une comparaison avant/après mélangerait les deux. La démonstration montre donc **chaque nouveauté**, et vérifie **l'absence de violation d'accessibilité et d'erreur console** sur les stories touchées.

Les scripts sont ceux de `qa-fix-check` ; les prérequis aussi (`gh` ≥ 2.99.0 pour `--attach`, `npx playwright install chromium` si Chromium manque, relance hors sandbox si le sandbox bloque).

1. **Attendre la preview** : même boucle que l'étape 5.1 de `qa-fix-check` (job `Deploy Lucca Front staging` réussi sur le dernier commit). Ne démontrer que sur `deploy: success`.
2. **URL** : `<domaine>/PR-<n>`, domaine lu dans le commentaire du bot « Storybook preview deployed ».
3. **Choisir les stories** : celles de la documentation qui montrent la nouveauté d'abord, la story QA ensuite.

   ```bash
   node .claude/skills/qa-fix-check/scripts/prove.mjs --list <after> <composant>...
   ```

4. **Un scénario par nouveauté** (nouvelle variante, nouvelle valeur d'input, nouveau comportement), dans `<dossier>/<état>.mjs` (scratchpad, chemin absolu). Le scénario met la story dans l'état voulu et **observe ce qu'une capture ne montre pas** : rôle et attributs ARIA, élément focus après Tab/flèches, valeur émise. Même format que dans `qa-fix-check`, sans `reproduced` :

   ```js
   // <what is shown, in one sentence>
   export default async function ({ page, settle }) {
   	// set the state: fill, Tab, arrow keys, open an overlay…
   	await settle();
   	return { observed: { '<what is read>': <value> }, detail: '<what was observed>' };
   }
   ```

5. **Lancer un appel par état**, sans `--before` :

   ```bash
   node .claude/skills/qa-fix-check/scripts/prove.mjs --after <after> --out <dossier> --story <storyId> \
     --scenario <dossier>/<état>.mjs --name <état> [--touch] [--hover <sélecteur>] [--video]
   ```

   Le verdict attendu est `ℹ️ No "before" to compare` : c'est normal ici. Ce qui compte :
   - **l'image** — la regarder : elle doit montrer la nouveauté telle que décrite dans la PR ; sinon revoir le scénario ;
   - **les valeurs observées** — conformes à la guideline (rôle, focus, valeur) ;
   - **`a11y`** — toute violation sur une story nouvelle est à signaler (🔴 si elle touche le clavier ou les lecteurs d'écran) ; sur une story existante, ne pas conclure sans comparaison : le dire dans « Non vérifié » ;
   - **`console`** — toute erreur est à signaler ;
   - `❌ Could not prove` — corriger le sélecteur ou le scénario ; après deux essais, « Non vérifié » avec la cause.

   Un comportement clavier démontré ici mérite souvent un test e2e : le proposer via le skill `test-e2e-writing`.
6. **Publier** en commentaire de la PR, en anglais, après avoir montré le brouillon à l'utilisateur et obtenu son accord. Chaque image ou vidéo est référencée dans le body avec **exactement le même chemin absolu** que dans `--attach` ; une vidéo seule dans son paragraphe, sous 10 Mo.

   ```bash
   gh pr comment <n> --body-file <dossier>/comment.md --attach <dossier>/<fichier>.png [--attach …]...
   ```

Anatomie du commentaire :

```markdown
## Feature preview

**1. <what the reviewer should see, e.g. "Duration picker in days unit, with a 0.5 step">**

![](<dossier>/<fichier>--after.png)

| Observed | Value |
| --- | --- |
| <e.g. emitted value after ArrowUp> | `P0.5D` |

**2. …**

<sub>Shown on the Storybook preview `PR-<n>` · story `<storyId>` · Chromium 1280×800 @2x · <state></sub>

**Accessibility (axe):** <"no violation on the new stories", or the rules per story>

**Not covered:** <variants, themes or states not shown, and why — no before/after comparison: release branches are not deployed>
```
