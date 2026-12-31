# empty-state

> Empty states for a page or a section, with illustration, title and actions.

## Import

```typescript
import { EmptyStatePageIllustration, EmptyStatePageComponent } from '@lucca-front/ng/empty-state';
```

## API Reference

### EmptyStatePageIllustration (component)

**Selector:** `lu-empty-state-page-illustration`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `src` | `src` | `string \| null` | `null` | — | — | URL de l’illustration. |
| `alt` | `alt` | `string \| null` | `''` | — | — | Texte alternatif de l’illustration restitué par les lecteurs d’écran. |

### EmptyStatePageComponent (component)

**Selector:** `lu-empty-state-page`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `icon` | `icon` | `string \| null` | `null` | — | — | Affiche une illustration au dessus du titre. |
| `topRightBackground` | `topRightBackground` | `string \| null` | — | — | — | — |
| `topRightForeground` | `topRightForeground` | `string \| null` | — | — | — | Illustration de premier plan dans le coin supérieur droit. |
| `bottomLeftBackground` | `bottomLeftBackground` | `string \| null` | — | — | — | — |
| `bottomLeftForeground` | `bottomLeftForeground` | `string \| null` | — | — | — | — |
| `contentBackgroundColor` | `contentBackgroundColor` | `string` | `'var(--pr-t-elevation-surface-default)'` | — | — | Modifie la couleur de fond du contenu (variable CSS, couleur hexadécimale, etc.). |
| `slotTop` | `slotTop` | `PortalContent` | — | — | — | Contenu affiché au-dessus du titre. Contenu riche : directive luEmptyStateSlotTop (l’input prévaut). |
| `illustration` | `illustration` | `PortalContent` | — | — | — | Modifie l’illustration. |
| `heading` | `heading` | `string` | — | — | — | Titre de l’empty state. |
| `description` | `description` | `PortalContent` | — | — | — | Texte affiché sous le titre. Contenu riche : directive luEmptyStateDescription (l’input prévaut). |
| `headingLevel` | `headingLevel` | `unknown` | `null` | — | `luNullableNumberAttribute` | Définit le niveau sémantique du titre. |
| `headingStyle` | `headingStyle` | `unknown` | `null` | — | `luNullableNumberAttribute` | Niveau du titre (style). |
| `hx` | `hx` | `number` | `1` | — | `luNumberAttribute` | ⚠️ **Déprécié** : use `headingLevel` instead [Deprecated] Remplacé par headingLevel. |
| `hxStyle` | `hxStyle` | `number` | `1` | — | `luNumberAttribute` | ⚠️ **Déprécié** : use `headingStyle` instead [Deprecated] Remplacé par headingStyle. |

## Related files

- 📝 [Code & implementation](./empty-state.component.md)
- 🎨 [Design guidelines](./empty-state.design.md)
- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-feedback-empty-state-angular-onboarding-page--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.2.0`. Les versions sans changement d'API sont omises.

### 22.2.0

`EmptyStatePageComponent` :
  + `headingLevel` : unknown
  + `headingStyle` : unknown
  ~ `hx` : devient déprécié (use `headingLevel` instead)
  ~ `hxStyle` : devient déprécié (use `headingStyle` instead)

### 22.0.0

`EmptyStatePageComponent` :
  ~ `topRightBackground` : string → string | null, défaut 'https://cdn.lucca.fr/lucca-front/assets/empty-states/poplee/bubbles-top-right-01.svg' → ∅
  ~ `topRightForeground` : string → string | null, défaut 'https://cdn.lucca.fr/lucca-front/assets/empty-states/generic/coffee-01.svg' → ∅
  ~ `bottomLeftBackground` : string → string | null, défaut 'https://cdn.lucca.fr/lucca-front/assets/empty-states/poplee/bubbles-bottom-left-01.svg' → ∅
  ~ `bottomLeftForeground` : string → string | null, défaut 'https://cdn.lucca.fr/lucca-front/assets/empty-states/poplee/core-hr-01.svg' → ∅
  ~ `hx` : transform numberAttribute → luNumberAttribute
  ~ `hxStyle` : transform numberAttribute → luNumberAttribute
