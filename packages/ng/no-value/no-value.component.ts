import { afterNextRender, ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, signal, ViewEncapsulation } from '@angular/core';
import { intlInputOptions } from '@lucca-front/ng/core';
import { LU_NO_VALUE_TRANSLATIONS } from './no-value.translate';
import { isAloneInTableCell } from './no-value.utils';

/**
 * Displays an em dash for a missing value.
 *
 * A visually hidden text is added for screen readers, except when the dash is the only content of a table cell:
 * screen readers already announce the cell as empty.
 */
@Component({
	selector: 'lu-no-value',
	templateUrl: './no-value.component.html',
	encapsulation: ViewEncapsulation.None,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NoValueComponent {
	readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	readonly intl = input(...intlInputOptions(LU_NO_VALUE_TRANSLATIONS));

	/**
	 * Text read by screen readers instead of the dash.
	 * By default, "Not entered", and nothing when the dash is the only content of a table cell. An empty string reads nothing.
	 */
	readonly alt = input<string>();

	// Unknown until the component is in the DOM: it can be inserted in its cell after its creation (@if, @for).
	readonly #aloneInTableCell = signal<boolean | null>(null);

	protected readonly hiddenText = computed(() => {
		const alt = this.alt();
		if (alt !== undefined) {
			return alt;
		}
		return this.#aloneInTableCell() === false ? this.intl().noValue : '';
	});

	constructor() {
		afterNextRender(() => this.#aloneInTableCell.set(isAloneInTableCell(this.#host)));
	}
}
