# card

> Card container: HTML/CSS only up to 22.1, `lu-card` from 22.2.

## Import

```typescript
import { CardComponent, CardActionDirective, CardWrapperComponent } from '@lucca-front/ng/card';
```

## Basic Usage

```html
<lu-card headingLevel="3" size="M"> <a href="#" luCardAction>Title</a> Card content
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
