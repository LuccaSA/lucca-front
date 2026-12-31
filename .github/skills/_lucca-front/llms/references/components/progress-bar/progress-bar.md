# progress-bar

> Progress bar of an ongoing task, determinate or not.

## Import

```typescript
import { ProgressBarComponent } from '@lucca-front/ng/progress-bar';
```

## API Reference

### ProgressBarComponent (component)

**Selector:** `lu-progress-bar`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `value` | `value` | `number` | `0` | — | `luNumberAttribute` | Pourcentage de progression. |
| `state` | `state` | `ProgressBarState \| null` | `null` | — | — | État du composant. |
| `indeterminate` | `indeterminate` | `boolean` | `false` | — | `luBooleanAttribute` | Affiche un état de chargement sans information de progression. |

## Related files

- 📝 [Code & implementation](./progress-bar.component.md)
- 🎨 [Design guidelines](./progress-bar.design.md)
- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-loaders-progress-bar-angular-basic--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.2.0`. Les versions sans changement d'API sont omises.

### 22.0.0

~ `value` : transform numberAttribute → luNumberAttribute
~ `indeterminate` : transform booleanAttribute → luBooleanAttribute

### Notes de release (ZeroHeight)

#### 22.1.3

##### Fixed

- The progress bar gradient gets its translucent white back.

#### 21.3.0

##### Added

- `PROGRESS_BAR_STATE` constant and `ProgressBarState` type are now publicly exported and used to type the `state` input.

#### 21.0.0

##### Added

- `lu-progress-bar` component (`progress`) with the `value`, `state` (`success`, `error`) and `indeterminate` inputs.
