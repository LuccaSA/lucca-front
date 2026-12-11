### 22.2.0

#### Added

- `collapsable` input on `lu-listbox` and `lu-listbox-option`, with an `expanded` model and a decorative chevron on the option.
- `checkbox` input on `lu-listbox-option` to show its checkbox outside a multiple listbox.

### 22.1.3

#### Fixed

- A group with the same `groupId` and `elementId` no longer names itself after its whole content.
- The group action is left out of the group label.

### 22.1.2

#### Changed

- Tree options are indented by 12px per depth level instead of 8px.

### 22.1.0

#### Added

- The loading skeleton width is drawn from the `LU_RANDOM` injection token (`@lucca-front/ng/core`).

### 22.0.0

#### Fixed

- Indentation of tree options beyond level 2.

### 21.3.0

#### Added

- `LISTBOX_STATE` constant and `ListboxState` type are now publicly exported and used to type the `state` input.

### 20.3.3

#### Fixed

- Host `role` of the listbox and its options.

### 20.2.0

#### Added

- `lu-listbox` component with the `multiple`, `tree`, `state` (`loading`, `empty`) and `statusMsg` inputs, plus the `LISTBOX_INSTANCE` injection token.
- `lu-listbox-option` component with the `checked`, `mixed`, `disabled`, `hovered`, `group`, `add`, `select` and `selectAll` inputs, plus the `OPTION_INSTANCE` injection token.
