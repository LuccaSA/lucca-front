# api-select

> Deprecated select fed by a Lucca API endpoint (`lu-api-select`); use `simple-select` or `multi-select` with the `apiV3` or `apiV4` directive.

## Import

```typescript
import { LuApiSelectInputComponent } from '@lucca-front/ng/api';
```

## API Reference

### LuApiSelectInputComponent (component)

**Selector:** `lu-api-select`

> ⚠️ **Déprécié** : since 17.3.0; use LuSimpleSelectInputComponent or LuMultiSelectInputComponent. Use the apiV3 or apiV4 directive.

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `standard` | `standard` | `'v3' \| 'v4'` | `'v3'` | — | — | — |
| `api` | `api` | `string` | — | — | — | — |
| `fields` | `fields` | `string` | — | — | — | — |
| `filters` | `filters` | `string[]` | — | — | — | — |
| `orderBy` | `orderBy` | `string` | — | — | — | — |
| `sort` | `sort` | `string` | — | — | — | — |

### Modules dépréciés

- ⚠️ `LuApiModule` — use `LuApiFeederComponent, LuApiPagedSearcherComponent, LuApiSearcherComponent, LuApiPagerComponent, LuApiSelectInputComponent` instead
- ⚠️ `LuApiSelectModule` — use `LuApiFeederComponent, LuApiPagedSearcherComponent, LuApiSearcherComponent, LuApiPagerComponent, LuApiSelectInputComponent` instead
- ⚠️ `LuApiSelectInputModule` — use `LuApiSelectInputComponent` instead

## Related files

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.1.4`. Les versions sans changement d'API sont omises.

### 22.0.0

~ `standard` : ApiSelectStandard → 'v3' | 'v4'
