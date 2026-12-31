# pagination

**Sommaire**

- Import
- API Reference
  - PaginationComponent (component)
  - Injection tokens
- Related files
- Changelog
  - 22.0.5
  - 22.0.0
  - Notes de release (ZeroHeight)

> Pagination of a list, default or compact.

## Import

```typescript
import { PaginationComponent } from '@lucca-front/ng/pagination';
```

## API Reference

### PaginationComponent (component)

**Selector:** `lu-pagination`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `intl` | `intl` | `unknown` | — | — | — | — |
| `isFirstPage` | `isFirstPage` | `boolean` | `false` | — | `luBooleanAttribute` | Désactive le bouton précédent. |
| `isLastPage` | `isLastPage` | `boolean` | `false` | — | `luBooleanAttribute` | Désactive le bouton suivant. |
| `from` | `from` | `unknown` | `undefined` | — | `luOptionalNullableNumberAttribute` | Numéro du premier élément affiché. |
| `to` | `to` | `unknown` | `undefined` | — | `luOptionalNullableNumberAttribute` | Numéro du dernier élément affiché. |
| `itemsCount` | `itemsCount` | `unknown` | `undefined` | — | `luOptionalNullableNumberAttribute` | Nombre total d’éléments. |
| `mod` | `mod` | `'default' \| 'compact'` | `'default'` | — | — | Affiche la pagination en vue compacte (seulement avec les boutons précédent et suivant). |

#### Outputs

| Property | Binding name | Type | Notes |
|----------|-------------|------|-------|
| `previousPage` | `previousPage` | `void` | — |
| `nextPage` | `nextPage` | `void` | — |

### Injection tokens

| Token | Type | Description |
|-------|------|-------------|
| `LU_PAGINATION_TRANSLATIONS` | `unknown` | — |

## Related files

- 📝 [Code & implementation](./pagination.component.md)

- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-navigation-pagination-angular--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.2.0`. Les versions sans changement d'API sont omises.

### 22.0.5

+ token `LU_PAGINATION_TRANSLATIONS` : unknown

### 22.0.0

~ `isFirstPage` : transform booleanAttribute → luBooleanAttribute
~ `isLastPage` : transform booleanAttribute → luBooleanAttribute
~ `from` : number | null → unknown, défaut ∅ → undefined, transform ∅ → luOptionalNullableNumberAttribute
~ `to` : number | null → unknown, défaut ∅ → undefined, transform ∅ → luOptionalNullableNumberAttribute
~ `itemsCount` : number | null → unknown, défaut ∅ → undefined, transform ∅ → luOptionalNullableNumberAttribute

### Notes de release (ZeroHeight)

#### 22.1.4

##### Fixed

- No navigation landmark is exposed when there is a single page.
- The navigation landmark is no longer named with the technical value `pagination-count`.

#### 22.1.3

##### Fixed

- The ellipsis no longer disappears in browsers without alternative text support for generated content.

#### 21.3.0

##### Added

- `PAGINATION_MOD` constant and `PaginationMod` type are now publicly exported and used to type the `mod` input.

#### 21.2.2

##### Fixed

- Missing `button` import prevented the pagination controls from rendering.

#### 21.1.4

##### Fixed

- `mod="compact"` display.

#### 21.1.1

##### Fixed

- `intl` input is now public.

#### 21.1.0

##### Changed

- `intl` input now accepts partial overrides that are merged with the default translations.

#### 20.3.3

##### Fixed

- The pagination can now be displayed with zero item.

#### 20.2.1

##### Fixed

- The component now imports its own styles.

#### 20.1.3

##### Fixed

- Inputs behaviour of the Angular component.

#### 20.1.0

##### Added

- `lu-pagination` component (`pagination`) with the `from`, `to`, `itemsCount`, `isFirstPage`, `isLastPage`, `mod` and `intl` inputs, and the `previousPage` / `nextPage` outputs.
