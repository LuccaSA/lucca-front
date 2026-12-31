# core-select-department

> Department options for `simple-select` and `multi-select`, loaded from the Lucca API.

## Import

```typescript
import { LuCoreSelectDepartmentsDirective } from '@lucca-front/ng/core-select/department';
```

## API Reference

### LuCoreSelectDepartmentsDirective (directive)

**Selectors:** `lu-simple-select[departments]`, `lu-multi-select[departments]`

**exportAs:** `luDepartments`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `url` | `url` | `string` | `'/organization/structure/api/departments/tree'` | — | — | — |
| `countUrl` | `countUrl` | `string` | `'/organization/structure/api/departments'` | — | — | — |
| `filters` | `filters` | `Record<string, string \| number \| boolean> \| null` | `null` | — | — | — |
| `operationIds` | `operationIds` | `readonly number[] \| null` | `null` | — | — | ⚠️ **Déprécié** : use `uniqueOperationIds` instead  |
| `uniqueOperationIds` | `uniqueOperationIds` | `readonly number[] \| null` | `null` | — | — | — |
| `appInstanceId` | `appInstanceId` | `unknown` | `null` | — | `luNullableNumberAttribute` | ⚠️ **Déprécié** : use `uniqueOperationIds` instead  |
| `searchDelimiter` | `searchDelimiter` | `string` | `' '` | — | — | — |
| `displayMyDepartmentOption` | `displayMyDepartmentOption` | `boolean` | `false` | — | `luBooleanAttribute` | — |

### Providers

| Fonction | Signature | Description |
|----------|-----------|-------------|
| `provideCoreSelectCurrentDepartmentId` | `(factory: () => number): Provider` | Provide the department of the current user, displayed as "My department" by the `departments` selects that set `displayMyDepartmentOption`. |

### Injection tokens

| Token | Type | Description |
|-------|------|-------------|
| `LU_CORE_SELECT_DEPARTMENT_TRANSLATIONS` | `unknown` | — |
| `LU_CORE_SELECT_CURRENT_DEPARTMENT_ID` | `number` | — |

## Related files

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.2.0`. Les versions sans changement d'API sont omises.

### 22.2.0

+ `displayMyDepartmentOption` : boolean
+ provider `provideCoreSelectCurrentDepartmentId` : (factory: () => number): Provider
+ token `LU_CORE_SELECT_DEPARTMENT_TRANSLATIONS` : unknown
+ token `LU_CORE_SELECT_CURRENT_DEPARTMENT_ID` : number

### 22.1.1

~ `operationIds` : devient déprécié (use `uniqueOperationIds` instead)
~ `appInstanceId` : devient déprécié (use `uniqueOperationIds` instead)

### 22.0.0

~ `appInstanceId` : number | null → unknown, transform ∅ → luNullableNumberAttribute
