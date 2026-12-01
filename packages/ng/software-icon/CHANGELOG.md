### 22.1.3

#### Added

- `icon` input accepts the module id of a Lucca application (`timmi-absences` displays the `absences` icon).
- `getSoftwareIconFromModuleId()` function, to convert a module id into an icon in TypeScript.

### 22.1.2

#### Added

- `integrations` and `business-trips` values for the `icon` input.

### 22.0.0

#### Fixed

- Component now renders a `span` instead of a `div`, so it can be nested inside a button without producing invalid markup.

### 21.3.1

#### Added

- `salesforce` value for the `icon` input.

### 21.3.0

#### Added

- `SOFTWARE_ICON` and `SOFTWARE_ICON_SIZE` constants, together with the `SoftwareIcon` and `SoftwareIconSize` types, are now publicly exported and used to type the `icon` and `size` inputs.

### 21.2.3

#### Added

- `iconAlt` input to provide an alternative text for the icon.
- `withTooltip` input to reveal the icon label in a tooltip.
- `LU_SOFTWARE_ICON_WRAPPER` injection token, set when the icon is rendered inside a `lu-software-icon-wrapper`.

### 21.2.2

#### Added

- New icons in the available software list.

### 21.1.4

#### Added

- New product icons in the available software list.

### 21.1.1

#### Added

- Face and mood icons.

#### Fixed

- Naming of some icons.

### 21.1.0

#### Added

- `lu-software-icon` component (`softwareIcon`) with the required `icon` input plus `size` and `disabled`.
