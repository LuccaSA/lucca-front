# skeleton

**Sommaire**

- Import
- API Reference
  - SkeletonButtonComponent (component)
  - SkeletonCardComponent (component)
  - SkeletonDataTableComponent (component)
  - SkeletonFancyBoxComponent (component)
  - SkeletonFieldComponent (component)
  - SkeletonHeaderComponent (component)
  - SkeletonHighlightDataComponent (component)
  - SkeletonIndexTableComponent (component)
  - SkeletonShapeComponent (component)
  - SkeletonTableComponent (component)
  - SkeletonTextComponent (component)
  - SkeletonUserPopoverComponent (component)
- Related files
- Changelog
  - 22.0.0
  - Notes de release (ZeroHeight)

> Placeholders that mimic the page while it loads.

## Import

```typescript
import { SkeletonButtonComponent, SkeletonCardComponent, SkeletonDataTableComponent, SkeletonFancyBoxComponent, SkeletonFieldComponent, SkeletonHeaderComponent, SkeletonHighlightDataComponent, SkeletonIndexTableComponent, SkeletonShapeComponent, SkeletonTableComponent, SkeletonTextComponent, SkeletonUserPopoverComponent } from '@lucca-front/ng/skeleton';
```

## API Reference

### SkeletonButtonComponent (component)

**Selectors:** `lu-skeleton-button`, `pr-skeleton-button`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `dark` | `dark` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `size` | `size` | `'XS' \| 'S' \| 'M'` | — | — | — | — |

### SkeletonCardComponent (component)

**Selector:** `lu-skeleton-card`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `descriptionLines` | `descriptionLines` | `number` | `1` | — | `luNumberAttribute` | — |

### SkeletonDataTableComponent (component)

**Selectors:** `lu-skeleton-data-table`, `pr-skeleton-data-table`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `dataTableBodyOnly` | `dataTableBodyOnly` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `cols` | `cols` | `number` | `5` | — | `luNumberAttribute` | — |
| `colsAlign` | `colsAlign` | `Record<number, SkeletonColsAlign>` | — | — | — | — |
| `rows` | `rows` | `number` | `8` | — | `luNumberAttribute` | — |

### SkeletonFancyBoxComponent (component)

**Selector:** `lu-skeleton-fancy-box`

### SkeletonFieldComponent (component)

**Selectors:** `lu-skeleton-field`, `pr-skeleton-field`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `dark` | `dark` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `hiddenLabel` | `hiddenLabel` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `size` | `size` | `'XS' \| 'S' \| 'M'` | — | — | — | — |
| `rows` | `rows` | `number` | `1` | — | `luNumberAttribute` | — |

### SkeletonHeaderComponent (component)

**Selectors:** `lu-skeleton-header`, `pr-skeleton-header`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `dark` | `dark` | `boolean` | `false` | — | `luBooleanAttribute` | — |

### SkeletonHighlightDataComponent (component)

**Selector:** `lu-skeleton-highlight-data`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `dark` | `dark` | `boolean` | `false` | — | `luBooleanAttribute` | — |

### SkeletonIndexTableComponent (component)

**Selectors:** `lu-skeleton-index-table`, `pr-skeleton-index-table`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `tableBodyOnly` | `tableBodyOnly` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `cols` | `cols` | `number` | `5` | — | `luNumberAttribute` | — |
| `colsAlign` | `colsAlign` | `Record<number, SkeletonColsAlign>` | — | — | — | — |
| `rows` | `rows` | `number` | `8` | — | `luNumberAttribute` | — |

### SkeletonShapeComponent (component)

**Selectors:** `lu-skeleton-shape`, `pr-skeleton-shape`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `shape` | `shape` | `'square' \| 'circle'` | `'square'` | — | — | — |
| `size` | `size` | `'XS' \| 'S' \| 'M' \| 'L' \| 'XL' \| 'XXL'` | `'M'` | — | — | — |
| `dark` | `dark` | `boolean` | `false` | — | `luBooleanAttribute` | — |

### SkeletonTableComponent (component)

**Selectors:** `lu-skeleton-table`, `pr-skeleton-table`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `tableBodyOnly` | `tableBodyOnly` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `cols` | `cols` | `number` | `5` | — | `luNumberAttribute` | — |
| `colsAlign` | `colsAlign` | `Record<number, SkeletonColsAlign>` | — | — | — | — |
| `rows` | `rows` | `number` | `8` | — | `luNumberAttribute` | — |

### SkeletonTextComponent (component)

**Selectors:** `lu-skeleton-text`, `pr-skeleton-text`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `lines` | `lines` | `number` | `1` | — | `luNumberAttribute` | — |
| `textStyle` | `textStyle` | `'bodyXS' \| 'bodyS' \| 'bodyM' \| 'h1' \| 'h2' \| 'h3' \| 'h4' \| 'h5' \| 'h6'` | `'bodyM'` | — | — | — |
| `width` | `width` | `'random' \| (string & {})` | — | — | — | — |
| `align` | `align` | `'start' \| 'center' \| 'end'` | `'start'` | — | — | — |
| `dark` | `dark` | `boolean` | `false` | — | `luBooleanAttribute` | — |

### SkeletonUserPopoverComponent (component)

**Selector:** `lu-skeleton-user-popover`

## Related files

- 📝 [Code & implementation](./skeleton.component.md)
- 🎨 [Design guidelines](./skeleton.design.md)
- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-loaders-skeleton--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.1.3`. Les versions sans changement d'API sont omises.

### 22.0.0

+ component `SkeletonCardComponent` (lu-skeleton-card)
+ component `SkeletonFancyBoxComponent` (lu-skeleton-fancy-box)
+ component `SkeletonHighlightDataComponent` (lu-skeleton-highlight-data)
- component `SkeletonResourceCardComponent` retiré
`SkeletonButtonComponent` :
  + selector `pr-skeleton-button`
`SkeletonDataTableComponent` :
  + selector `pr-skeleton-data-table`
  ~ `cols` : transform ∅ → numberAttribute
  ~ `rows` : transform ∅ → numberAttribute
`SkeletonFieldComponent` :
  + selector `pr-skeleton-field`
  ~ `dark` : boolean, boolean | `${boolean}` → boolean
  ~ `hiddenLabel` : boolean, boolean | `${boolean}` → boolean
  ~ `rows` : number, number | `${number}` → number
`SkeletonHeaderComponent` :
  + selector `pr-skeleton-header`
`SkeletonIndexTableComponent` :
  + selector `pr-skeleton-index-table`
  ~ `cols` : transform ∅ → numberAttribute
  ~ `rows` : transform ∅ → numberAttribute
`SkeletonTableComponent` :
  + selector `pr-skeleton-table`
  ~ `cols` : transform ∅ → numberAttribute
  ~ `rows` : transform ∅ → numberAttribute

### Notes de release (ZeroHeight)

#### 22.1.0

##### Added

- Text widths are drawn from the `LU_RANDOM` injection token (`@lucca-front/ng/core`), which defaults to `Math.random` — provide a constant function, e.g. `() => 0.5`, to get stable widths in visual regression screenshots.

#### 22.0.0

##### Added

- `lu-skeleton-card`, `lu-skeleton-fancy-box` and `lu-skeleton-highlight-data` components.

##### Removed

- `lu-skeleton-resource-card` — use `lu-skeleton-card` instead.

#### 21.3.0

##### Added

- `SKELETON_BUTTON_SIZE` and `SKELETON_COLS_ALIGN` constants, together with the `SkeletonButtonSize` and `SkeletonColsAlign` types, are now publicly exported and used to type the `size` and `colsAlign` inputs.

##### Fixed

- Randomized line widths no longer change on every render.

#### 21.2.3

##### Added

- `size` input on `lu-skeleton-field`.

#### 21.0.4

##### Fixed

- `lu-skeleton-field` no longer computes a double percentage for its line widths.

#### 21.0.3

##### Added

- `colsAlign` input on `lu-skeleton-table`, `lu-skeleton-index-table` and `lu-skeleton-data-table` to align the placeholder cells.

#### 21.0.0

##### Added

- `S` and `XS` sizes on `lu-skeleton-button`.
- `lu-skeleton-resource-card` component with the `descriptionLines` input.

#### 20.2.1

##### Fixed

- Default `border-radius` of the square skeleton.

#### 20.1.0

##### Added

- `rows` input on `lu-skeleton-field` to render several lines.
- `hiddenLabel` input on `lu-skeleton-field`.

#### 19.1.0

##### Added

- `lu-skeleton-table` and `lu-skeleton-index-table` components with the `cols`, `rows` and `tableBodyOnly` inputs.
- `lu-skeleton-data-table` component with the `dataTableBodyOnly` input.

#### 18.1.0

##### Added

- First batch of skeleton components: `lu-skeleton-button`, `lu-skeleton-field`, `lu-skeleton-header` and `lu-skeleton-user-popover`, with the `dark` input.
