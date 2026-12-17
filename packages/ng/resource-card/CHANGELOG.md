### 22.2.0

#### Changed

- `headingLevel` is typed as a number from 1 to 6.
- In a `luReorder` list, draggable cards display a `lu-reorder-handle`, which also moves them with the keyboard or a menu.

#### Deprecated

- `lu-resource-card` and `.resourceCard` — use `lu-card` (`.card2`) in a `lu-card-wrapper` (`.card2Wrapper`) instead, and `luCardAction` instead of `luResourceCardAction`.

#### Fixed

- The drag handle renders in apps that don't load the global button CSS.

### 21.3.0

#### Added

- `RESOURCE_CARD_HEADING_LEVEL` and `RESOURCE_CARD_SIZE` constants, together with the `ResourceCardHeadingLevel` and `ResourceCardSize` types, are now publicly exported and used to type the `headingLevel` and `size` inputs.

### 21.1.4

#### Fixed

- Misspelled host attribute of the card.

### 21.1.3

#### Fixed

- Action rendering with the `critical` palette (`mod-critical`).

### 21.0.0

#### Added

- `lu-resource-card` component (`resourceCard`) with the `size`, `headingLevel`, `grid`, `draggable` and `disabled` inputs.
- `lu-resource-card-wrapper` component to lay out a collection of cards, along with the `LU_RESOURCE_CARD_WRAPPER_INSTANCE` injection token.
- `[luResourceCardAction]` directive for `a` and `button` elements, to turn the whole card into an actionable element.
