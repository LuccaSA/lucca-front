import { LiveAnnouncer } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, computed, ElementRef, forwardRef, inject, input, LOCALE_ID, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { ChipComponent } from '@lucca-front/ng/chip';
import { ClearComponent } from '@lucca-front/ng/clear';
import { IntlParamsPipe, intlInputOptions, luBooleanAttribute } from '@lucca-front/ng/core';
import { InputDirective, ɵPresentationDisplayDefaultDirective, ɵPresentationNoValueComponent } from '@lucca-front/ng/form-field';
import { LU_TEXTFIELD_TRANSLATIONS } from '../text-input/text-input.translate';
import { LU_CHIPS_INPUT_TRANSLATIONS } from './chips-input.translate';

/**
 * Keys validating the text typed in the field into a new chip without leaving it.
 * Tab is not one of them: leaving the field validates the text, so Tab validates and moves the focus at once.
 */
const VALIDATION_KEYS = ['Enter', ','];

/**
 * Separator splitting a pasted text into several chips.
 */
const SEPARATOR = ',';

@Component({
	selector: 'lu-chips-input',
	imports: [ChipComponent, ClearComponent, InputDirective, IntlParamsPipe, ɵPresentationDisplayDefaultDirective, ɵPresentationNoValueComponent],
	templateUrl: './chips-input.component.html',
	styleUrl: './chips-input.component.scss',
	providers: [
		{
			provide: NG_VALUE_ACCESSOR,
			useExisting: forwardRef(() => ChipsInputComponent),
			multi: true,
		},
	],
	encapsulation: ViewEncapsulation.None,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChipsInputComponent implements ControlValueAccessor {
	readonly intl = input(...intlInputOptions(LU_TEXTFIELD_TRANSLATIONS, LU_CHIPS_INPUT_TRANSLATIONS));

	readonly inputElementRef = viewChild.required<ElementRef<HTMLInputElement>>('inputElement');

	// Not required: writeValue is first called before the view is created
	protected readonly optionalInputElementRef = viewChild<ElementRef<HTMLInputElement>>('inputElement');

	/**
	 * Placeholder of the text input, displayed while nothing is typed
	 */
	readonly placeholder = input<string>('');

	/**
	 * Displays a button removing every removable chip at once
	 */
	readonly hasClearer = input(false, { transform: luBooleanAttribute });

	/**
	 * Values displayed as chips that cannot be removed, for data filled automatically from a setting.
	 * They must be part of the control value to be displayed.
	 */
	readonly unkillableValues = input<readonly string[]>([]);

	/**
	 * Tells whether a value has the expected format (an email address, for example).
	 * A value it rejects is still added, as a chip in error state: it is up to the form to ignore or reject it on submit.
	 */
	readonly chipValidator = input<((value: string) => boolean) | null>(null);

	protected readonly values = signal<readonly string[]>([]);

	protected readonly text = signal('');

	// Suffixed with Internal to avoid conflict with NgModel's disabled attribute
	protected readonly disabledInternal = signal(false);

	/**
	 * Index of the chip selected by a first Backspace in the empty field, removed by the next one
	 */
	protected readonly selectedIndex = signal<number | null>(null);

	protected readonly chips = computed(() => {
		const unkillableValues = this.unkillableValues();
		const chipValidator = this.chipValidator();
		return this.values().map((value) => ({
			value,
			unkillable: unkillableValues.includes(value),
			invalid: chipValidator ? !chipValidator(value) : false,
		}));
	});

	protected readonly hasRemovableChips = computed(() => this.chips().some((chip) => !chip.unkillable));

	readonly #listFormat = new Intl.ListFormat(inject(LOCALE_ID));

	// The focus stays in the text input: selecting and removing a chip is announced to screen readers
	readonly #announcer = inject(LiveAnnouncer);

	readonly #intlParams = new IntlParamsPipe();

	/**
	 * Values displayed in presentation mode, as a list formatted for the current locale
	 */
	protected readonly formattedValues = computed(() => this.#listFormat.format(this.values()));

	#onChange: (value: string[]) => void = () => {};

	#onTouched: () => void = () => {};

	writeValue(value: readonly string[] | null | undefined): void {
		this.values.set(value ?? []);
		this.selectedIndex.set(null);
		// A reset also drops the text typed but not added yet, so that it cannot come back with the next Enter
		this.#setText('');
	}

	registerOnChange(fn: (value: string[]) => void): void {
		this.#onChange = fn;
	}

	registerOnTouched(fn: () => void): void {
		this.#onTouched = fn;
	}

	setDisabledState(isDisabled: boolean): void {
		this.disabledInternal.set(isDisabled);
	}

	focusInput(): void {
		this.inputElementRef().nativeElement.focus();
	}

	protected onKeydown(event: KeyboardEvent): void {
		const text = this.text();

		if (VALIDATION_KEYS.includes(event.key) && !event.shiftKey && !event.isComposing) {
			// Without text, Enter submits the form, as in any field
			if (text.trim() || event.key === SEPARATOR) {
				event.preventDefault();
				this.#commitText();
			}
			return;
		}

		if (event.key === 'Backspace' && text === '') {
			// A held key only selects a chip, so that it cannot remove several chips at once
			if (!event.repeat) {
				this.#handleBackspace();
			}
			return;
		}

		this.selectedIndex.set(null);
	}

	protected onInput(event: Event): void {
		const text = (event.target as HTMLInputElement).value;
		// During an IME composition, the text is not final yet: it is split once the composition ends
		if (text.includes(SEPARATOR) && !(event as InputEvent).isComposing) {
			// A typed comma never gets here (see onKeydown): this text was pasted, and every entry of the list becomes a chip
			this.#addValues(text.split(SEPARATOR));
			this.#setText('');
			return;
		}
		this.text.set(text);
	}

	protected onInputBlur(): void {
		// Tab, a click elsewhere or on the submit button validates the text instead of losing it
		this.#commitText();
	}

	protected onFocusout(event: FocusEvent): void {
		// Moving the focus to a chip or to the clear button does not leave the field
		const field = event.currentTarget as HTMLElement;
		if (!field.contains(event.relatedTarget as Node | null)) {
			this.#onTouched();
		}
	}

	protected removeAt(index: number): void {
		const chip = this.chips()[index];
		if (!chip || chip.unkillable || this.disabledInternal()) {
			return;
		}
		this.selectedIndex.set(null);
		this.#updateValues(this.values().filter((_, i) => i !== index));
		this.focusInput();
		this.#announce(this.intl().chipDeleted, chip.value);
	}

	protected clearValues(): void {
		this.selectedIndex.set(null);
		this.#updateValues(this.values().filter((value) => this.unkillableValues().includes(value)));
		this.focusInput();
	}

	#handleBackspace(): void {
		const selectedIndex = this.selectedIndex();
		if (selectedIndex !== null) {
			this.removeAt(selectedIndex);
			return;
		}
		const chips = this.chips();
		for (let index = chips.length - 1; index >= 0; index--) {
			if (!chips[index].unkillable) {
				this.selectedIndex.set(index);
				this.#announce(this.intl().chipSelected, chips[index].value);
				return;
			}
		}
	}

	#announce(label: string, value: string): void {
		void this.#announcer.announce(this.#intlParams.transform(label, { value }), 'polite');
	}

	#commitText(): void {
		this.selectedIndex.set(null);
		if (this.text().trim()) {
			this.#addValues([this.text()]);
		}
		this.#setText('');
	}

	#addValues(texts: string[]): void {
		const values = [...this.values()];
		texts
			.map((text) => text.trim())
			.filter((value) => value !== '')
			.forEach((value) => {
				if (!values.includes(value)) {
					values.push(value);
				}
			});
		if (values.length !== this.values().length) {
			this.#updateValues(values);
		}
	}

	#updateValues(values: string[]): void {
		this.values.set(values);
		this.#onChange(values);
	}

	#setText(text: string): void {
		this.text.set(text);
		const inputElement = this.optionalInputElementRef()?.nativeElement;
		if (inputElement) {
			inputElement.value = text;
		}
	}
}
