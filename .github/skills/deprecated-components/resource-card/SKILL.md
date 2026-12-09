---
name: resource-card
description: 'Migre le composant déprécié ResourceCard (`lu-resource-card`, `.resourceCard`) de Lucca Front vers Card (`lu-card`, `.card2`), là où Card a un équivalent. Lance le schematic `lu-resource-card`, relit son rapport, migre le HTML pur et les surcharges SCSS, et liste les cartes laissées telles quelles. Use when migrating deprecated ResourceCard usages, when someone says « migrer les resource cards », « ResourceCard déprécié », or when a lucca-front-migrate-22-x skill finds `lu-resource-card` left in a project.'
---

# resource-card

Ce skill migre les usages du composant déprécié **ResourceCard** vers **Card** (`@lucca-front/ng/card`) :

- `lu-resource-card` → `lu-card` ;
- `lu-resource-card-wrapper` → `lu-card-wrapper` ;
- `luResourceCardAction` → `luCardAction`.

Le schematic `lu-resource-card` convertit les cartes Angular qui ont un équivalent exact et consigne chaque décision dans un rapport. Ce skill relit ce rapport, migre ce que le schematic ne traite pas (HTML pur, surcharges SCSS, NgModules) et liste les cartes qui restent en ResourceCard.

Références :

- [references/schematic.md](./references/schematic.md) — règles du schematic et raisons du rapport. La lire avant l'Étape 3.
- [references/html.md](./references/html.md) — correspondance des classes CSS, pour le HTML pur et les surcharges SCSS. La lire avant l'Étape 4.

---

## Règles

- **La guideline [Card](https://prisme.lucca.io/94310e217/p/22dd79) fait foi**, pas l'ancien rendu : une Card sert à naviguer, toute sa surface est cliquable, elle ne porte ni chevron ni bouton.
- **Une carte sans équivalent reste en ResourceCard.** Ne pas l'approcher avec une Card qui change son comportement ou son rendu : la lister dans le rapport, avec sa raison. Le composant déprécié fonctionne toujours.
- **Poser la question au dev** quand ni le code ni la guideline ne permettent de trancher. Ne jamais deviner une intention.
- Pas de refacto d'opportunité : on migre les ResourceCards, rien d'autre. Les pistes repérées en chemin vont dans le rapport.

---

## Étape 1 — Prérequis et inventaire

1. Vérifier que le schematic est disponible dans la version installée : `lu-resource-card` doit figurer dans `node_modules/@lucca-front/ng/schematics/collection.json`. Sinon, la version de Lucca Front est trop ancienne : s'arrêter et le dire.
2. Compter, pour donner un ordre de grandeur au dev :
   - les `<lu-resource-card` des templates Angular ;
   - les classes `resourceCard` (`class="resourceCard…"`) dans le HTML pur ;
   - les sélecteurs `.resourceCard*` et les variables `--components-resourceCard*` des feuilles de style.

S'il n'y a rien, s'arrêter : rien à migrer.

## Étape 2 — Schematic

```bash
npx ng g @lucca-front/ng:lu-resource-card --dryRun
npx ng g @lucca-front/ng:lu-resource-card
```

Le premier passage montre les fichiers touchés sans rien écrire. Le second applique la migration et produit `lu-resource-card-migration-report.md` à la racine du projet.

## Étape 3 — Relecture du rapport

### Lignes `converted, check display`

| Raison | Traitement |
|---|---|
| `class or style on the card` | La classe ou le style visait peut-être la structure de ResourceCard. Chercher la règle correspondante, et la traiter à l'Étape 5. |
| `standalone: false, import … in the NgModule` | Ajouter les classes indiquées aux `imports` du NgModule qui déclare le composant. Retirer les classes ResourceCard du module si plus aucun de ses composants ne s'en sert. |

### Lignes `not converted`

Ces cartes restent en ResourceCard. Ne pas les modifier, sauf les raisons de la dernière ligne du tableau : les reporter au rapport final avec leur raison.

| Raison | Pourquoi Card n'a pas d'équivalent |
|---|---|
| `title without action` | Card est toujours un lien ou un bouton. Une carte informative ou un skeleton de chargement n'a pas d'équivalent. |
| `other content in the title` | Le titre d'une Card ne contient que l'action. |
| `disabled action` | `luCardAction` n'a pas d'état désactivé. |
| `side action` | La guideline interdit les boutons sur une Card. Déplacer l'action est une décision produit, pas une migration. |
| `infos` | Card n'a pas de zone à côté du titre. |
| `grid on the card` | Card n'a la disposition en grille que dans un wrapper. |
| `drag and drop` | Card n'a pas encore de réorganisation. |
| `wrapper kept: <fichier:ligne>` | Une autre carte du wrapper n'est pas convertie : le wrapper et toutes ses cartes restent ensemble. |
| `several components in the file`, `aliased import`, `imports not an array`, `ResourceCard used in the code` | Le schematic ne peut pas mettre à jour le TypeScript du composant sans risque. Si la carte n'a pas d'autre raison, proposer au dev de la convertir à la main avec les règles de [references/schematic.md](./references/schematic.md), en mettant à jour les imports du composant (et la requête, pour `viewChild`). |

### Ligne `wrapper content unknown`

Le schematic n'a trouvé aucune carte dans ce wrapper, ou il y a trouvé un composant introuvable dans le projet (composant de librairie, par exemple) : ses cartes viennent d'un composant qu'il n'a pas su relier, ou d'un `ng-template`. Trouver ces cartes à la main.

- Toutes ont un équivalent (aucune raison du tableau ci-dessus ne s'applique) : proposer au dev de convertir le wrapper et ses cartes ensemble, avec les règles de [references/schematic.md](./references/schematic.md).
- Sinon : laisser le wrapper et ses cartes.

### Sections `Tests to check` et `Types left as is`

- **Tests** : mettre à jour les sélecteurs qui visaient une carte convertie (`lu-resource-card` → `lu-card`, classes selon [references/html.md](./references/html.md)). Ne pas toucher à ceux des cartes restées en ResourceCard.
- **Types** : `ResourceCardHeadingLevel` et `RESOURCE_CARD_HEADING_LEVEL` manipulent des chaînes (`'3'`), `CardHeadingLevel` des nombres (`3`). Si plus aucune ResourceCard ne s'en sert, proposer de passer au type Card en convertissant les valeurs. Sinon, laisser.

## Étape 4 — HTML pur

Chercher les éléments qui portent la classe `resourceCard` hors des composants Angular, et les migrer avec [references/html.md](./references/html.md).

Les mêmes cas que dans le schematic restent en ResourceCard (voir [references/html.md](./references/html.md#cartes-laissées-telles-quelles)), avec la même règle du wrapper : un `.resourceCardWrapper` et toutes ses cartes sont convertis ensemble ou pas du tout.

## Étape 5 — Surcharges SCSS

La section `Styles to check` du rapport liste les sélecteurs `.resourceCard*` et les variables `--components-resourceCard*` du projet.

- Une surcharge qui ne vise que des cartes restées en ResourceCard : la laisser.
- Une surcharge qui visait une carte convertie : **proposer de la supprimer**, puisque Card suit déjà la guideline. Ne garder que les besoins de mise en page (marges, positionnement), réécrits sur les classes Card ([references/html.md](./references/html.md#classes)) ou remplacés par des utilitaires `pr-u-*`.
- Une variable qui a un équivalent ([references/html.md](./references/html.md#variables-css)) peut être renommée, si le dev veut garder la surcharge.
- Ne jamais supprimer sans l'accord du dev une surcharge dont le sélecteur peut viser autre chose qu'une carte convertie.

## Étape 6 — Imports CSS

- Si le projet importe les composants SCSS un par un et qu'il a du HTML pur converti, ajouter `@lucca-front/scss/src/components/card2`. Les composants Angular apportent leur propre CSS.
- S'il ne reste plus aucun `.resourceCard` dans le HTML pur, retirer l'import `@lucca-front/scss/src/components/resourceCard`. Ne pas toucher aux imports `components` et `main-all`.

## Étape 7 — Vérification

Lancer le build et le lint du projet. Les erreurs préexistantes, non liées à la migration, sont listées et non corrigées.

## Étape 8 — Rapport

Rendre une section **ResourceCard** :

- **Cartes migrées** : nombre de cartes et de wrappers, Angular et HTML pur.
- **À contrôler visuellement** : fichier et ligne des cartes `converted, check display` et des cartes HTML converties.
- **Laissées en ResourceCard** : nombre par raison, puis fichier, ligne et raison.
- **Surcharges SCSS** : supprimées, réécrites ou conservées avec la raison.
- **Tests et types** mis à jour.
- **Pistes hors périmètre** repérées en chemin.

Supprimer ensuite `lu-resource-card-migration-report.md` : il ne doit pas être commité.

---

## Depuis un skill `lucca-front-migrate-22-x`

Un skill de migration de version ne réimplémente pas cette migration. S'il reste des `lu-resource-card` ou des `.resourceCard` dans le projet, il propose de lancer ce skill et intègre sa section **ResourceCard** dans son propre rapport final.

## Installation dans un projet consommateur

Avec [APM](https://microsoft.github.io/apm/), dans `apm.yml` :

```yaml
dependencies:
  apm:
    - LuccaSA/lucca-front/.github/skills/deprecated-components/resource-card
```

puis `apm install`. Retirer le skill une fois la migration terminée.
