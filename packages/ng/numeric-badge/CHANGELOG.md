### 22.2.0

#### Changed

- `loading` and `disableTooltip` no longer accept an uncalled signal or `null`, and `maxValue` no longer accepts `null` or `undefined`.

### 22.0.0

#### Removed

- `grey` and `primary` values of the `palette` input — use `neutral` and `product` instead.

### 21.3.0

#### Removed

- `--components-numericBadge-fontSize` and `--components-numericBadge-lineHeight` deprecated CSS custom properties have been removed.

### 20.1.1

#### Fixed

- `loading` state CSS specificity so the spinner is displayed reliably.

### 20.1.0

#### Fixed

- Empty badges no longer expose their placeholder whitespace to screen readers.

### 19.2.0

#### Added

- `maxValue` input to cap the displayed value, rendering `{maxValue}+` and revealing the full value in a tooltip.
- `disableTooltip` input to prevent the full value from being shown in a tooltip.

#### Fixed

- Inherited text color now uses the correct palette shade.

### 19.1.0

#### Added

- `loading` input to display a spinner in place of the value.

### 18.1.4

#### Fixed

- The badge value no longer wraps onto multiple lines.
