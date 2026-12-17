### 22.2.0

#### Changed

- On devices that can hover, the keyboard shortcuts of the options are revealed on hover and focus.

### 22.1.4

#### Fixed

- `customPositions` are no longer overwritten by the default positions.
- `luDropdownAlignment` can be bound again (still deprecated, use `customPositions` instead): `left` and `top` now apply the alignment they ask for.
- A dialog opened from a dropdown item keeps the focus instead of losing it to the dropdown trigger.

### 22.1.0

#### Added

- Keyboard shortcuts (`.kbdWrapper` / `.kbd`) can be displayed in dropdown actions: they are aligned to the end and animated on hover and focus.

### 22.0.3

#### Fixed

- Clicking a disabled action no longer closes the panel.

### 21.2.0

#### Fixed

- Legacy positions of `luDropdownTrigger` are now recomputed when the popover position changes.

### 21.1.4

#### Fixed

- Disabled `lu-dropdown-action` now carries the `disabled` attribute.

### 21.0.4

#### Changed

- `disabled` now takes priority over `critical` on a dropdown item.

#### Fixed

- Opening position of the dropdown panel when the trigger is close to the viewport edge.

### 21.0.0

#### Deprecated

- `LuDropdownModule` — import the standalone `LuDropdownTriggerDirective`, `LuDropdownPanelComponent` and `LuDropdownItemDirective` instead.

### 20.3.2

#### Added

- `critical` input on the dropdown items, for destructive actions.

#### Fixed

- Color of the critical items.

### 20.3.1

#### Fixed

- The panel closes when an item is clicked.
- SCSS import of the component.
- Close management of the legacy `lu-dropdown`.

### 20.3.0

#### Added

- Reworked dropdown: `[luDropdown]` trigger directive with the `lu-dropdown-menu`, `lu-dropdown-item`, `lu-dropdown-group` and `lu-dropdown-divider` components, plus the `[luDropdownItem]` directive.

### 19.3.0

#### Changed

- Dropdown UI updated.

### 19.2.0

#### Added

- `dropdown` SCSS component, usable without Angular.
