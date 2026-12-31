### 22.2.1

#### Changed

- `heading` is optional: without it, the component renders no description list and exposes no empty title to screen readers.

### 22.1.0

#### Changed

- The `bubble` is now rendered as an inline SVG coloured with CSS variables: its colours follow the `palette` and `theme` inputs, and a single bubble file per number is used for every palette (`highlight-data/bubbles/<n>.svg`).

### 21.4.1

#### Fixed

- Palette of outlined buttons inside the component.

### 21.3.1

#### Added

- `post-it-success` and `post-it-warning` values for the `illustration` input.

### 21.3.0

#### Added

- `HIGHLIGHT_DATA_THEME`, `HIGHLIGHT_DATA_PALETTE`, `HIGHLIGHT_DATA_SIZE`, `HIGHLIGHT_DATA_BUBBLE` and `HIGHLIGHT_DATA_ILLUSTRATION` constants, together with their matching types, are now publicly exported and used to type the component inputs.

### 21.1.3

#### Fixed

- Typos in some `illustration` values.

### 21.0.4

#### Fixed

- Default color of the component.

### 21.0.3

#### Fixed

- `subText` position when no `illustration` is provided.

### 20.3.2

#### Fixed

- Spacing between the actions.

### 20.2.0

#### Added

- `nested` input to display the highlight inside another surface.

### 19.3.3

#### Added

- `heading`, `value` and `subText` inputs now also accept a `PortalContent`.

#### Fixed

- Rendering without `illustration` and with `valueFirst` enabled.

### 19.3.0

#### Added

- `lu-highlight-data` component (`highlightData`) with the `heading`, `value`, `subText`, `illustration`, `bubble`, `palette`, `size`, `theme` and `valueFirst` inputs.
