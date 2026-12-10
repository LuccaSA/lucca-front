### 23.0.0

#### Changed

- `lu-phone-number-input` no longer validates the number by itself, and no longer reports a `validPhoneNumber` error. Add the `validPhoneNumber` validator to the signal forms schema, or `PhoneNumberValidators.validPhoneNumber` to the reactive forms control.

### 22.2.0

#### Added

- `validPhoneNumber`: new signal forms validator. It reports a `phoneNumber` error when the value is not a valid phone number, typed as `PhoneNumberValidationError`: its `reason` property (`TOO_SHORT`, `INVALID`…) says why.

### 22.0.4

#### Fixed

- Control is now emptied when the typed number is erased.

### 21.1.3

#### Fixed

- `presentation` display: align the empty-value display with the other form inputs.

### 21.1.0

#### Added

- `presentation` display mode: render the field as a read-only formatted value when the form field is in presentation mode.
- `presentation` display: show a `–` placeholder when the value is empty.

### 20.3.3

#### Added

- SCSS styles are now available as a standalone `phoneNumber` component export from `@lucca-front/scss`.

### 20.3.2

#### Fixed

- Correct the spacing (margin) applied after the country flag.

### 20.1.2

#### Fixed

- Sort the country list by translated country name instead of by raw country code.

### 19.2.1

#### Changed

- Remove the search icon from the country selector dropdown.

### 19.2.0

#### Added

- `noAutoPlaceholder` input: disable the automatically generated example-number placeholder (enabled by default).

### 18.3.0

#### Added

- `autocomplete` input (`'off' | 'tel'`): control the browser autocomplete behavior of the phone number field.

### 18.2.3

#### Fixed

- Validator now takes the selected country code into account when validating the number.

### 18.2.2

#### Added

- `country` input: set the default country code used to parse and format the number.
- `countryChange` output: emitted when the detected/selected country code changes.
- Incomplete numbers are now formatted as they are typed.

### 18.2.1

#### Added

- Display and search countries by their localized country name.

#### Fixed

- Catch `libphonenumber-js` exceptions when parsing invalid input.

### 18.2.0

#### Added

- `lu-phone-number-input` component: a phone number input field with country selection, parsing, formatting and validation powered by `libphonenumber-js`.
