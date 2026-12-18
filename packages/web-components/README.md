# Web components (experimental)

A standalone bundle (`bundle.js` + `bundle.css`) that renders Lucca Front's Angular-only components as custom elements in any HTML page, without Angular. Built for prototyping in Claude Design.

CSS-only components (`.button`, `.tag`…) are not included: use their HTML markup, which is also what ships in production. The ones added or reworked in 22.2 (`lu-box`, `lu-card`, `lu-skeleton-text`…) are, as their markup has several levels.

## Build

```bash
npm run build:web-components   # → dist/web-components/bundle.{js,css}
```

`bundle.css` contains the whole design system CSS (all product palettes) with the icon and text fonts inlined. `bundle.js` embeds the images of the exposed components (flags, file icons, bubble, fancy dialog and ornament illustrations, empty state backgrounds) and serves them in place of the CDN. The bundle needs no network access, and the build downloads these fonts and images from the CDN.

## Usage

```html
<html lang="fr">
  <link rel="stylesheet" href="bundle.css" />

  <lu-form-field label="City" error-inline-message="Choose a city">
    <lu-simple-select id="city" required placeholder="Choose a city"></lu-simple-select>
  </lu-form-field>

  <script src="bundle.js"></script>
  <script>
    city.options = [
      { id: 1, name: 'Paris' },
      { id: 2, name: 'Nantes' },
    ];
    city.value = city.options[0];
    city.addEventListener('valueChange', (event) => console.log(event.detail));
  </script>
</html>
```

- Tag and input names are the Angular ones. String inputs can be attributes, in kebab-case (`placeholder`, `auto-resize`), objects and arrays must be properties (`options`).
- Form components expose `value` and a `valueChange` event, replacing `ngModel`. In a `lu-form-field`, the `required` attribute shows the required mark, and the field turns invalid once touched while empty, unless the page sets `invalid` on the field itself.
- Angular outputs are dispatched as `CustomEvent`s with the same name, once listened with `addEventListener`. As in a template, some components change when an output is listened: `clueChange` makes a select searchable, `deleteFile` shows the delete button of a file entry.
- Elements render once the page is parsed, so properties set by page scripts are there from the first render.
- Nested elements work as in a template (`lu-grid-column` in `lu-grid`, an input in `lu-filter-pill`), and classes set by the page (`pr-u-*`…) are kept.
- Directives and formatters keep their Angular attribute: `luWithMarkdownFormatter` on `lu-rich-text-input`, `luTooltip`, `luDropdown`, `luPopover2` or `luUserPopover` on a native element, `users`, `withSelectAll` or `treeSelect` on a select (see below).
- `<html lang>` sets the locale (translations, date formats).
- `<html data-product>` sets the product range: `pagga`, `poplee`, `coreHR`, `timmi`, `cleemy` or `cc` (the Lucca brand without it). It replaces the product palette (`--palettes-product-*`) and the illustration colors, as the `$product` SCSS setting does at build time. It only works on the root element.
- `window.Prisme` lists the available elements, the bundle `version`, and the `dialog` and `toasts` services. Its `data` stands for the APIs (see [Selects with API data](#selects-with-api-data)): it exists as soon as the bundle script runs, the services once the elements are defined.

## Dialogs and toasts

Write the dialog in a `<template>`, with the same markup as the Angular template, and open it with `luDialogOpen` (the template id) or `Prisme.dialog.open`:

```html
<button class="button" luDialogOpen="delete">Delete</button>

<template id="delete">
  <lu-dialog>
    <lu-dialog-header><h1>Delete the expense?</h1></lu-dialog-header>
    <lu-dialog-content><p>This cannot be undone.</p></lu-dialog-content>
    <lu-dialog-footer>
      <div class="footer-actions">
        <button class="button palette-critical" luDialogClose>Delete</button>
        <button class="button mod-ghost" luDialogDismiss>Cancel</button>
      </div>
    </lu-dialog-footer>
  </lu-dialog>
</template>

<script>
  const ref = Prisme.dialog.open('#delete', { size: 'S' }); // same options as LuDialogService.open: size, mode, alert…
  ref.closed.then((result) => console.log(result)); // undefined when dismissed
  Prisme.toasts.add({ type: 'Success', title: 'Deleted', message: 'The expense was deleted.' });
</script>
```

## Directives

`luTooltip`, `luDropdown`, `luPopover2` and `luUserPopover` apply to the native elements of the page carrying their attribute, as do the components with an attribute selector (`lu-dropdown-action`, `lu-callout-feedback-list`, `lu-callout-feedback-item`, `luVerticalNavigationLink`, `luCardAction`). Their inputs are attributes or properties with the Angular name (`luTooltipPosition="below"`), and their outputs are dispatched as `CustomEvent`s (`luDropdownOnOpen`, `luPopoverOpened`…). Changing an attribute updates the input. On a `lu-*` element, put the directive on an element inside: only the select directives apply to a `lu-*` element (see [Selects with API data](#selects-with-api-data)).

Where Angular expects an `<ng-template>` (`[luDropdown]`, `[luPopover2]`), give the id of a `<template>` of the page, with the same markup:

```html
<button type="button" class="button" luTooltip="More actions" luDropdown="actions">Actions</button>

<template id="actions">
  <lu-dropdown-menu>
    <lu-dropdown-item><button type="button" lu-dropdown-action>Edit</button></lu-dropdown-item>
    <lu-dropdown-divider></lu-dropdown-divider>
    <lu-dropdown-item><button type="button" lu-dropdown-action critical>Delete</button></lu-dropdown-item>
  </lu-dropdown-menu>
</template>
```

## User popover

Prototypes have no API: the card shows the data of the user given to the trigger, as a property or as JSON in the attribute.

```html
<span class="link" tabindex="0" luUserPopover id="marie">Marie Durand</span>
<script>
  marie.luUserPopover = { id: 1, firstName: 'Marie', lastName: 'Durand', jobTitle: 'HR manager', userDepartment: { id: 3, name: 'HR' } };
</script>
```

## Cards, boxes and favorites

```html
<lu-card-wrapper grid heading-level="2">
  <lu-card bubble-icon="heart">
    <a luCardAction href="/leaves">Leaves</a>
    Balance and requests
  </lu-card>
  <lu-card><button type="button" luCardAction>Expenses</button></lu-card>
</lu-card-wrapper>

<lu-box theme="fancyLight" heading="Payslips" subheading="Available every month" bubble="2" illustration="mail">…</lu-box>
<lu-box-disclosure heading="Details" metadata="3 items" id="details">…</lu-box-disclosure>
<lu-favorite id="favorite"></lu-favorite>
<script>
  details.addEventListener('openChange', (event) => console.log(event.detail));
  favorite.addEventListener('favoriteChange', (event) => console.log(event.detail));
</script>
```

The headings are strings. Custom content before the title goes in an element with `cardHeaderStartSlot` or `boxHeaderStartSlot`, and a button under the cards takes `cardWrapperAction`. Cards are placed in the list when the wrapper is added: to change them later, replace the wrapper. Give several `metadata` as an array, in a property.

## Tabs and sortable list

`lu-segmented-control-tabs` and `lu-sortable-list` find their panels and items with a content query, which does not see page elements: they render the `lu-segmented-control-tabs-panel` and `lu-sortable-list-item` elements of the page in their own template, with the inputs as kebab-case attributes. These are read once, when the element is added: the page can append panels or items later, not change them.

```html
<lu-segmented-control-tabs aria-label="Views" active="requests" id="tabs">
  <lu-segmented-control-tabs-panel value="overview" label="Overview" icon="dashboard">…</lu-segmented-control-tabs-panel>
  <lu-segmented-control-tabs-panel value="requests" label="Requests" numeric-badge="3">…</lu-segmented-control-tabs-panel>
  <lu-segmented-control-tabs-panel value="history">
    <span luSegmentedControlTabsPanelLabel>History <strong>2026</strong></span>
    …
  </lu-segmented-control-tabs-panel>
</lu-segmented-control-tabs>

<lu-sortable-list id="steps">
  <lu-sortable-list-item label="Draft" helper-message="Written by the employee" drag></lu-sortable-list-item>
  <lu-sortable-list-item label="Approval" drag unclearable></lu-sortable-list-item>
</lu-sortable-list>
<script>
  tabs.addEventListener('activeChange', (event) => console.log(event.detail));
  // The list applies the move or the removal itself, then tells the page
  steps.addEventListener('luReorder', ({ detail }) => console.log(detail.item, detail.previousIndex, detail.index));
  steps.addEventListener('delete', ({ detail }) => console.log(detail.item, detail.index));
</script>
```

Items with `drag` are moved with the pointer, or with their handle menu and keyboard shortcuts (Alt + arrows), as with `luReorder` in Angular.

## Tables

The HTML parser drops table rows written outside a `<table>`, and `lu-data-table` and `lu-index-table` find their rows and cells with content queries: the page writes a `<table>` in the element, which renders it with the table components. The inputs of the sections, rows and cells are kebab-case attributes on the `thead`, `tbody`, `tfoot`, `tr`, `th` and `td`; their other attributes (`id`, `class`, `colspan`, `aria-*`…) and their content are kept. The table is read once: to change it, the page appends a new `<table>` to the element, which replaces it.

```html
<lu-data-table selectable sticky-cols-start="1" id="employees">
  <table aria-label="Employees">
    <thead sticky>
      <tr selected-label="Select all">
        <th sort="ascending">Name</th>
        <th align="end">Amount</th>
      </tr>
    </thead>
    <tbody>
      <tr selected-label="Select Jean Martin" id="jean" selected>
        <td>Jean Martin</td>
        <td>120 €</td>
      </tr>
    </tbody>
    <tbody group-button-alt="Show Sales" expanded>
      <!-- Group heading: a `group` attribute, or a template -->
      <template><strong>Sales</strong></template>
      <tr selected-label="Select Léa Moreau" id="lea">
        …
      </tr>
    </tbody>
  </table>
  <lu-pagination dataTablePagination from="1" to="20" items-count="27" is-first-page></lu-pagination>
</lu-data-table>
<script>
  // The rendered rows and cells, with the attributes of the page ones
  employees.addEventListener('selectionChange', ({ detail }) => console.log(detail.map((row) => row.id)));
  employees.addEventListener('sortChange', ({ detail }) => console.log(detail.column, detail.sort));
  employees.addEventListener('expandedChange', ({ detail }) => console.log(detail.body, detail.expanded));
</script>
```

The header checkbox checks or unchecks every enabled row, and shows a mixed state when only some are checked: in Angular, the application does this. Sorting a column puts the other sorted columns back to `none`; the page reorders the rows. In `lu-index-table`, a link or a button with `luIndexTableAction` in a cell covers its row, and the pagination takes `indexTablePagination`.

## Selects with API data

Prototypes have no API: the users, departments, establishments, and legal entities and establishments selects, and `lu-impersonation`, are served `Prisme.data`, set by the page after loading the bundle (or as `window.Prisme = { data }` before). The current ids are read once, by the first select needing them; the lists on each request. A `department` tells homonym users apart.

```html
<script src="bundle.js"></script>
<script>
  Prisme.data = {
    currentUserId: 1,
    users: [
      { id: 1, firstName: 'Marie', lastName: 'Durand' },
      { id: 2, firstName: 'Jean', lastName: 'Martin', department: { name: 'Finance' } },
      { id: 3, firstName: 'Jean', lastName: 'Martin', department: { name: 'Sales' } },
    ],
    currentDepartmentId: 11,
    departments: [
      {
        id: 1,
        name: 'Direction',
        children: [
          { id: 11, name: 'Finance' },
          { id: 12, name: 'HR' },
        ],
      },
    ],
    currentEstablishmentId: 2,
    establishments: [
      { id: 1, name: 'Paris', legalUnit: { id: 1, name: 'Lucca SAS' } },
      { id: 2, name: 'Genève', legalUnit: { id: 2, name: 'Lucca Suisse' } },
    ],
  };
</script>

<lu-simple-select users></lu-simple-select>
<lu-multi-select departments displayMyDepartmentOption></lu-multi-select>
<lu-simple-select establishments displayMyEstablishmentOption></lu-simple-select>
<lu-multi-select legalEntitiesEstablishments max-values-shown="20" id="scope"></lu-multi-select>
<lu-multi-select treeSelect collapsable id="categories"></lu-multi-select>
<lu-impersonation></lu-impersonation>
<script>
  categories.options = [
    { id: 1, name: 'Fruits' },
    { id: 2, name: 'Apple', parentId: 1 },
  ];
  // The parent of an item, null for a root
  categories.treeSelect = (item, items) => items.find(({ id }) => id === item.parentId) ?? null;

  // Not an array: the legal entities and the establishments are apart, with string ids
  scope.value = {
    legalEntities: [{ id: '2', legalName: 'Lucca Suisse' }],
    establishments: [{ id: '1', name: 'Paris', legalEntity: { id: '1' } }],
  };
  scope.addEventListener('valueChange', (event) => console.log(event.detail.legalEntities, event.detail.establishments));
</script>
```

`legalEntitiesEstablishments`, on `lu-multi-select` only, lists the legal units of `Prisme.data.establishments` as legal entities, with their establishments folded under them.

`withSelectAll`, on `lu-multi-select` only, adds "Select all" at the top of the panel, in a field as in a filter pill. It needs the number of options: `users`, `departments` and `establishments` give it, options set by the page need `totalCount`. Without it, the select has no "Select all" and a warning in the console.

```html
<lu-multi-select withSelectAll totalCount="3" id="fruits"></lu-multi-select>
<lu-multi-select users withSelectAll id="team"></lu-multi-select>
<script>
  fruits.options = [
    { id: 1, name: 'Apple' },
    { id: 2, name: 'Pear' },
    { id: 3, name: 'Plum' },
  ];
  // The text of the field, from the number of options selected: without it, the field reads "2 undefined"
  for (const select of [fruits, team]) {
    select.withSelectAllDisplayerLabelFn = (count) => ({ one: `${count} selected`, other: `${count} selected` });
  }
  // Not an array: { mode: 'all' } or { mode: 'none' }, else the options checked ('include') or unchecked ('exclude')
  fruits.value = { mode: 'exclude', values: [{ id: 2, name: 'Pear' }] };
  fruits.addEventListener('valueChange', (event) => console.log(event.detail.mode, event.detail.values));
</script>
```

`users`, `departments`, `establishments` and `treeSelect` are the Angular directives, created next to the select's component: their inputs are attributes or properties with the Angular name (`displayMeOption="false"`, `enableFormerEmployees`, `filters`…). Their URLs are fixed, as `Prisme.data` only answers the default ones.

## Filter bar and fields

`lu-filter-bar` takes the `<template>` elements of the page marked `luFilterPillAddonBefore` or `luFilterPillAddonAfter` as addons, and lists its `optional` pills in its menu of additional filters. `lu-checkbox-input` makes a checkable pill, as in Angular.

```html
<lu-filter-bar>
  <template luFilterPillAddonBefore><button type="button" class="button mod-outlined">Reset</button></template>
  <lu-filter-pill label="Archived"><lu-checkbox-input></lu-checkbox-input></lu-filter-pill>
  <lu-filter-pill label="Status" optional><lu-simple-select id="status"></lu-simple-select></lu-filter-pill>
</lu-filter-bar>

<lu-form-field label="Comment" counter="200">
  <lu-textarea-input auto-resize></lu-textarea-input>
</lu-form-field>

<lu-rich-text-input luWithMarkdownTagsFormatter>
  <lu-rich-text-input-toolbar></lu-rich-text-input-toolbar>
  <lu-rich-text-plugin-tag id="tags"></lu-rich-text-plugin-tag>
</lu-rich-text-input>
<script>
  tags.tags = [{ key: 'firstName', description: 'First name' }];
</script>
```

The `counter` of a `lu-form-field` follows the value of its `lu-text-input` or `lu-textarea-input`. The tags of `lu-rich-text-plugin-tag` are a property, or a JSON `tags` attribute: the tags formatters always render the plugin, which they need. `lu-file-dropzone` covers the viewport, as in Angular: render it while a file is dragged over the page.

## Impersonation

`lu-impersonation` searches `Prisme.data.users`, and shows first the one whose id is `Prisme.data.currentUserId`. Its own `users` and `currentUserId` properties still take precedence, and fill `Prisme.data.users`. `selectedUser` defaults to the current user, and changes are dispatched as `selectedUserChange`.

```html
<lu-impersonation id="impersonation"></lu-impersonation>
<script>
  impersonation.addEventListener('selectedUserChange', (event) => console.log(event.detail));
</script>
```

## Available elements

Forms: `lu-checkbox-input`, `lu-color-input`, `lu-date-input`, `lu-date-range-input`, `lu-duration-picker`, `lu-filter-bar`, `lu-filter-pill`, `lu-form-field`, `lu-listbox`, `lu-listbox-option`, `lu-multi-select`, `lu-multilanguage-input`, `lu-phone-number-input`, `lu-rich-text-input` (and its `lu-rich-text-input-toolbar` and `lu-rich-text-plugin-tag` children), `lu-simple-select`, `lu-text-input`, `lu-textarea-input`, `lu-time-picker`, `lu-time-range-picker`.

Files: `lu-file-dropzone`, `lu-file-entry`, `lu-multi-file-upload`, `lu-single-file-upload`.

Structure and content: `lu-box`, `lu-box-disclosure`, `lu-card`, `lu-card-wrapper` (see [Cards, boxes and favorites](#cards-boxes-and-favorites)), `lu-empty-state-page`, `lu-empty-state-section`, `lu-favorite`, `lu-grid`, `lu-grid-column`, `lu-no-value`, `lu-ornament`, `lu-read-more`, `lu-scroll-box`, `lu-skeleton-shape`, `lu-skeleton-text`, `lu-skip-links`.

Navigation: `lu-impersonation`, `lu-segmented-control-tabs` (see [Tabs and sortable list](#tabs-and-sortable-list)), `lu-vertical-navigation`, `lu-vertical-navigation-group`, `lu-vertical-navigation-item` (with `luVerticalNavigationLink` links). The table of content has no behavior: use its HTML markup (`nav.tableOfContent`).

Listings: `lu-data-table`, `lu-index-table` (see [Tables](#tables)), `lu-pagination`, `lu-sortable-list` (see [Tabs and sortable list](#tabs-and-sortable-list)).

Overlays: `lu-callout-popover`, `lu-dialog`, `lu-dialog-header`, `lu-dialog-content`, `lu-dialog-footer` (in a dialog template), `lu-dropdown-menu`, `lu-dropdown-item`, `lu-dropdown-group`, `lu-dropdown-divider` (in a dropdown template), `lu-toasts` (added by `Prisme.toasts` if missing).

Directives and attribute components: see [Directives](#directives). To add one, register it in `ATTRIBUTE_HOSTS` in [src/main.ts](src/main.ts).

To add one, register it in `ELEMENTS` in [src/main.ts](src/main.ts).

## Release

On every stable tag (`vX.Y.Z`), [deploy.yml](../../.github/workflows/deploy.yml) builds the bundle and uploads it to R2 under `web-components/`, replacing the previous one. Only the latest version is kept: prereleases, `master` and backports (a tag lower than the published `version.txt`) never replace it.

## Limitations

- Relies on Angular internals (`injector`, `ngElementStrategy`, `ngElementEventsSubscription`, `__ngContext__`, see [src/define-element.ts](src/define-element.ts)): check them on each Angular major.
- No `disabled` state on form components yet, and `required` is the only validation.
- Directive inputs are read when the element is activated: adding or removing an attribute later recreates the directives, while a property set later only updates an input given at activation.
- A directive with a required input (`treeSelect`, `luUserPopover`) is only created once it has a value when its element renders, or when its attribute changes: set its property in a page script.
- `lu-*` elements are not void: write `<lu-dropdown-divider></lu-dropdown-divider>`, as `<lu-dropdown-divider />` would contain the elements after it.
- `headingHiddenIfSingleItem` on `lu-callout-popover` counts its items with a content query, which does not see the page items.
- Not exposed: the deprecated modal, `lu-select` and the selects built on it (`lu-api-select`, `lu-date-select`), `lu-option-picker`, `luPopover` (use `luPopover2`), the `lu-dropdown` panel (use `lu-dropdown-menu`), `luReorder` and `lu-reorder-handle` (use `lu-sortable-list`), the legal entities and establishments select, and the drag and drop of `lu-data-table` rows and cards.
