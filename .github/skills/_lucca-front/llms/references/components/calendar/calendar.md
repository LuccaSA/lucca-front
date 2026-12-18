# calendar

> Inline calendar of the older `@lucca-front/ng/date` family (`lu-calendar`), bound with `ngModel`; the `date2` family uses `calendar2`.

## Import

```typescript
import { LuCalendarInputComponent } from '@lucca-front/ng/date';
```

## API Reference

### LuCalendarInputComponent (component)

**Selector:** `lu-calendar`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `intl` | `intl` | `unknown` | — | — | — | — |
| `min` | `min` | `D` | — | — | — | Date minimale sélectionnable. |
| `max` | `max` | `D` | — | — | — | Date maximale sélectionnable. |
| `granularity` | `granularity` | `LuDateGranularity` | `ELuDateGranularity.day` | — | — | Granularité de la valeur sélectionnée. |
| `startOn` | `startOn` | `D` | — | — | — | Date affichée par le calendrier en l’absence de valeur. Par défaut : aujourd’hui. |

### Injection tokens

| Token | Type | Description |
|-------|------|-------------|
| `LU_CALENDARINPUT_TRANSLATIONS` | `unknown` | — |

### Modules dépréciés

- ⚠️ `LuDateModule` — use `LuCalendarInputComponent, LuDatePickerComponent, LuDateInputDirective, LuDateAdapterPipe, LuDateSelectInputComponent` instead

## Related files

- 📝 [Code & implementation](./calendar.component.md)

- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-forms-date-calendar--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.1.3`. Les versions sans changement d'API sont omises.

### 22.0.5

+ token `LU_CALENDARINPUT_TRANSLATIONS` : unknown

### 22.0.0

~ `min` : unknown → D
~ `max` : unknown → D
~ `startOn` : défaut this._adapter.forgeToday() → ∅
