# scroll

> Directive that emits on scroll, top and bottom reached (`luScroll`).

## Import

```typescript
import { LuScrollDirective } from '@lucca-front/ng/scroll';
```

## API Reference

### LuScrollDirective (directive)

**Selector:** `[luScroll]`

**exportAs:** `luScroll`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `debounceTime` | `debounceTime` | `number` | `100` | — | `luNumberAttribute` | — |

#### Outputs

| Property | Binding name | Type | Notes |
|----------|-------------|------|-------|
| `onScroll` | `onScroll` | `Event` | — |
| `onScrollTop` | `onScrollTop` | `Event` | — |
| `onScrollBottom` | `onScrollBottom` | `Event` | — |
| `onScrollLeft` | `onScrollLeft` | `Event` | — |
| `onScrollRight` | `onScrollRight` | `Event` | — |

### Modules dépréciés

- ⚠️ `LuScrollModule` — use `LuScrollDirective` instead

## Related files

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.1.4`. Les versions sans changement d'API sont omises.

### 22.0.0

~ `debounceTime` : transform ∅ → luNumberAttribute
