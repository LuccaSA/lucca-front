# card

> Card container: HTML/CSS only up to 22.1, `lu-card` from 22.2.

## Import

```typescript
import { CardComponent, CardActionDirective, CardWrapperComponent } from '@lucca-front/ng/card';
```

## Basic Usage

```html
<lu-card headingLevel="3"> <a href="#" luCardAction>Title</a> Card content
</lu-card>
```

## API Reference

### CardComponent (component)

**Selector:** `lu-card`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `headingLevel` | `headingLevel` | `number` | `3` | — | `luNumberAttribute` | Niveau de titre de la carte. |
| `size` | `size` | `CardSize \| null` | `null` | — | — | Taille de la carte. |
| `bubbleIcon` | `bubbleIcon` | `LuccaIcon` | — | — | — | Icône décorative dans une bulle avant le titre. Pour un autre contenu, projeter un élément `cardHeaderStartSlot`. |

### CardActionDirective (directive)

**Selectors:** `a[luCardAction]`, `button[luCardAction]`

### CardWrapperComponent (component)

**Selector:** `lu-card-wrapper`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `grid` | `grid` | `boolean` | `false` | — | `luBooleanAttribute` | Affiche les cartes en colonnes au lieu de les empiler. |
| `plain` | `plain` | `boolean` | `false` | — | `luBooleanAttribute` | Retire le fond et le padding autour des cartes. |
| `headingLevel` | `headingLevel` | `unknown` | `null` | — | `luNullableNumberAttribute` | Niveau de titre de la carte. |
| `size` | `size` | `CardSize \| null` | `null` | — | — | Taille de la carte. |

## Type definitions

- [`LuccaIcon`](../../types/LuccaIcon.md) — 601 available values

## Related files

- 📝 [Code & implementation](./card.component.md)
- 🎨 [Design guidelines](./card.design.md)
- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-structure-card2-angular-basic--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.2.0`. Les versions sans changement d'API sont omises.

### 22.2.0

Composant introduit (`CardComponent`, `CardActionDirective`, `CardWrapperComponent`).

### Notes de release (ZeroHeight)

#### 22.2.0

##### Added

- `lu-card` component (`.card2`): a navigation card, entirely clickable through its `luCardAction` link or button, with `headingLevel`, `size` and `bubbleIcon` inputs.
- `lu-card-wrapper` component (`.card2Wrapper`) to lay out several cards in a list or a grid.
- In a `luReorder` list, draggable cards display a `lu-reorder-handle`, which also moves them with the keyboard or a menu.

##### Deprecated

- `.card` CSS component — use `lu-card` (`.card2`) instead, in a `lu-card-wrapper` (`.card2Wrapper`) for several cards.
