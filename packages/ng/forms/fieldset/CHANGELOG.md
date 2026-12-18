### 22.2.0

#### Added

- `luFieldsetAction` directive to project the action, as an alternative to the `action` input.

### 21.3.0

#### Added

- `hiddenLegend` input to visually hide the fieldset legend while keeping it accessible.

#### Changed

- Default content max inline size is now `50rem` and inherits from the surrounding form (`--components-form-maxWidth`) instead of being fixed at `40rem`, with adjusted icon positioning.

#### Fixed

- Removed a spacing conflict in the fieldset modifiers.

### 21.2.3

#### Fixed

- Expandable header toggle now renders as a ghost button for a consistent UI.

### 21.2.2

#### Fixed

- Corrected the expandable chevron icon positioning.

### 21.1.0

#### Fixed

- Improved accessibility of the header action and its responsive layout.

### 21.0.3

#### Fixed

- Legend is now hidden when the heading is empty.

### 21.0.0

#### Added

- `action` input to display a portal-based action in the fieldset header.

### 20.1.0

#### Added

- `lu-fieldset` component (Angular wrapper) exposing the `heading`, `helper`, `size`, `horizontal` and `expandable` inputs and the `expanded` model.

### 19.1.0

#### Changed

- Updated the icon used by the expandable variant.

### 18.2.4

#### Added

- `mod-S` modifier providing a small-size variant for the fieldset.
