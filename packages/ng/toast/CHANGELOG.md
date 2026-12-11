### 22.2.0

#### Removed

- `--components-toasts-background` and `--components-toasts-padding` CSS variables, deprecated since 18.1.0 and no longer read.

#### Fixed

- The close button renders in apps that don't load the global button CSS.

### 21.3.1

#### Added

- Polish translations.

### 21.3.0

#### Changed

- Long words now wrap (`overflow-wrap`) instead of overflowing the toast.

### 21.1.3

#### Fixed

- `max-inline-size` of the toasts on narrow viewports.

### 21.1.0

#### Changed

- `intl` input now accepts partial overrides that are merged with the default translations.

### 21.0.0

#### Deprecated

- `LuToastsModule` — import the standalone `LuToastsComponent` instead.

### 20.3.4

#### Fixed

- The Angular component now imports its own styles.

### 18.3.4

#### Changed

- Toast message is rendered inside a paragraph.

### 18.2.0

#### Deprecated

- `ILuTranslation` type — use `LuTranslation` instead.

#### Fixed

- Toast position when a footer is present.

### 18.1.0

#### Added

- `message` now accepts a `PortalContent`.

#### Changed

- Toast UI refactored.
