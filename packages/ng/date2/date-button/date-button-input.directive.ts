import { Directive, inject } from '@angular/core';
import { DateInputComponent } from '../date-input/date-input.component';

/**
 * Switches a `lu-date-input` to its filter pill layout: the text field above an always visible calendar.
 * Done on creation, as this layout must be known before the first render of the field.
 */
@Directive({
	selector: 'lu-date-input[luDateButtonInput]',
})
export class DateButtonInputDirective {
	constructor() {
		inject(DateInputComponent).enableFilterPillMode();
	}
}
