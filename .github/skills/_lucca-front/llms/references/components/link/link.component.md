# link — Code & Implementation

**Sommaire**

- Angular
  - Navigation interne et externe
  - Testing
  - Angular
  - Inside table
- HTML/CSS
  - Sécurité
  - Basic

📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-actions-link-angular-test--docs)

## Angular

Component selector : `luLink`

### Navigation interne et externe 

On privilégiera l'utilisation du routing Angular pour la navigation **interne** à l'application. Dans ce cas, la route est à passer directement via `luLink`.

Dans le cas d'une navigation **externe** à l'application, l'URL est à renseigner via la propriété `href`.

Dans les deux cas, l'ouverture du lien peut se faire dans la même page ou dans une nouvelle page. Dans le second cas, on utilisera la propriété `external`.

### Testing

```js
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { provideRouter, RouterOutlet, Routes } from '@angular/router';
import { LinkComponent } from '@lucca-front/ng/link';
```

```html
<div>
	<a luLink="/first">Go to /first</a>
	<br />
	<a luLink="/second">Go to /second</a>
	<br />
	<a luLink [href]="url" target="_blank" external>Go to https://example.org</a>
</div>
<router-outlet />
```

### Angular

```js
import { provideRouter } from '@angular/router';
import { LinkComponent, luLinkTranslations } from '@lucca-front/ng/link';
```

```html
Routing :
<a luLink="./#example">Text link</a>
<br />
Routing (nouvelle fenêtre) :
<a luLink="./#example" external>Text link</a>
<br />
Routing (nouvelle fenêtre) uniquement au survol/focus/touch :
<a luLink="./#example" external hiddenIcon>Text link</a>
<br />
<br />
Lien :
<a href="https://www.example.org" luLink>Text link</a>
<br />
Lien (nouvelle fenêtre) :
<a href="https://www.example.org" luLink external>Text link</a>
<br />
Lien (nouvelle fenêtre) uniquement au survol/focus/touch :
<a href="https://www.example.org" luLink external hiddenIcon>Text link</a>
<br />
```

### Inside table

```js
import { AsyncPipe } from '@angular/common';
import { provideRouter, RouterLink } from '@angular/router';
import { DataTableBodyComponent, DataTableWrapperComponent, DataTableDirective, DataTableHeadComponent, DataTableRowCellComponent, DataTableRowCellHeaderComponent, DataTableRowComponent } from '@lucca-front/ng/data-table';
import { IndexTableActionComponent, IndexTableBodyComponent, IndexTableWrapperComponent, IndexTableDirective, IndexTableHeadComponent, IndexTableRowCellComponent, IndexTableRowCellHeaderComponent, IndexTableRowComponent } from '@lucca-front/ng/index-table';
import { LinkComponent } from '@lucca-front/ng/link';
import { timer } from 'rxjs';
```

```html
<lu-data-table-wrapper>
	<table luDataTable>
		<thead luDataTableHead>
			<tr luDataTableRow>
				<th luDataTableCell>header</th>
				<th luDataTableCell>header</th>
				<th luDataTableCell>header</th>
			</tr>
		</thead>
		<tbody luDataTableBody>
			<tr luDataTableRow></tr>
			<tr luDataTableRow>
				<th luDataTableCell>header</th>
				<td luDataTableCell><a luLink href="https://www.example.org" external>External link</a></td>
				<td luDataTableCell>cell</td>
			</tr>
			<tr luDataTableRow>
				<th luDataTableCell>header</th>
				<td luDataTableCell><a luLink href="https://www.example.org" external>External link</a></td>
				<td luDataTableCell>cell</td>
			</tr>
		</tbody>
	</table>
</lu-data-table-wrapper>
<br />
<lu-index-table-wrapper>
	<table luIndexTable>
		<thead luIndexTableHead>
			<tr luIndexTableRow>
				<th luIndexTableCell>header</th>
				<th luIndexTableCell>header</th>
				<th luIndexTableCell>header</th>
			</tr>
		</thead>
		<tbody luIndexTableBody>
			<tr luIndexTableRow>
				<th luIndexTableCell>
					<a luIndexTableAction href="#">action</a>
				</th>
				<td luIndexTableCell><a luLink href="https://www.example.org" external>External link</a></td>
				<td luIndexTableCell>cell</td>
			</tr>
			<tr luIndexTableRow>
				<th luIndexTableCell>
					<a luIndexTableAction href="#">action</a>
				</th>
				<td luIndexTableCell><a luLink href="https://www.example.org" external>External link</a></td>
				<td luIndexTableCell>cell</td>
			</tr>
		</tbody>
	</table>
</lu-index-table-wrapper>
```

## HTML/CSS

Classe CSS : `.link`

### Sécurité

Pour des raisons de sécurité il convient de rajouter à nos liens externes, les attributs `rel="noopener noreferrer"`. Ceci évite au navigateur d'ouvrir la ressource cible en donnant au nouveau contexte de navigation l'accès au document précédent. Pour plus de précisions : [https://developer.mozilla.org/fr/docs/Web/HTML/Attributes/rel/noopener](https://developer.mozilla.org/fr/docs/Web/HTML/Attributes/rel/noopener)

### Basic

```css
@forward '@lucca-front/scss/src/components/link';
```

```html
<a href="#" class="link">Text link</a>
<br />
<br />
<a class="link mod-icon" href="#" target="_blank">
	Text link
	<!-- no text node here -->
	<span aria-hidden="true" class="lucca-icon icon-arrowExternal"></span>
	<span class="pr-u-mask">Open in a new window</span>
</a>
```
