### 22.1.3

#### Fixed

- `mod-invert` loader gets its translucent white back.

### 22.1.0

#### Added

- Default translated label ("Loading…") rendered when no content is projected, visually hidden unless `hiddenLabel` is set to `false`. It can be changed through the new `intl` input or the `LU_LOADING_TRANSLATIONS` token.

### 21.3.0

#### Added

- `LOADING_SIZE` constant and `LoadingSize` type are now publicly exported and used to type the `size` input.

### 21.2.0

#### Added

- `hiddenLabel` input to visually hide the loading label while keeping it available to screen readers (`mod-hiddenLabel`).

### 20.1.1

#### Added

- The spinner color can be overridden through a CSS custom property.

### 20.1.0

#### Added

- `lu-loading` component (`loading`) with the `size`, `block`, `invert` and `template` inputs.

### 18.3.1

#### Fixed

- `mod-page` centering.

### 18.2.3

#### Fixed

- The loader no longer forces a `100%` inline size.
- Outer margins of the loader.

### 18.1.0

#### Changed

- Component reworked: simplified markup and CSS custom properties.
