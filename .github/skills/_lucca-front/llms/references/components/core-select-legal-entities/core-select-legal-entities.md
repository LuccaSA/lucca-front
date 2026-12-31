# core-select-legal-entities

> Legal entity options for `simple-select` and `multi-select`, loaded from the Lucca API, optionally with archived legal entities.

## Import

```typescript
import { LuCoreSelectLegalEntitiesDirective } from '@lucca-front/ng/core-select/legal-entities';
```

## API Reference

### LuCoreSelectLegalEntitiesDirective (directive)

**Selectors:** `lu-simple-select[legalEntities]`, `lu-multi-select[legalEntities]`

**exportAs:** `luLegalEntities`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `url` | `url` | `string` | `'/organization/structure/api/legal-units'` | — | — | — |
| `filters` | `filters` | `Record<string, string \| number \| boolean> \| null` | `null` | — | — | — |
| `uniqueOperationIds` | `uniqueOperationIds` | `readonly number[] \| null` | `null` | — | — | — |
| `searchDelimiter` | `searchDelimiter` | `string` | `' '` | — | — | — |
| `enableArchivedLegalEntities` | `enableArchivedLegalEntities` | `boolean` | `false` | — | `luBooleanAttribute` | — |

### Injection tokens

| Token | Type | Description |
|-------|------|-------------|
| `ARCHIVED_LEGAL_ENTITIES_CONTEXT` | `ArchivedLegalEntitiesContext` | — |

## Related files

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.2.0`. Les versions sans changement d'API sont omises.

### 22.2.0

Composant introduit (`LuCoreSelectLegalEntitiesDirective`).
