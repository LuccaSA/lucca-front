# daterangeinput — Code & Implementation

📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-forms-date2-daterangeinput--docs)

## Angular

Component selector : `lu-date-range-input`

### Range input

```js
import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, LOCALE_ID, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { CALENDAR_MODE, CalendarShortcut, DATE2_CLEAR_BEHAVIOR, DATE_FORMAT_CONST, DateRange, DateRangeInputComponent, luDate2Translations, PremadeShortcuts, validDateRange } from '@lucca-front/ng/date2';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
```

```ts
shortcuts: [
	{
		label: 'Since start of week',
		range: PremadeShortcuts['SinceStartOfWeek']('fr'),
	},
	{
		label: 'Last week',
		range: PremadeShortcuts['LastWeek']('fr'),
	},
	{
		label: 'Last month',
		range: PremadeShortcuts['LastMonth']('fr'),
	},
]
```

```html
<lu-form-field label="Date range input example" inlineMessage="Inline message example">
	<lu-date-range-input
		[(value)]="selected"
		[min]="min"
		[max]="max"
		[focusedDate]="focusedDate"
		format="date"
		(panelOpened)="panelOpened()"
		(panelClosed)="panelClosed()"
	/>
</lu-form-field>

<pr-story-model-display>{{ selected | json }}</pr-story-model-display>
```

```html
<lu-form-field label="Date range input example" inlineMessage="Inline message example">
	<lu-date-range-input
		[(value)]="selected"
		[min]="min"
		[max]="max"
		[shortcuts]="shortcuts"
		(panelOpened)="panelOpened()"
		(panelClosed)="panelClosed()"
	/>
</lu-form-field>

<pr-story-model-display>{{ selected | json }}</pr-story-model-display>
```

```html
<date-range-input-signal-forms-story />
```
