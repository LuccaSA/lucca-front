# skeleton — Code & Implementation

**Sommaire**

- Angular
  - Data table body
  - Index table body
  - Shape
  - Table body
  - Text
- HTML/CSS
  - Align
  - Circle
  - Dark
  - Square
  - Texts
  - Titles
  - Width

📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-loaders-skeleton--docs)

## Angular

Mots-clés : placeholder, chargement, loading

### Data table body

Component selector : `lu-skeleton-data-table`

```css
@forward '@lucca-front/scss/src/components/skeleton';
@forward '@lucca-front/scss/src/components/dataTable';
```

```js
import { SkeletonDataTableComponent } from '@lucca-front/ng/skeleton';
```

```html
<div class="dataTableWrapper">
	<table class="dataTable skeleton is-loading" inert="inert">
		<thead class="dataTable-head">
			<tr class="dataTable-head-row">
				<th class="dataTable-head-row-cell">Lorem</th>
				<th class="dataTable-head-row-cell mod-alignCenter">Ipsum</th>
				<th class="dataTable-head-row-cell mod-alignEnd">Dolor</th>
			</tr>
		</thead>
		<lu-skeleton-data-table dataTableBodyOnly [cols]="3" [rows]="8" [colsAlign]="{ '2': 'center', '3': 'end' }" />
	</table>
</div>
```

### Index table body

Component selector : `lu-skeleton-index-table`

```css
@forward '@lucca-front/scss/src/components/skeleton';
@forward '@lucca-front/scss/src/components/indexTable';
```

```js
import { SkeletonIndexTableComponent } from '@lucca-front/ng/skeleton';
import { IndexTableComponent, IndexTableHeadComponent, IndexTableRowCellHeaderComponent, IndexTableRowComponent } from '@lucca-front/ng/index-table';
```

```html
<lu-index-table inert="inert">
	<thead luIndexTableHead>
		<tr luIndexTableRow>
			<th luIndexTableCell>Label</th>
			<th luIndexTableCell align="center">Label</th>
			<th luIndexTableCell align="end">Label</th>
		</tr>
	</thead>
	<lu-skeleton-index-table tableBodyOnly [cols]="3" [rows]="8" [colsAlign]="{ '2': 'center', '3': 'end' }" />
</lu-index-table>
```

### Shape

Component selector : `lu-skeleton-shape`

```js
import { SkeletonShapeComponent } from '@lucca-front/ng/skeleton';
```

```html
<lu-skeleton-shape />
```

### Table body

```js
import { SkeletonTableComponent } from '@lucca-front/ng/skeleton';
```

```html
<table class="table skeleton is-loading" inert="inert">
	<thead class="table-head">
		<tr class="table-head-row">
			<th class="table-head-row-cell">Lorem</th>
			<th class="table-head-row-cell mod-alignCenter">Ipsum</th>
			<th class="table-head-row-cell mod-alignRight">Dolor</th>
		</tr>
	</thead>
	<lu-skeleton-table tableBodyOnly [cols]="3" [colsAlign]="{ '2': 'center', '3': 'end' }" />
</table>
```

### Text

Component selector : `lu-skeleton-text`

```js
import { SkeletonTextComponent } from '@lucca-front/ng/skeleton';
```

```html
<lu-skeleton-text />
```

## HTML/CSS

Classe CSS : `.skeleton`

La classe `.skeleton` englobe les différents éléments enfants (`.skeleton-item`) qui seront affichés lors de la phase de chargement. 

Le statut `.is-loading` active l'état de chargement des éléments enfants.

### Align

```css
@forward '@lucca-front/scss/src/components/skeleton';
```

```html
<div class="skeleton is-loading">
	<span class="skeleton-item" style="--components-skeleton-text-width: 50%"></span>
	<span class="skeleton-item mod-alignCenter" style="--components-skeleton-text-width: 50%"></span>
	<span class="skeleton-item mod-alignRight" style="--components-skeleton-text-width: 50%"></span>
</div>
```

### Circle

Les formes permettent de marquer le chargement de certains éléments spécifiques comme les [avatars](https://prisme.lucca.io/94310e217/p/42b330-avatar).

Il est possible de contrôler les taille des formes plus précisement via les variables `--components-skeleton-shape-height` et `--components-skeleton-shape-width`.

```css
@forward '@lucca-front/scss/src/components/skeleton';
```

```html
<div class="skeleton is-loading pr-u-displayFlex pr-u-gap100 pr-u-alignItemsCenter">
	<span class="skeleton-item mod-circle mod-XS"></span>
	<span class="skeleton-item mod-circle mod-S"></span>
	<span class="skeleton-item mod-circle"></span>
	<span class="skeleton-item mod-circle mod-L"></span>
	<span class="skeleton-item mod-circle mod-XL"></span>
	<span class="skeleton-item mod-circle mod-XXL"></span>
</div>
```

### Dark

L'option sombre permet d'optimiser l'affichage du skeleton sur un fond gris. 

`.mod-dark` peut être utilisé sur `skeleton-item` pour une mise en forme plus fine.

```css
@forward '@lucca-front/scss/src/components/skeleton';
```

```html
<div class="skeleton mod-dark is-loading">
	<h1 class="skeleton-item"></h1>
	<span class="skeleton-item"></span>
</div>
```

### Square

Les formes permettent de marquer le chargement de certains éléments spécifiques comme les [avatars](https://prisme.lucca.io/94310e217/p/42b330-avatar).

Il est possible de contrôler les taille des formes plus précisement via les variables `--components-skeleton-shape-height` et `--components-skeleton-shape-width`.

```css
@forward '@lucca-front/scss/src/components/skeleton';
```

```html
<div class="skeleton is-loading pr-u-displayFlex pr-u-gap100 pr-u-alignItemsCenter">
	<span class="skeleton-item mod-square mod-XS"></span>
	<span class="skeleton-item mod-square mod-S"></span>
	<span class="skeleton-item mod-square"></span>
	<span class="skeleton-item mod-square mod-L"></span>
	<span class="skeleton-item mod-square mod-XL"></span>
	<span class="skeleton-item mod-square mod-XXL"></span>
</div>
```

### Texts

```css
@forward '@lucca-front/scss/src/components/skeleton';
```

```html
<div class="skeleton is-loading">
	<span class="skeleton-item"></span>
	<span class="skeleton-item pr-u-bodyS"></span>
	<span class="skeleton-item pr-u-bodyXS"></span>
</div>
```

### Titles

Les skeletons fonctionnent également avec les utilitaires dédiés à la taille des titres `.pr-u-h1`, `.pr-u-h2`, `.pr-u-h3` et `.pr-u-h4`

```css
@forward '@lucca-front/scss/src/components/skeleton';
```

```html
<div class="skeleton is-loading">
	<h1 class="skeleton-item"></h1>
	<h2 class="skeleton-item"></h2>
	<h3 class="skeleton-item"></h3>
	<h4 class="skeleton-item"></h4>
</div>
```

### Width

```css
@forward '@lucca-front/scss/src/components/skeleton';
```

```html
<div class="skeleton is-loading">
	<span class="skeleton-item" style="--components-skeleton-text-width: 20%"></span>
	<span class="skeleton-item pr-u-bodyS" style="--components-skeleton-text-width: 80%"></span>
	<span class="skeleton-item pr-u-bodyXS" style="--components-skeleton-text-width: 40%"></span>
</div>
```
