# numericbadge

**Sommaire**

- Import
- API Reference
  - NumericBadgeComponent (component)
- Related files
- Changelog
  - 22.2.0
  - 22.0.0
  - Notes de release (ZeroHeight)

> Badge showing a count.

## Import

```typescript
import { NumericBadgeComponent } from '@lucca-front/ng/numeric-badge';
```

## API Reference

### NumericBadgeComponent (component)

**Selectors:** `lu-numeric-badge`, `pr-numeric-badge`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `value` | `value` | `number \| string` | — | ✅ | — | Valeur affichée par le composant. Doit obligatoirement contenir une valeur numérique (ex: 7, "3/5", "999+", etc.) |
| `size` | `size` | `'XS' \| 'S' \| 'M'` | — | — | — | Modifie la taille du composant. |
| `palette` | `palette` | `'success' \| 'warning' \| 'error' \| 'product' \| 'neutral' \| 'none' \| 'brand'` | `'none'` | — | — | Applique une palette de couleurs au composant. |
| `loading` | `loading` | `boolean` | `false` | — | `luBooleanAttribute` | Applique l’état de chargement. |
| `maxValue` | `maxValue` | `number` | `999` | — | `luNumberAttribute` | Valeur maximale affichée au format "999+". |
| `disableTooltip` | `disableTooltip` | `boolean` | `false` | — | `luBooleanAttribute` | Empêche le déclenchement d’une tooltip si la valeur est supérieure à maxValue. |

## Related files

- 📝 [Code & implementation](./numericbadge.component.md)
- 🎨 [Design guidelines](./numericbadge.design.md)
- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-texts-numericbadge-angular-basic--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.2.0`. Les versions sans changement d'API sont omises.

### 22.2.0

~ `loading` : transform booleanAttribute → luBooleanAttribute
~ `maxValue` : transform numberAttribute → luNumberAttribute
~ `disableTooltip` : transform booleanAttribute → luBooleanAttribute

### 22.0.0

+ selector `pr-numeric-badge`
~ `palette` : Palette → 'success' | 'warning' | 'error' | 'product' | 'neutral' | 'none' | 'brand'
~ `maxValue` : transform ∅ → numberAttribute

### Notes de release (ZeroHeight)

#### 22.2.0

##### Changed

- `loading` and `disableTooltip` no longer accept an uncalled signal or `null`, and `maxValue` no longer accepts `null` or `undefined`.

#### 22.0.0

##### Removed

- `grey` and `primary` values of the `palette` input — use `neutral` and `product` instead.

#### 21.3.0

##### Removed

- `--components-numericBadge-fontSize` and `--components-numericBadge-lineHeight` deprecated CSS custom properties have been removed.

#### 20.1.1

##### Fixed

- `loading` state CSS specificity so the spinner is displayed reliably.

#### 20.1.0

##### Fixed

- Empty badges no longer expose their placeholder whitespace to screen readers.

#### 19.2.0

##### Added

- `maxValue` input to cap the displayed value, rendering `{maxValue}+` and revealing the full value in a tooltip.
- `disableTooltip` input to prevent the full value from being shown in a tooltip.

##### Fixed

- Inherited text color now uses the correct palette shade.

#### 19.1.0

##### Added

- `loading` input to display a spinner in place of the value.

#### 18.1.4

##### Fixed

- The badge value no longer wraps onto multiple lines.
