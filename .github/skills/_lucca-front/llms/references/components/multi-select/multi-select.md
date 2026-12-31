# multi-select

**Sommaire**

- Import
- API Reference
  - LuMultiSelectContentDisplayerComponent (component)
  - LuMultiSelectCounterDisplayerComponent (component)
  - LuMultiSelectDefaultDisplayerComponent (component)
  - LuMultiSelectDisplayerInputDirective (directive)
  - LuMultiDisplayerDirective (directive)
  - LuMultiSelectWithSelectAllDirective (directive)
  - LuMultiSelectInputComponent (component)
  - Injection tokens
- Related files
- Changelog
  - 22.2.0
  - 22.0.0
  - Notes de release (ZeroHeight)

> Select with several values, searchable and paged, fed by options or an API directive.

## Import

```typescript
import { LuMultiSelectContentDisplayerComponent, LuMultiSelectCounterDisplayerComponent, LuMultiSelectDefaultDisplayerComponent, LuMultiSelectDisplayerInputDirective, LuMultiDisplayerDirective, LuMultiSelectWithSelectAllDirective, LuMultiSelectInputComponent } from '@lucca-front/ng/multi-select';
```

## API Reference

### LuMultiSelectContentDisplayerComponent (component)

**Selector:** `lu-multi-select-content-displayer`

### LuMultiSelectCounterDisplayerComponent (component)

**Selector:** `lu-multi-select-counter-displayer`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `selected` | `selected` | `T[]` | `[]` | — | — | — |
| `label` | `label` | `string` | — | — | — | ⚠️ **Déprécié** : use labelFn  |
| `labelFn` | `labelFn` | `(count: number) => string \| LuPluralForms` | — | — | — | — |

### LuMultiSelectDefaultDisplayerComponent (component)

**Selector:** `lu-multi-select-default-displayer`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `intl` | `intl` | `unknown` | — | — | — | — |

### LuMultiSelectDisplayerInputDirective (directive)

**Selector:** `[luMultiSelectDisplayerInput]`

**exportAs:** `luMultiSelectDisplayerInput`

### LuMultiDisplayerDirective (directive)

**Selector:** `[luMultiDisplayer]`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `select` | `luMultiDisplayerSelect` | `LuMultiSelectInputComponent<T>` | `undefined` | — | — | — |

### LuMultiSelectWithSelectAllDirective (directive)

**Selector:** `lu-multi-select[withSelectAll]`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `displayerLabel` | `withSelectAllDisplayerLabel` | `string` | `undefined` | — | — | ⚠️ **Déprécié** : use withSelectAllDisplayerLabelFn  |
| `displayerLabelFn` | `withSelectAllDisplayerLabelFn` | `(count: number) => string \| LuPluralForms` | `undefined` | — | — | — |

### LuMultiSelectInputComponent (component)

**Selector:** `lu-multi-select`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `intl` | `intl` | `unknown` | — | — | — | — |
| `maxValuesShown` | `maxValuesShown` | `number` | `50` | — | `luNumberAttribute` | — |
| `keepSearchAfterSelection` | `keepSearchAfterSelection` | `boolean \| null, boolean \| `${boolean}` \| '' \| null \| undefined` | `null` | — | — | — |
| `filterPillLabelPlural` | `filterPillLabelPlural` | `string` | — | — | — | ⚠️ **Déprécié** : use filterPillLabelPluralFn  |
| `filterPillLabelPluralFn` | `filterPillLabelPluralFn` | `(count: number) => string \| LuPluralForms` | — | — | — | — |

#### Models (two-way binding)

| Property | Type | Required | Notes |
|----------|------|----------|-------|
| `valuesTpl` | `TemplateRef<LuOptionContext<T[]>> \| Type<unknown>` | — | — |

### Injection tokens

| Token | Type | Description |
|-------|------|-------------|
| `LU_MULTI_SELECT_DISPLAYER_TRANSLATIONS` | `unknown` | — |
| `LU_MULTI_SELECT_TRANSLATIONS` | `unknown` | — |
| `MULTI_SELECT_INPUT` | `LuMultiSelectInputComponent<unknown>` | — |

## Related files

- 📝 [Code & implementation](./multi-select.component.md)
- 🎨 [Design guidelines](./multi-select.design.md)
- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-forms-fields-multi-select-angular--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.2.0`. Les versions sans changement d'API sont omises.

### 22.2.0

`LuMultiSelectCounterDisplayerComponent` :
  + `labelFn` : (count: number) => string | LuPluralForms
  ~ `label` : devient optionnel, devient déprécié (use labelFn)
`LuMultiSelectInputComponent` :
  ~ `maxValuesShown` : défaut 500 → 50

### 22.0.0

`LuMultiSelectCounterDisplayerComponent` :
  ~ `selected` : défaut ∅ → []
`LuMultiDisplayerDirective` :
  ~ `luMultiDisplayerSelect` : défaut ∅ → undefined
`LuMultiSelectWithSelectAllDirective` :
  ~ `withSelectAllDisplayerLabelFn` : (count: number) => string → (count: number) => string | LuPluralForms
`LuMultiSelectInputComponent` :
  ~ `maxValuesShown` : transform numberAttribute → luNumberAttribute
  ~ `keepSearchAfterSelection` : transform booleanAttribute → luBooleanAttribute
  ~ `filterPillLabelPlural` : défaut undefined → ∅
  ~ `filterPillLabelPluralFn` : (count: number) => string → (count: number) => string | LuPluralForms, défaut undefined → ∅

### Notes de release (ZeroHeight)

#### 22.2.0

##### Added

- `multiSelectionRequired`: new signal forms validator, the counterpart of `LuMultiSelectionValidators.required`. It reports a `required` error when the multi-selection is empty, and marks the field as required.
- `defaultValue` input: in a filter pill, the select keeps a neutral look and has no clear button while it holds this value, and clearing it restores this value.
- `labelFn` input on `lu-multi-select-counter-displayer`, so the counter label follows the plural rules of any locale. It takes `(count: number) => string | LuPluralForms`.

##### Changed

- Below the XS breakpoint, the bottom sheet slides in like a dialog, and joins the stack when it opens over a `stacked` dialog.
- A panel rendering a tree (departments) is announced as a `tree`, with `aria-level`, `aria-posinset`, `aria-setsize` and the tree keyboard pattern.
- `mod-multiple` is removed from the panel, and its `withAddOption` class becomes `mod-withAddOption`.

##### Deprecated

- `label` input of `lu-multi-select-counter-displayer`, no longer required — use `labelFn` instead.
- `lu-option-picker-panel` class on the panel — use `.selectPanel` instead.

##### Fixed

- An open panel no longer crashes when `null` is written into the select, for instance by `FormControl.reset()`.

#### 22.1.3

##### Fixed

- Option groups are named after their title again, instead of their whole content.
- The "select all" group action is left out of the group label and announced as an option of its own.
- Screen readers announce the "select all" header when it is the active option.
- The value id no longer shares its prefix with `lu-simple-select`.

#### 22.1.2

##### Fixed

- Bottom sheet without search no longer shows an empty space above the options.

#### 22.1.0

##### Added

- Opt-in bottom sheet below the `S` breakpoint (800px), enabled with `{ provide: SELECT_RESPONSIVE_DIALOG, useValue: true }` (`@lucca-front/ng/core-select`): the trigger becomes a button and the panel opens as a dialog titled with the field label, with its own search input. In the bottom sheet, the "select all" link of groups and the tree parent/children buttons are always visible. Selects inside a filter pill keep their behavior.
- `width` input to size the select itself, using the form field width scale, including the new `10` value.

##### Fixed

- Border of an invalid select keeps its critical color on hover.

#### 22.0.6

##### Fixed

- No more error on `keydown` events without `key`, as fired by browser autofill.

#### 22.0.4

##### Fixed

- Counter of the selected options no longer wraps onto a new line.
- Icon position when the select is displayed in a filter pill.

#### 22.0.1

##### Fixed

- Selecting a group through "select all" now selects every option of that group.
- Selects stay non-searchable when no `clueChange` binding is provided.

#### 22.0.0

##### Added

- `dataSource` input accepting a `SelectDataSource` (`getOptions`, `getTotalCount`, `getGroupOptions`, `reset`, `paramsChange`, `clueDebounceMs`) to feed the options, next to the existing `options` input.

##### Changed

- Panel is now built on the `listbox` component and its shared panel layout.

##### Removed

- `previousPage` output — pagination is now driven by the data source.

##### Fixed

- Clear button is now displayed in filter pill mode.
- A failing "me" lookup no longer keeps a user select loading forever.
- Loader is no longer started again when a filter pill is reopened.

#### 21.4.1

##### Added

- Presentation mode now formats the selected options with `Intl.ListFormat`.

##### Fixed

- Extra spacing when the select is displayed in a filter pill.

#### 21.3.1

##### Added

- `departments`: use a dedicated API call to fetch the total count of departments.

##### Fixed

- `panel overlay`: keep connected overlays out of the push-panel zone so the panel is positioned correctly.
- `search`: allow `Ctrl`/`Cmd` + `V` paste in the search field.

#### 21.3.0

##### Fixed

- `displayer`: fix the value displayer rendering.
- `option highlight`: keep the highlighted option consistent when navigating with both mouse and keyboard.
- `select-all header`: do not display the select-all header when there are no values.
- `assistive technologies`: fix the value announced to assistive technologies.

#### 21.2.4

##### Fixed

- `users`: fix the response type used to read the total count of the users directive.

#### 21.2.3

##### Fixed

- `departments`: no longer load infinitely when the API returns a multiple of `pageSize` items.

#### 21.2.2

##### Fixed

- `panel`: fix the loading state of the panel.

#### 21.2.1

##### Removed

- `former employees`: remove the `panelHeader` setting used to display the former employees clue.

#### 21.1.3

##### Fixed

- `displayer`: fix ellipsis on the multi-value displayer.
- `empty value`: display the empty value the same way as other inputs.
- `optionComparer`: do not compare options when the value is nil.

#### 21.1.1

##### Fixed

- `intl`: the `intl` inputs are now public.

#### 21.1.0

##### Added

- `intl`: allow overriding translations per instance through the `intl` input.
- `presentation`: support the presentation display mode when used inside a form field.

##### Fixed

- `presentation`: fix typo and tooltip in presentation mode.

#### 21.0.4

##### Fixed

- `option highlight`: take panel elements into account when computing the highlighted option.

#### 21.0.3

##### Changed

- `panel`: constrain the panel to a max width aligned with the input.

##### Fixed

- `placeholder`: keep the input focused and hide the placeholder when all options are selected.

#### 21.0.2

##### Changed

- `api directives`: select directives are consolidated around a common implementation.

##### Fixed

- `select-all`: do not open the panel when `withSelectAll` is set on init.

#### 21.0.0

##### Added

- `lu-multi-select-content-displayer`: new displayer component that projects arbitrary content for the selected values.
- `placeholder`: add a default placeholder for the multi-select.
- `occupation-category`: new select directive, with its mock data.

##### Changed

- `select-all displayer`: render selected values with `lu-chip`.
- `no result`: show a more specific message when a search returns no result.

#### 20.3.3

##### Fixed

- `select-all displayer`: fix the numeric badge not showing when the displayer uses text.

#### 20.3.2

##### Fixed

- `grouping`: wait for establishment grouping calls before fetching options.
- `grouping`: fix a change detection issue on the grouping property.

#### 20.3.1

##### Fixed

- `select-all displayer`: fix the wrong total count shown in the displayer.
- `filter pill`: fix the filter pill displayer when using select-all.
- `panel`: improve panel placement update logic.

#### 20.2.2

##### Fixed

- `select-all`: properly handle toggling options of disabled groups.
- `panel header`: `luSelectPanelHeader` now works with `lu-multi-select`.
- `departments`: fix the total count in tree mode.

#### 20.2.1

##### Fixed

- `users`: add the missing `uniqueOperationIds` for the `me` lookup.

#### 20.2.0

##### Added

- `tree mode`: display options as a tree, with `Ctrl+Enter` to select the parent only and `Shift+Enter` to select children only.

##### Fixed

- `a11y`: accessibility audit fixes.

#### 20.1.2

##### Fixed

- `homonyms`: additional data was missing when searching.

#### 20.1.1

##### Fixed

- `filter pill`: make the displayed value match the selected value.

#### 20.1.0

##### Added

- `panel header / footer`: support custom panel headers and footers, with accessibility for the select-all control.

##### Changed

- `autocomplete`: turn browser autocomplete off by default on the search field.

#### 19.3.4

##### Added

- `optionComparer`: can be overridden for the API v4 directives.

#### 19.3.0

##### Added

- `users`: support a custom user option template.

#### 19.2.6

##### Fixed

- `grouping`: fix the group template not being displayed when a clue was used.
- `filter pill`: make the filter pill clearable.

#### 19.2.4

##### Fixed

- `api v4`: improve the initialization logic to prevent useless API calls.
- `grouping`: fix the option id when grouping.

#### 19.2.2

##### Fixed

- `displayer`: fix ellipsis on the displayer.

#### 19.2.1

##### Changed

- `inputs`: accept readonly arrays.

#### 19.2.0

##### Added

- `filter pill mode`: integrate with filter pills, including a `filterPillLabelPlural` input for the pill label.
- `noClue`: new directive to disable the API v3/v4 search.

##### Changed

- `search icon`: display a search icon when the component is searchable.
- `select-all displayer`: option to disable the numeric badge tooltip.

##### Fixed

- `placeholder`: remove the placeholder when the search input is not used.

#### 19.1.6

##### Fixed

- `select-all`: fix wrong selection/unselection when manually selecting or unselecting all options.

#### 19.1.5

##### Added

- `api directives`: new `uniqueOperationIds` input on the establishments and users directives.

#### 19.1.4

##### Fixed

- `numeric badge`: fix the multi-establishment numeric badge in size S.
- `users`: fix the wrong API used for the users count, and stop overriding `panelHeaderTpl`.

#### 19.1.0

##### Added

- `LuMultiSelectionValidators`: new `required` validator for the multi-selection control.

#### 18.3.3

##### Changed

- `overlay`: the select no longer overrides the overlay container.

##### Fixed

- `panel`: fix the searchable state when using `luOptionGroup`.

#### 18.3.2

##### Added

- `keepSearchAfterSelection`: new input to keep the search clue after a value is selected instead of clearing it.

##### Fixed

- `select-all`: emit mode `none` when selecting all then unselecting each option.
- `displayer`: fix error display and ARIA attributes on the displayer.

#### 18.3.1

##### Fixed

- `initial value`: take initial values into account.
- `select-all`: multiple select-all fixes.

#### 18.3.0

##### Added

- `withSelectAll`: new `lu-multi-select[withSelectAll]` directive (`LuMultiSelectWithSelectAllDirective`) enabling a select-all mode, with the `lu-multi-select-all-displayer` and `lu-multi-select-all-header` components.
- `users`: support `enableFormerEmployees` on the users select directive.

#### 18.2.3

##### Fixed

- `ui`: multi-select UI fixes.

#### 18.1.2

##### Fixed

- `option highlight`: fix the no-highlighted-option issue.
- `option highlight`: fix the highlighted item not updating after a clue change.

#### 18.1.0

##### Added

- `lu-multi-select-counter-displayer`: new displayer component showing a counter of selected values.

##### Fixed

- `chip`: fix the "+N" chip in size S.
