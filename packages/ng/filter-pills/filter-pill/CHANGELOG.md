### 22.2.0

#### Added

- A field holding its `defaultValue` (date inputs, simple and multi-selects) keeps the pill neutral and has no clear button.

### 22.1.3

#### Fixed

- Icons, checkmarks and other generated content no longer disappear in browsers without alternative text support for generated content (Safari before 17.4, Firefox before 128).

### 22.1.0

#### Added

- `grouping` input to group the pill with the ones sharing the same value in the optional filters list of the filter bar.
- `iconOnly` input to display the pill as an icon-only button, its label being shown as a tooltip.
- `backdrop` input to catch the click that closes the pill popover instead of letting it through to the page.
- `@lucca-front/ng/filter-pills/core` entrypoint exposing the tokens and directives used by the inputs hosted in a pill (`FILTER_PILL_INPUT_COMPONENT`, `FILTER_PILL_HOST_COMPONENT`, `luFilterPillDisplayer`, `luFilterPillLabel`…), still re-exported by `@lucca-front/ng/filter-pills`.

#### Changed

- `FILTER_PILL_HOST_COMPONENT` token is now typed with the `FilterPillHostComponent` interface instead of `FilterPillComponent`.

### 22.0.6

#### Fixed

- A disabled filter pill no longer shows its clear button.

### 22.0.0

#### Changed

- Pill popover no longer opens with a blocking backdrop: the rest of the page stays interactive while it is open.

### 21.4.1

#### Fixed

- Non-breaking space before the colon is now applied to every French locale (`fr-BE`, `fr-CA`…), not only `fr`.
- Margins of a clearable pill.

### 21.3.0

#### Fixed

- Accessibility of the pill: labelling and keyboard handling of the trigger.

### 21.1.0

#### Added

- `placeholder` input to replace the default placeholder of the pill.

#### Changed

- `intl` input now accepts partial overrides that are merged with the default translations.

### 20.3.0

#### Fixed

- The checkbox layout is no longer applied when the projected select already displays checkboxes.

### 20.1.3

#### Fixed

- Default value handling: `isEmpty` detection and `clearable` behaviour.

### 20.1.1

#### Fixed

- `displayed` model is now kept in sync with the pill value.

### 20.1.0

#### Changed

- Tooltip behaviour and `max-inline-size` of the pill adjusted.

### 19.3.2

#### Fixed

- Handling of nested select inputs inside a pill.

### 19.2.6

#### Fixed

- `clearable` behaviour of the pill.

### 19.2.4

#### Fixed

- API v4 initialization logic no longer triggers useless API calls.

### 19.2.0

#### Added

- `lu-filter-pill` component (`filterPill`) with the required `label` input plus `name`, `icon`, `optional` and `intl`, and the `displayed` model.
- `[luFilterPillLabel]` and `[luFilterPillDisplayer]` directives to customize the label and the displayed value.
