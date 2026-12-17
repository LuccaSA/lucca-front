### 22.2.0

#### Added

- `luSegmentedControlFilterLabel` directive to project the label of `lu-segmented-control-filter`, and `numericBadge` input for a counter.

#### Removed

- `.viewTabs`, `.viewTabs-item`, `.viewTabs-item-tab` and `.viewTabs_panel` classes, deprecated since 18.2.1 — use `.segmentedControl` instead.

### 22.1.4

#### Fixed

- A trailing disclosure button no longer touches the edge of its tab.

### 22.1.1

#### Changed

- Item padding is now `8px 12px` by default and `6px 8px` in size `S`.

### 22.1.0

#### Changed

- Icons are displayed in small size in a `small` segmented control.

### 22.0.5

#### Added

- `ariaLabel` input to give the group of options an accessible name.

#### Changed

- `lu-segmented-control` now has the `radiogroup` role, and `lu-segmented-control-filter` no longer has the `listitem` role.

### 22.0.6

#### Fixed

- Form fields bound with `[formField]` (signal forms) are now marked dirty when the user changes the value.

### 22.0.0

#### Changed

- A segmented control nested in a `lu-filter-bar` now adapts its style to the filter bar.

### 21.3.0

#### Added

- `lu-segmented-control-tabs` now supports `Home` and `End` keys to move focus and selection to the first and last tab.

### 21.2.2

#### Added

- `palette` support: selected, hover and active states now read `--palettes-*` CSS variables (falling back to the product palette) so the component can inherit a surrounding palette.

### 20.3.0

#### Added

- `lu-segmented-control` Angular wrapper (`SegmentedControlComponent`), a `ControlValueAccessor` with `small` and `vertical` boolean inputs.
- `lu-segmented-control-filter` (`SegmentedControlFilterComponent`) with `value` (required), `label` and `disabled` inputs.
- `lu-segmented-control-tabs` (`SegmentedControlTabsComponent`) with `small` and `vertical` inputs, an `active` two-way model, and arrow-key navigation.
- `lu-segmented-control-tabs-panel` (`SegmentedControlTabsPanelComponent`) with `value` (required) and `label` inputs.

### 20.1.2

#### Added

- `disabled` visual state for segmented control items.

#### Fixed

- Selected item `numericBadge` value no longer disappears when the item is not loading (loading styles now only apply to `is-loading` items).

### 20.1.1

#### Fixed

- `numericBadge` loading state color specificity inside selected items.

### 19.2.0

#### Changed

- Hover and active states restyled to use a raised shadow instead of a background pseudo-element; added `wrap` and `whiteSpace` CSS variables.

### 18.2.3

#### Fixed

- Hover and focus background rendering of segmented control items.

### 18.2.1

#### Added

- `segmentedControl` HTML/CSS component (`.segmentedControl`), with semantic and vertical variants.
