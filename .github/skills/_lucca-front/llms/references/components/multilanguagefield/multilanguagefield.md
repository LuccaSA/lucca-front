# multilanguagefield

**Sommaire**

- Import
- API Reference
  - MultilanguageInputComponent (component)
  - Injection tokens
- Related files
- Changelog
  - 22.0.5
  - 22.0.0
  - Notes de release (ZeroHeight)

> Text field with one value per language.

## Import

```typescript
import { MultilanguageInputComponent } from '@lucca-front/ng/forms';
```

## API Reference

### MultilanguageInputComponent (component)

**Selector:** `lu-multilanguage-input`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `intl` | `intl` | `unknown` | — | — | — | — |
| `placeholder` | `placeholder` | `string` | `''` | — | — | Modifie le placeholder au champ. |
| `openOnFocus` | `openOnFocus` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `autocomplete` | `autocomplete` | `AutoFill` | `'off'` | — | — | — |
| `hasNoInvariant` | `hasNoInvariant` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `hasAIButtons` | `hasAIButtons` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `displayLocale` | `displayLocale` | `string` | `''` | — | — | — |

#### Outputs

| Property | Binding name | Type | Notes |
|----------|-------------|------|-------|
| `translateWithAI` | `translateWithAI` | `string` | — |

### Injection tokens

| Token | Type | Description |
|-------|------|-------------|
| `LU_MULTILANGUAGE_INPUT_TRANSLATIONS` | `unknown` | — |

## Related files

- 📝 [Code & implementation](./multilanguagefield.component.md)
- 🎨 [Design guidelines](./multilanguagefield.design.md)
- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-forms-fields-multilanguagefield-angular--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.2.0`. Les versions sans changement d'API sont omises.

### 22.0.5

+ token `LU_MULTILANGUAGE_INPUT_TRANSLATIONS` : unknown

### 22.0.0

~ `openOnFocus` : transform booleanAttribute → luBooleanAttribute
~ `hasNoInvariant` : transform booleanAttribute → luBooleanAttribute
~ `hasAIButtons` : transform booleanAttribute → luBooleanAttribute

### Notes de release (ZeroHeight)

#### 22.2.0

##### Added

- `allLanguagesRequired` and `invariantRequired`: new signal forms validators, the counterparts of `MultiLanguageInputValidators.allLanguagesRequired` and `MultiLanguageInputValidators.invariantRequired`. They report the same `missingLang` and `missingInvariant` errors.

##### Changed

- Edited translations are now emitted as a new array with new rows, the rows of the given value are no longer mutated. Signal forms validation now updates while typing.

#### 22.0.0

##### Fixed

- Displayed row now matches the current locale on its language part (`en-US` matches an `en` row).
- Values now carry a `lang` attribute and `translate="no"`, in presentation mode too, so automatic translation tools leave them alone.

#### 21.4.1

##### Changed

- Culture prefix now displays the full culture code instead of its first two letters in uppercase.

##### Fixed

- Popover width in "no invariant" mode now accounts for the culture prefix.

#### 21.3.0

##### Added

- `hasNoInvariant` input (`booleanAttribute`) to display a field without an invariant value, paired with a `displayLocale` input to choose which locale is shown in the closed input.
- `translateWithAI` output emitting the culture code when a translation is requested, and a `hasAIButtons` input (`booleanAttribute`) to opt into the AI translation buttons.

##### Changed

- AI translation buttons are no longer shown by default; enable them explicitly through the `hasAIButtons` input.

#### 21.1.3

##### Fixed

- Empty value in presentation mode now displays the same em dash placeholder as other inputs.

#### 21.1.0

##### Added

- `intl` input to override the component's translations.
- `MultiLanguageInputValidators.invariantRequired` validator, which requires the invariant value to be filled.
- Support for the form field presentation display mode (`presentation` mode / `*luPresentationDisplay`), showing an em dash when the value is empty.

##### Changed

- Renamed the `MultiLanguageInputValidators.allLanguagesFilled` validator to `MultiLanguageInputValidators.allLanguagesRequired`.

#### 21.0.3

##### Added

- `autocomplete` input to set the `autocomplete` attribute on every language input at once (defaults to `"off"`).

##### Fixed

- Corrected the width of the languages panel.

#### 20.3.0

##### Added

- `openOnFocus` input (`booleanAttribute`) to open the languages panel when the input receives focus.

#### 19.2.6

##### Changed

- The component now inherits its size from the surrounding form field instead of applying a fixed size.

#### 18.2.0

##### Added

- `lu-multilanguage-input` component, a `ControlValueAccessor` for editing a text value across multiple languages, with a `placeholder` input and the `MultiLanguageInputValidators.allLanguagesFilled` validator.
