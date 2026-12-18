### 22.1.3

#### Fixed

- The state icon no longer disappears in browsers without alternative text support for generated content.

### 19.3.0

#### Added

- `withTooltip` input to truncate the label and display it in a tooltip when it overflows.

### 18.2.4

#### Fixed

- `lu-inline-message`: properly render `PortalContent` labels (template or component) by importing the required `PortalDirective`.

### 18.2.0

#### Changed

- `label`: now accepts a `PortalContent` (template or component) instead of only a plain string, allowing rich content.

### 18.1.4

#### Fixed

- `lu-inline-message`: no longer apply `mod-undefined` / `is-undefined` CSS classes when `size` or `state` are not set.
