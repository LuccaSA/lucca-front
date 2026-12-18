### 22.1.3

#### Fixed

- Ordered list numbers no longer disappear in browsers without alternative text support for generated content.

### 22.1.1

#### Added

- `S` value for the `size` input (`.listing.mod-S`) for smaller text, numbers and icons. Nested listings follow the size of their parent.

### 22.0.0

#### Removed

- `grey` and `primary` values of the `palette` input — use `neutral` and `product` instead.

### 21.2.0

#### Added

- `critical` input to render an item with the critical styling.
- `orderedFancy` input, replacing `fancy`, to render an ordered list with fancy numbers.

#### Removed

- `fancy` input — use `orderedFancy` instead.

### 21.0.0

#### Added

- `inline` input to lay out the items on a single line.
- `divider`, `reversed` and `start` inputs.

### 20.1.0

#### Added

- `lu-listing` component (`listing`) and `lu-listing-item`, with the `ordered`, `checklist`, `palette`, `icons` and `defaultIcon` inputs, the item-level `icon` input and the `LU_LISTING_INSTANCE` injection token.

#### Fixed

- Default icon of the items.
