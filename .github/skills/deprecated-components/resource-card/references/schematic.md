# Ce que fait le schematic `lu-resource-card`

`npx ng g @lucca-front/ng:lu-resource-card` remplace le composant déprécié `lu-resource-card` (et son wrapper) par `lu-card` (et `lu-card-wrapper`). Contrairement au Label, une mauvaise conversion ne change pas seulement l'affichage : elle peut faire disparaître un titre, un badge ou une action, sans erreur de compilation. Le schematic ne convertit donc que les cartes qui ont un équivalent exact dans Card, laisse les autres telles quelles, et consigne chaque décision dans un rapport que ce skill relit.

Les règles suivent la guideline Card de Prisme : une Card est toujours un lien de navigation, toute sa surface est cliquable, elle ne porte ni chevron ni bouton, et son sous-titre apporte une information neuve (statut, date, auteur).

## Détection

- Templates de composants Angular uniquement, inline ou `templateUrl`. Le HTML pur (`.resourceCard`, `.resourceCard-layout-*`) n'est pas touché : ce skill le traite (voir [html.md](html.md)).
- Éléments `lu-resource-card` et `lu-resource-card-wrapper`, y compris quand ils portent une directive structurelle (`*ngIf`, `*featureFlagEnabled`…).
- Le schematic parcourt tout le projet avant d'écrire : il a besoin de savoir quels composants rendent une ResourceCard (voir [Wrapper](#wrapper)).

## Carte convertie ou laissée telle quelle

Une carte est convertie seulement si **aucune** de ces conditions n'est remplie. Sinon, elle reste en `lu-resource-card`, inchangée, avec une ligne `not converted` dans le rapport.

| Condition | Raison dans le rapport | Pourquoi |
|---|---|---|
| Aucun élément `luResourceCardAction` parmi les enfants | `title without action` | Le titre de Card ne projette que `[luCardAction]` : un titre en texte disparaîtrait. Une Card est toujours un lien. |
| Autre contenu que l'action dans le titre : texte, interpolation, élément sans slot (`lu-numeric-badge`…), `<ng-content />` | `other content in the title` | Seul `[luCardAction]` est projeté dans le titre de Card. Espaces et commentaires ne comptent pas. |
| `disabled` / `[disabled]` sur l'action (lien ou bouton) | `disabled action` | Card attend le `disabled` natif sur un bouton, ou un lien sans `href`. |
| Élément `resourceCardAction`, ou `ngProjectAs="[resourceCardAction]"` | `side action` | Card n'a pas de colonne d'actions, et la guideline exclut les boutons sur les cartes. Retirer l'action ou la sortir de la carte est une décision de l'équipe produit. |
| Infos (`resourceCardInfos`) | `infos` | Card n'a pas de zone à côté du titre, et la guideline ne dit pas encore où placer ces informations. |
| `grid` / `[grid]` sur la carte | `grid on the card` | Dans Card, la grille ne se règle que sur le wrapper. |
| `draggable` / `[draggable]` ou `cdkDrag` sur la carte, ou wrapper `draggable` | `drag and drop` | Hors périmètre pour l'instant. |
| Le fichier déclare plusieurs composants | `several components in the file` | Les templates et les imports devraient être rattachés chacun à leur décorateur. |
| Import ResourceCard ou Card avec un alias (`as RC`) | `aliased import` | Les imports sont réécrits avec les noms exportés. |
| `imports` du composant qui n'est pas un tableau (`imports: SHARED_IMPORTS`) | `imports not an array` | Les classes Card ne peuvent pas y être ajoutées. |
| Classe ResourceCard utilisée dans le code du composant (`viewChild(ResourceCardComponent)`…) | `ResourceCard used in the code` | Son import serait retiré, et la requête ne trouverait plus la carte. |

Les enfants placés dans des blocs `@if` / `@for` / `@switch` ou sous une directive structurelle sont examinés comme s'ils étaient directement dans la carte : la projection Angular les traite ainsi. Un `ng-container` sans attribut de slot, lui, est projeté dans le contenu par défaut : une action placée dedans finirait dans le contenu de Card, la carte reste donc telle quelle.

Les quatre dernières conditions portent sur le composant : elles laissent toutes ses cartes et tous ses wrappers tels quels.

## Correspondances

| ResourceCard | Card |
|---|---|
| `<lu-resource-card>` | `<lu-card>` |
| `headingLevel`, `[headingLevel]`, `size`, `[size]` | identiques (les valeurs `'1'`…`'6'` sont acceptées par le transform de Card) |
| autres attributs, classes, directives, `[attr.*]`, directive structurelle | conservés |
| `a[luResourceCardAction]`, `button[luResourceCardAction]` | `luCardAction`, les autres attributs de l'élément conservés (`luTooltip`, `type`, `(click)`…) |
| élément `resourceCardContent` | attribut retiré, l'élément reste (contenu par défaut de Card) |
| `<lu-bubble-icon resourceCardIllustration icon="x" />`, seule et sans autre input (`palette`, `alt`, `size`, `bubbleDirection`) | input `bubbleIcon` sur `lu-card`, écrit comme l'était `icon` (`icon="x"`, `[icon]="e"`, `icon="{{ e }}"`), l'élément est retiré. Seulement si l'illustration est placée directement dans la carte : dans un bloc ou sous une directive structurelle, elle perdrait sa condition, et son attribut est renommé en `cardHeaderStartSlot` |
| tout autre élément `resourceCardIllustration` | attribut renommé en `cardHeaderStartSlot` |

Un `ng-container` qui porte un attribut de slot garde son rôle : `<ng-container resourceCardIllustration>` devient `<ng-container cardHeaderStartSlot>`, `<ng-container resourceCardContent>` devient `<ng-container>`. Une Bubble icon seule dans un `<ng-container resourceCardIllustration>` suit la même règle que si elle portait l'attribut.

## Wrapper

Un wrapper et ses cartes sont convertis **ensemble ou pas du tout**. Une ResourceCard dans un `lu-card-wrapper` ne reçoit ni sa taille ni sa grille, et une Card dans un `lu-resource-card-wrapper` n'est ni dans une liste ni dans la grille.

- Les cartes d'un wrapper sont les `lu-resource-card` de son contenu dans le même template, **et** celles rendues par les composants de son contenu : un `<app-goal-card>` dont le template a pour racine une `lu-resource-card` compte comme une carte du wrapper.
- Si toutes ces cartes sont convertibles, le wrapper devient `<lu-card-wrapper>` (`grid`, `[grid]`, `size`, `[size]` et les autres attributs conservés) et toutes ses cartes sont converties.
- Si une seule ne l'est pas, le wrapper et toutes ses cartes restent tels quels. Les cartes convertibles sont signalées `not converted`, raison `wrapper kept: <file:line>`.
- Un wrapper `draggable` reste tel quel, avec ses cartes (`drag and drop`).
- Un wrapper qui contient `<ng-content />` reçoit les cartes que d'autres composants placent dans la balise de son composant (`<app-card-shell><lu-resource-card>…`) : elles sont ses cartes.
- Un wrapper sans carte détectable, ou qui contient un composant introuvable dans le projet (composant de librairie, par exemple), reste tel quel avec ses cartes (`wrapper content unknown`) : ce composant peut rendre des ResourceCards.
- Une carte rendue par un composant utilisé hors de tout wrapper, ou dans plusieurs wrappers, n'est convertie que si tous ces wrappers le sont.

## Imports TypeScript

Depuis `@lucca-front/ng/resource-card` vers `@lucca-front/ng/card`, dans les `imports` du composant et dans l'import TS :

| Avant | Après |
|---|---|
| `ResourceCardComponent` | `CardComponent` |
| `ResourceCardWrapperComponent` | `CardWrapperComponent` |
| `ResourceCardButtonComponent`, `ResourceCardLinkComponent` | `CardActionDirective` (une seule fois) |

- Une classe n'est retirée que si plus rien dans le template ne l'utilise. Dans un template où des cartes restent, les imports ResourceCard sont conservés et les imports Card ajoutés.
- `BubbleIconComponent` est retiré quand une Bubble icon est devenue l'input `bubbleIcon` et que le template n'en utilise plus.
- Les types et constantes (`ResourceCardHeadingLevel`, `RESOURCE_CARD_HEADING_LEVEL`, `ResourceCardSize`, `RESOURCE_CARD_SIZE`) ne sont pas renommés : `ResourceCardHeadingLevel` contient des chaînes (`'1'`…`'6'`), `CardHeadingLevel` des nombres. Leurs usages sont listés dans le rapport.
- Composant `standalone: false` : le template est migré mais les `imports` ne sont pas touchés (Angular les refuse). La ligne du rapport passe en `check` et indique les classes à importer dans le NgModule. Si le composant n'a qu'un wrapper converti, sans carte à lui, c'est la ligne du wrapper qui porte cette indication.

## Rapport

La console affiche un résumé : cartes converties, cartes laissées par raison. Le schematic écrit aussi `lu-resource-card-migration-report.md` à la racine du projet (en anglais, comme toute sortie du schematic) :

```md
## Cards

| File:line | Result | Reason |
|---|---|---|
| src/app/goals/goal-list.component.html:12 | converted | |
| src/app/review/review-card.component.html:4 | not converted | infos |
| src/app/docs/doc-card.component.html:8 | not converted | side action |
| src/app/goals/goal-card.component.html:3 | not converted | wrapper kept: src/app/goals/goal-list.component.html:10 |

## Styles to check

| File:line | Selector or variable |
|---|---|
| src/app/goals/goal-card.component.scss:14 | .resourceCard-layout-content |

## Tests to check

| File:line | Match |
|---|---|
| e2e/goals.spec.ts:42 | lu-resource-card |

## Types left as is

| File:line | Symbol |
|---|---|
| src/app/shared/card.ts:3 | ResourceCardHeadingLevel |
```

| Résultat | Cas |
|---|---|
| `converted` | carte convertie sans changement de mise en page attendu |
| `converted, check display` | carte qui porte une `class` ou un `style` (surcharge possible), composant `standalone: false` |
| `not converted` | toutes les conditions de [Carte convertie ou laissée telle quelle](#carte-convertie-ou-laissée-telle-quelle) et de [Wrapper](#wrapper) |

- **Styles to check** : les fichiers `.scss` / `.css` du projet qui citent une classe `resourceCard*` ou une variable `--components-resourceCard*`. Ces surcharges ne s'appliquent plus aux cartes converties ; le schematic ne les modifie pas.
- **Tests to check** : les fichiers de test (`*.spec.ts`, `*.e2e-spec.ts`, fichiers d'un dossier `e2e/`) qui citent `lu-resource-card` ou une classe `resourceCard*` : leurs sélecteurs ne trouveront plus les cartes converties.
- **Types left as is** : les usages des types et constantes ResourceCard, hors ligne d'import.

Les lignes du rapport sont triées par fichier puis par ligne. La ligne d'une carte est celle de sa balise ouvrante, dans le fichier avant la migration.

### Écriture

- Les éléments et attributs sont renommés sur place : le reste de la balise, les retours à la ligne et l'indentation ne changent pas.
- Un élément retiré (Bubble icon devenue `bubbleIcon`, `ng-container` qui ne contenait qu'elle) part avec sa ligne s'il l'occupait seul.
- Un nouvel attribut (`bubbleIcon`) est ajouté à la fin de la balise ouvrante de `lu-card`.
- Template entièrement converti : l'import TS depuis `@lucca-front/ng/resource-card` est remplacé sur place par l'import depuis `@lucca-front/ng/card` (noms triés), et chaque classe est remplacée sur place dans `imports` (sans doublon).
- Template en partie converti : l'import ResourceCard est conservé, l'import Card est ajouté juste après, et les classes Card sont ajoutées à la fin de `imports`.

## Fixtures

`packages/ng/schematics/lu-resource-card/tests/input` → `output`, avec le rapport attendu :

1. `basic` — lien et bouton, `resourceCardContent` sur un élément et sur un `ng-container`, `headingLevel` / `size` statiques et bindés, attributs et directive structurelle (`*featureFlagEnabled`) conservés, `class` / `[style.--components-resourceCard-*]` → `check display`
2. `illustration` — Bubble icon seule (`icon` statique, `[icon]` bindé dans un `ng-container`) → `bubbleIcon` ; Bubble icon avec `palette` ou `bubbleDirection` / `alt`, image dans un `ng-container`, Bubble icon dans un `@if` → `cardHeaderStartSlot` ; `icon="{{ … }}"` → `bubbleIcon="{{ … }}"` ; `BubbleIconComponent` conservé
3. `wrapper` — wrapper converti (`grid`, `size`, `@for`) ; wrapper gardé parce qu'une carte ne l'est pas ; wrapper `draggable` ; imports ResourceCard conservés et imports Card ajoutés
4. `goal-list` + `goal-card` — carte d'un composant enfant dans un wrapper : convertis ensemble
5. `folder-list` + `folder-card` — carte d'un composant enfant bloquée (action latérale) : le wrapper et la carte de son propre template restent
6. `not-converted` — titre en texte, titre en skeleton, `<ng-content />`, badge à côté de l'action, action `disabled` / `[disabled]`, `resourceCardAction` et `ngProjectAs`, infos, `grid` sur la carte, `cdkDrag`, action dans un `ng-container` sans slot
7. `template-url` — template externe, wrapper et cartes convertis, imports ResourceCard remplacés, `BubbleIconComponent` et son import retirés
8. `legacy-module` — composant `standalone: false` : template migré, pas d'`imports` ; `legacy-wrapper` — composant `standalone: false` qui n'a qu'un wrapper : la ligne du wrapper indique l'import à ajouter
9. `defer` — carte convertie dans un `@defer`, skeleton resté en ResourceCard dans son `@placeholder` : les imports ResourceCard sont conservés
10. `card-shell` + `shell-user` — wrapper avec `<ng-content />` et carte placée dans la balise de son composant : convertis ensemble
11. `unknown-tag` — wrapper avec une carte connue et un composant introuvable : wrapper et carte restent (`wrapper content unknown`, `wrapper kept`)
12. `two-components`, `aliased-import`, `shared-imports`, `view-child` — composants dont le TypeScript ne peut pas être mis à jour sans risque : laissés tels quels
13. `goal-card.component.scss`, `goals.e2e-spec.ts`, `card-level.ts` — surcharges SCSS, test e2e et type `ResourceCardHeadingLevel` listés dans le rapport, fichiers inchangés
