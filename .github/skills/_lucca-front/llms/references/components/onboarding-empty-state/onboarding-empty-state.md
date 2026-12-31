# onboarding-empty-state

> Empty state of a workspace the user discovers, with no data yet.

## Import

```typescript
import { EmptyStatePageComponent } from '@lucca-front/ng/empty-state';
```

## API Reference

### EmptyStatePageComponent (component)

**Selector:** `lu-empty-state-page`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `icon` | `icon` | `string \| null` | `null` | — | — | — |
| `topRightBackground` | `topRightBackground` | `string \| null` | — | — | — | — |
| `topRightForeground` | `topRightForeground` | `string \| null` | — | — | — | — |
| `bottomLeftBackground` | `bottomLeftBackground` | `string \| null` | — | — | — | — |
| `bottomLeftForeground` | `bottomLeftForeground` | `string \| null` | — | — | — | — |
| `contentBackgroundColor` | `contentBackgroundColor` | `string` | `'var(--pr-t-elevation-surface-default)'` | — | — | — |
| `slotTop` | `slotTop` | `PortalContent` | — | — | — | — |
| `illustration` | `illustration` | `PortalContent` | — | — | — | — |
| `heading` | `heading` | `string` | — | — | — | — |
| `description` | `description` | `PortalContent` | — | — | — | — |
| `headingLevel` | `headingLevel` | `unknown` | `null` | — | `luNullableNumberAttribute` | — |
| `headingStyle` | `headingStyle` | `unknown` | `null` | — | `luNullableNumberAttribute` | — |
| `hx` | `hx` | `number` | `1` | — | `luNumberAttribute` | ⚠️ **Déprécié** : use `headingLevel` instead  |
| `hxStyle` | `hxStyle` | `number` | `1` | — | `luNumberAttribute` | ⚠️ **Déprécié** : use `headingStyle` instead  |

## Related files

- 🎨 [Design guidelines](./onboarding-empty-state.design.md)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.2.0`. Les versions sans changement d'API sont omises.

### 22.2.0

+ `headingLevel` : unknown
+ `headingStyle` : unknown
~ `hx` : devient déprécié (use `headingLevel` instead)
~ `hxStyle` : devient déprécié (use `headingStyle` instead)

### 22.0.0

~ `topRightBackground` : string → string | null, défaut 'https://cdn.lucca.fr/lucca-front/assets/empty-states/poplee/bubbles-top-right-01.svg' → ∅
~ `topRightForeground` : string → string | null, défaut 'https://cdn.lucca.fr/lucca-front/assets/empty-states/generic/coffee-01.svg' → ∅
~ `bottomLeftBackground` : string → string | null, défaut 'https://cdn.lucca.fr/lucca-front/assets/empty-states/poplee/bubbles-bottom-left-01.svg' → ∅
~ `bottomLeftForeground` : string → string | null, défaut 'https://cdn.lucca.fr/lucca-front/assets/empty-states/poplee/core-hr-01.svg' → ∅
~ `hx` : transform numberAttribute → luNumberAttribute
~ `hxStyle` : transform numberAttribute → luNumberAttribute
