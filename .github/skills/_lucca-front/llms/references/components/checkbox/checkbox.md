# checkbox

**Sommaire**

- Import
- API Reference
  - CheckboxInputComponent (component)
- Related files
- Changelog
  - 22.0.0
  - Notes de release (ZeroHeight)

## Import

```typescript
import { CheckboxInputComponent } from '@lucca-front/ng/forms';
```

## API Reference

### CheckboxInputComponent (component)

**Selector:** `lu-checkbox-input`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `disabled` | `disabled` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `checklist` | `checklist` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `mixed` | `mixed` | `boolean` | `false` | — | `luBooleanAttribute` | — |

#### Outputs

| Property | Binding name | Type | Notes |
|----------|-------------|------|-------|
| `touch` | `touch` | `void` | — |

#### Models (two-way binding)

| Property | Type | Required | Notes |
|----------|------|----------|-------|
| `checked` | `unknown` | — | — |

## Related files

- 📝 [Code & implementation](./checkbox.component.md)
- 🎨 [Design guidelines](./checkbox.design.md)
- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-forms-checkbox-basic--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.1.3`. Les versions sans changement d'API sont omises.

### 22.0.0

~ `checklist` : transform booleanAttribute → luBooleanAttribute
~ `mixed` : transform booleanAttribute → luBooleanAttribute

### Notes de release (ZeroHeight)

#### 22.0.6

##### Fixed

- Form fields bound with `[formField]` (signal forms) are now marked dirty when the user changes the value.

#### 21.4.1

##### Fixed

- Filter pill button now reflects programmatic changes of the control's value and disabled state, such as a form reset.

#### 21.3.0

##### Changed

- In filter pill mode, the checkbox is now rendered as a toggle button exposing `aria-pressed`, instead of a labelled checkbox.

#### 21.1.0

##### Added

- `presentation display`: when the parent `lu-form-field` is set to presentation mode, the checkbox now renders its value as a localized "yes"/"no" label through the `*luPresentationDisplayDefault` directive.

#### 20.3.0

##### Fixed

- `filter pill layout`: the checkable checkbox layout is no longer displayed when the parent select already contains a checkbox.

#### 20.2.0

##### Added

- `checklist`: new boolean input that applies the `mod-checklist` modifier to display the checkbox in the checklist style.

#### 20.1.1

##### Added

- `color override`: the checked, hover and active colors can now be overridden through the `--palettes-*` CSS custom properties (falling back to `--palettes-product-*`).

#### 20.1.0

##### Added

- `input framed`: when placed inside an `lu-input-framed`, the checkbox applies the framed header layout classes to its input and icon.

#### 18.3.2

##### Added

- `mixed state styling`: interactive states (hover, active, disabled, invalid and their combinations) are now styled for the indeterminate (`aria-checked="mixed"`) checkbox.
