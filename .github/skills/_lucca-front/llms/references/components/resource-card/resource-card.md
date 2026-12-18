# resource-card

**Sommaire**

- Import
- API Reference
  - ResourceCardButtonComponent (component)
  - ResourceCardLinkComponent (component)
  - ResourceCardComponent (component)
  - ResourceCardWrapperComponent (component)
- Related files
- Changelog
  - 22.0.0
  - Notes de release (ZeroHeight)

> Card that represents a resource, with actions, draggable in a list; deprecated from 22.2 in favor of `card`.

## Import

```typescript
import { ResourceCardButtonComponent, ResourceCardLinkComponent, ResourceCardComponent, ResourceCardWrapperComponent } from '@lucca-front/ng/resource-card';
```

## API Reference

### ResourceCardButtonComponent (component)

**Selector:** `button[luResourceCardAction]`

> ⚠️ **Déprécié** : since 22.2.0; use CardActionDirective on a `button`: `<button type="button" luCardAction>`. To disable it, set the native `disabled` attribute.

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `disabled` | `disabled` | `boolean` | `false` | — | `luBooleanAttribute` | — |

### ResourceCardLinkComponent (component)

**Selector:** `a[luResourceCardAction]`

> ⚠️ **Déprécié** : since 22.2.0; use CardActionDirective on an `a`: `<a href="…" luCardAction>`. To disable it, remove its `href` instead of setting `disabled`.

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `disabled` | `disabled` | `boolean` | `false` | — | `luBooleanAttribute` | — |

### ResourceCardComponent (component)

**Selector:** `lu-resource-card`

> ⚠️ **Déprécié** : since 22.2.0; use CardComponent. Drag and drop (`draggable`) has no equivalent yet: it will come to Card with the Reorder component.

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `draggable` | `draggable` | `boolean` | `false` | — | `luBooleanAttribute` | Rend la carte déplaçable. |
| `grid` | `grid` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `headingLevel` | `headingLevel` | `number` | `3` | — | `luNumberAttribute` | Niveau sémantique du titre de la carte. |
| `size` | `size` | `ResourceCardSize \| null` | `null` | — | — | Modifie la taille de la carte. |

### ResourceCardWrapperComponent (component)

**Selector:** `lu-resource-card-wrapper`

> ⚠️ **Déprécié** : since 22.2.0; use CardWrapperComponent. Drag and drop (`draggable`) has no equivalent yet: it will come to Card with the Reorder component.

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `grid` | `grid` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `draggable` | `draggable` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `size` | `size` | `ResourceCardSize \| null` | `null` | — | — | — |

## Related files

- 📝 [Code & implementation](./resource-card.component.md)

- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-structure-resource-card-angular-basic--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.1.3`. Les versions sans changement d'API sont omises.

### 22.0.0

`ResourceCardButtonComponent` :
  ~ `disabled` : transform booleanAttribute → luBooleanAttribute
`ResourceCardLinkComponent` :
  ~ `disabled` : transform booleanAttribute → luBooleanAttribute
`ResourceCardComponent` :
  ~ `draggable` : transform booleanAttribute → luBooleanAttribute
  ~ `grid` : transform booleanAttribute → luBooleanAttribute
`ResourceCardWrapperComponent` :
  ~ `grid` : transform booleanAttribute → luBooleanAttribute
  ~ `draggable` : transform booleanAttribute → luBooleanAttribute

### Notes de release (ZeroHeight)

#### 21.3.0

##### Added

- `RESOURCE_CARD_HEADING_LEVEL` and `RESOURCE_CARD_SIZE` constants, together with the `ResourceCardHeadingLevel` and `ResourceCardSize` types, are now publicly exported and used to type the `headingLevel` and `size` inputs.

#### 21.1.4

##### Fixed

- Misspelled host attribute of the card.

#### 21.1.3

##### Fixed

- Action rendering with the `critical` palette (`mod-critical`).

#### 21.0.0

##### Added

- `lu-resource-card` component (`resourceCard`) with the `size`, `headingLevel`, `grid`, `draggable` and `disabled` inputs.
- `lu-resource-card-wrapper` component to lay out a collection of cards, along with the `LU_RESOURCE_CARD_WRAPPER_INSTANCE` injection token.
- `[luResourceCardAction]` directive for `a` and `button` elements, to turn the whole card into an actionable element.
