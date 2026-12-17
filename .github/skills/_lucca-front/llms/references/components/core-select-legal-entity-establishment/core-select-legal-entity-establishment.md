# core-select-legal-entity-establishment

> Legal entity and establishment options in one `multi-select`, loaded from the Lucca API.

## Import

```typescript
import { LuCoreSelectLegalEntitiesEstablishmentsDirective } from '@lucca-front/ng/core-select/legal-entity-establishment';
```

## API Reference

### LuCoreSelectLegalEntitiesEstablishmentsDirective (directive)

**Selector:** `lu-multi-select[legalEntitiesEstablishments]`

**exportAs:** `luLegalEntitiesEstablishments`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `legalEntitiesUrl` | `legalEntitiesUrl` | `string` | `'/lucca-api/legal-entities'` | — | — | — |
| `establishmentsUrl` | `establishmentsUrl` | `string` | `'/lucca-api/business-establishments'` | — | — | — |
| `searchDelimiter` | `searchDelimiter` | `string` | `' '` | — | — | — |
| `filters` | `filters` | `Record<string, string \| number \| boolean> \| null` | `null` | — | — | — |
| `operationIds` | `operationIds` | `readonly number[] \| null` | `null` | — | — | — |
| `uniqueOperationIds` | `uniqueOperationIds` | `readonly number[] \| null` | `null` | — | — | — |
| `appInstanceId` | `appInstanceId` | `unknown` | `null` | — | `luNullableNumberAttribute` | — |

### Injection tokens

| Token | Type | Description |
|-------|------|-------------|
| `LU_CORE_SELECT_LEGAL_ENTITY_ESTABLISHMENT_TRANSLATIONS` | `unknown` | — |

## Related files
