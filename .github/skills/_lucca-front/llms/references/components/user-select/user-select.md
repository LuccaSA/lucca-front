# user-select

> Deprecated user select; use `simple-select` or `multi-select` with `core-select-user`.

## Import

```typescript
import { LuUserSelectInputComponent } from '@lucca-front/ng/user';
```

## API Reference

### LuUserSelectInputComponent (component)

**Selector:** `lu-user-select`

> ⚠️ **Déprécié** : since 17.3.2; use LuSimpleSelectInputComponent or LuMultiSelectInputComponent. Use the luCustomUsers directive.

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `intl` | `intl` | `unknown` | — | — | — | — |
| `fields` | `fields` | `string` | — | — | — | — |
| `filters` | `filters` | `string[]` | — | — | — | — |
| `orderBy` | `orderBy` | `string` | — | — | — | — |
| `appInstanceId` | `appInstanceId` | `number \| string` | — | — | — | — |
| `operations` | `operations` | `number[]` | — | — | — | — |
| `enableFormerEmployees` | `enableFormerEmployees` | `boolean` | `false` | — | `booleanAttribute` | — |
| `disablePrincipal` | `disablePrincipal` | `boolean` | `false` | — | `booleanAttribute` | — |

### Injection tokens

| Token | Type | Description |
|-------|------|-------------|
| `LU_USER_SELECT_INPUT_TRANSLATIONS` | `unknown` | — |

### Modules dépréciés

- ⚠️ `LuUserSelectModule` — prefer SimpleSelect or MultipleSelect with luCustomUsers directive
- ⚠️ `LuUserSelectInputModule` — prefer SimpleSelect or MultipleSelect with luCustomUsers directive
- ⚠️ `LuUserModule` — use `LuUserDisplayPipe, LuUserPictureComponent, LuUserTileComponent` instead

## Related files

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.1.4`. Les versions sans changement d'API sont omises.

### 22.1.2

~ `LuUserSelectInputComponent` devient déprécié (since 17.3.2; use LuSimpleSelectInputComponent or LuMultiSelectInputComponent. Use the luCustomUsers directive.)

### 22.0.0

- `placeholder`
~ `enableFormerEmployees` : transform ∅ → booleanAttribute
~ `disablePrincipal` : transform ∅ → booleanAttribute
