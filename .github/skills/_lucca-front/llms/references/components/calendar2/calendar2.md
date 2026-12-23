# calendar2

**Sommaire**

- Import
- Basic Usage
- API Reference
  - Calendar2Component (component)
  - Injection tokens
- Related files
- Changelog
  - 22.0.5
  - 22.0.0
  - Notes de release (ZeroHeight)

> Inline calendar to pick a day, week, month or year (`lu-calendar2`, `@lucca-front/ng/date2`), with the calendar design guidelines.

## Import

```typescript
import { Calendar2Component } from '@lucca-front/ng/date2';
```

## Basic Usage

```html
<lu-calendar2 [hideToday]="false" [showOverflow]="true" [enableOverflow]="true" [date]="currentMonth" mode="year" (dateClicked)="dateClicked($event)" (nextPage)="nextPage()" (previousPage)="previousPage()" />
```

## API Reference

### Calendar2Component (component)

**Selector:** `lu-calendar2`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `intl` | `intl` | `unknown` | — | — | — | — |
| `showOverflow` | `showOverflow` | `boolean` | `false` | — | `luBooleanAttribute` | Affiche les jours du mois précédent et suivant visibles sur le mois en cours. |
| `enableOverflow` | `enableOverflow` | `boolean` | `false` | — | `luBooleanAttribute` | Permet la sélection des jours du mois précédent et suivant visibles sur le mois en cours. |
| `removeYearOverflow` | `removeYearOverflow` | `boolean` | `false` | — | `luBooleanAttribute` | Retire les années précédant et suivant la décennie affichée dans la vue année. |
| `hideToday` | `hideToday` | `boolean` | `false` | — | `luBooleanAttribute` | Retire la mise en valeur de la date du jour. |
| `hasTodayButton` | `hasTodayButton` | `boolean` | `false` | — | `luBooleanAttribute` | Ajoute un bouton pour sélectionner la date du jour. |
| `hideWeekend` | `hideWeekend` | `boolean` | `false` | — | `luBooleanAttribute` | Retire l’effet grisé visible sur les jours du week-end. |
| `disableModeChange` | `disableModeChange` | `boolean` | `false` | — | `luBooleanAttribute` | Empêche de passer à la vue mois ou année en cliquant sur l’en-tête du calendrier. |
| `ranges` | `ranges` | `readonly DateRange[]` | `[]` | — | — | Périodes à mettre en valeur dans le calendrier (voir la story SelectRange). |
| `getCellInfo` | `getCellInfo` | `(date: Date, displayMode: CalendarMode \| null) => CellStatus` | `(_date: Date) => ({
		classes: []` | — | — | — |

#### Outputs

| Property | Binding name | Type | Notes |
|----------|-------------|------|-------|
| `nextPage` | `nextPage` | `void` | — |
| `previousPage` | `previousPage` | `void` | — |
| `dateClicked` | `dateClicked` | `Date` | — |

#### Models (two-way binding)

| Property | Type | Required | Notes |
|----------|------|----------|-------|
| `date` | `Date` | ✅ | — |
| `tabbableDate` | `Date \| null` | — | — |
| `mode` | `CalendarMode` | — | — |
| `displayMode` | `CalendarMode \| null` | — | — |
| `dateHovered` | `Date \| null` | — | — |

### Injection tokens

| Token | Type | Description |
|-------|------|-------------|
| `LU_DATE2_TRANSLATIONS` | `unknown` | — |

## Related files

- 📝 [Code & implementation](./calendar2.component.md)
- 🎨 [Design guidelines](./calendar2.design.md)
- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-forms-date2-calendar--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.1.4`. Les versions sans changement d'API sont omises.

### 22.0.5

+ token `LU_DATE2_TRANSLATIONS` : unknown

### 22.0.0

~ `showOverflow` : transform booleanAttribute → luBooleanAttribute
~ `enableOverflow` : transform booleanAttribute → luBooleanAttribute
~ `removeYearOverflow` : transform booleanAttribute → luBooleanAttribute
~ `hideToday` : transform booleanAttribute → luBooleanAttribute
~ `hasTodayButton` : transform booleanAttribute → luBooleanAttribute
~ `hideWeekend` : transform booleanAttribute → luBooleanAttribute
~ `disableModeChange` : transform booleanAttribute → luBooleanAttribute
~ `getCellInfo` : (date: Date, displayMode: CalendarMode) => CellStatus → (date: Date, displayMode: CalendarMode | null) => CellStatus

### Notes de release (ZeroHeight)

#### 22.1.1

##### Fixed

- Selecting a date with the Space key no longer selects it twice.

#### 22.1.0

##### Changed

- `ranges` with a single bound are now rendered as open-ended when no date is hovered: every period from the start onwards (or up to the end) is highlighted, and only the known bound is selected.

#### 22.0.0

##### Added

- `week` value on the `mode` input: the calendar displays week numbers, selects a whole week and emits its first day.

#### 21.1.0

##### Added

- `intl`: added an `intl` input on `lu-calendar` and `lu-calendar2` to override the component's built-in translations.

#### 21.0.3

##### Fixed

- `lu-calendar`: dates disabled by `min`/`max` now display a proper disabled style (dimmed color, strikethrough, non-interactive hover).

#### 21.0.0

##### Deprecated

- `LuCalendarInputModule`: deprecated, import the standalone `LuCalendarInputComponent` instead.

##### Fixed

- `lu-calendar2`: the day grid now always renders a 6th week row so the calendar keeps a consistent height across months.

#### 20.3.0

##### Changed

- `displayMode`: the `lu-calendar2` `displayMode` model now defaults to `null` and falls back to `mode`, letting consumers set the starting display mode without overriding the navigation mode.

#### 20.2.0

##### Fixed

- `lu-calendar2`: improved weekday header accessibility, decorative day initials are now `aria-hidden` while the full day name stays available to screen readers.

#### 19.2.0

##### Added

- `intl`: added translatable previous/next navigation labels on `lu-calendar`.

#### 18.3.0

##### Added

- `lu-calendar2` (`Calendar2Component`): new standalone calendar component built on `date-fns`. Supports day/month/year modes, date ranges, keyboard navigation, overflow-day display and a "today" button. Inputs: `showOverflow`, `enableOverflow`, `hideToday`, `hasTodayButton`, `hideWeekend`, `ranges`, `getCellInfo`; models: `date` (required), `tabbableDate`, `mode`, `displayMode`; outputs: `nextPage`, `previousPage`, `dateClicked`.

#### 18.1.0

##### Changed

- `granularity`: the `lu-calendar` `granularity` input now accepts the `LuDateGranularity` string union (e.g. `'day'`) in addition to the `ELuDateGranularity` enum.
