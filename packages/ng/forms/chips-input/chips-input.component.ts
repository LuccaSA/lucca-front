import { LiveAnnouncer } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, computed, ElementRef, forwardRef, inject, input, LOCALE_ID, signal, viewChild, viewChildren, ViewEncapsulation } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { ChipComponent } from '@lucca-front/ng/chip';
import { ClearComponent } from '@lucca-front/ng/clear';
import { IntlParamsPipe, intlInputOptions, luBooleanAttribute } from '@lucca-front/ng/core';
import { FormFieldComponent, InputDirective, ɵPresentationDisplayDefaultDirective, ɵPresentationNoValueComponent } from '@lucca-front/ng/form-field';
import { LU_TEXTFIELD_TRANSLATIONS } from '../text-input/text-input.translate';
import { LU_CHIPS_INPUT_TRANSLATIONS } from './chips-input.translate';
import { ChipsInputType } from './chips-input.type';

/**
 * Delimiters of each type of field. Enter always validates the typed text, and so does leaving the field:
 * Tab is not a delimiter, so that it validates and moves the focus at once.
 * - `keys`: typed, they validate the text into a new chip without leaving the field, and are never typed in the text.
 * - `entries`: split a pasted or dropped text into several chips. Line breaks and tabs always do, for a list copied from a document,
 *   or from a column or a row of a spreadsheet.
 *   A free text may contain commas ("3,5", "12, rue de la Paix"): only email addresses are split on them.
 *   A pasted list of addresses with display names keeps only the addresses (see `BRACKETED_ADDRESS`).
 */
const DELIMITERS: Record<ChipsInputType, { keys: readonly string[]; entries: RegExp }> = {
	text: { keys: [], entries: /[\t\r\n]/ },
	email: { keys: [',', ';', ' '], entries: /[,;\s]/ },
};

/**
 * An address between angle brackets, as a mail client copies it after the display name: `Dupont, Marie <marie.dupont@example.com>`.
 * The capturing group keeps the address when the text is split on it.
 */
const BRACKETED_ADDRESS = /<([^<>]*@[^<>]*)>/;

function hasModifier(event: KeyboardEvent): boolean {
	return event.altKey || event.ctrlKey || event.metaKey;
}

/**
 * Field where each typed value becomes a chip. Its value is the list of the chips.
 *
 * With signal forms, the `required` validator accepts an empty list: add `minLength(path, 1)` to require at least one chip,
 * and keep `required(path)` so that the field is marked as required.
 */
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
	/**
	 * Overrides the default labels of the field: the clear button, the delete buttons and the announcements
	 */
	readonly intl = input(...intlInputOptions(LU_TEXTFIELD_TRANSLATIONS, LU_CHIPS_INPUT_TRANSLATIONS));

	readonly inputElementRef = viewChild.required<ElementRef<HTMLInputElement>>('inputElement');

	// Not required: writeValue is first called before the view is created
	protected readonly optionalInputElementRef = viewChild<ElementRef<HTMLInputElement>>('inputElement');

	protected readonly chipItems = viewChildren<ElementRef<HTMLElement>>('chipItem');

	/**
	 * Kind of values entered, which sets the keys validating a chip and the separators of a pasted list.
	 * `text`: Enter only; a pasted list is split on line breaks and tabs. `email`: Enter, comma, semicolon and space; a pasted list is split on them too,
	 * and on line breaks and tabs; when it comes with display names (`Dupont, Marie <marie.dupont@example.com>`), only the addresses are kept.
	 */
	readonly type = input<ChipsInputType>('text');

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
	readonly isChipValid = input<((value: string) => boolean) | null>(null);

	protected readonly values = signal<readonly string[]>([]);

	protected readonly text = signal('');

	// Suffixed with Internal to avoid conflict with NgModel's disabled attribute
	protected readonly disabledInternal = signal(false);

	protected readonly chips = computed(() => {
		const unkillableValues = this.unkillableValues();
		const isChipValid = this.isChipValid();
		return this.values().map((value) => ({
			value,
			unkillable: unkillableValues.includes(value),
			invalid: isChipValid ? !isChipValid(value) : false,
		}));
	});

	readonly #delimiters = computed(() => DELIMITERS[this.type()]);

	readonly #formField = inject(FormFieldComponent, { optional: true });

	/**
	 * The list of chips is named after the field, like the input: a delete button reached with Tab says which field it belongs to
	 */
	protected readonly listLabelledBy = computed(() => this.#formField?.ariaLabelledBy().join(' ') || null);

	protected readonly hasRemovableChips = computed(() => this.chips().some((chip) => !chip.unkillable));

	readonly #listFormat = new Intl.ListFormat(inject(LOCALE_ID));

	// The focus moves away from the removed chip: its removal is announced to screen readers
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

		if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
			// Without text, Enter submits the form, as in any field
			if (text.trim()) {
				event.preventDefault();
				this.#validateText();
			}
			return;
		}

		if (this.#delimiters().keys.includes(event.key) && !event.isComposing) {
			// A delimiter is never typed in the text
			event.preventDefault();
			this.#validateText();
			return;
		}

		// From the start of the text, Backspace and Left move the focus to the last chip that can be removed.
		// A held key does not, so that holding Backspace cannot go on removing chips.
		const toLastChip = event.key === 'Backspace' || (event.key === 'ArrowLeft' && !event.shiftKey);
		if (toLastChip && !event.repeat && !hasModifier(event) && this.#isCaretAtStart()) {
			const lastIndex = this.#removableIndexes().at(-1);
			if (lastIndex !== undefined) {
				event.preventDefault();
				this.#focusChip(lastIndex);
			}
		}
	}

	/**
	 * Keys on the delete button of a chip: Left and Right move between chips, Backspace and Delete remove the chip
	 */
	protected onChipKeydown(event: KeyboardEvent, index: number): void {
		if (hasModifier(event)) {
			return;
		}
		switch (event.key) {
			case 'ArrowLeft':
				event.preventDefault();
				this.#focusChipOrInput(this.#previousRemovableIndex(index) ?? index);
				break;
			case 'ArrowRight':
				event.preventDefault();
				this.#focusChipOrInput(this.#nextRemovableIndex(index), 'start');
				break;
			case 'Backspace':
			case 'Delete':
				event.preventDefault();
				// A held key removes a single chip
				if (!event.repeat) {
					// Backspace goes on towards the start of the list, Delete towards the input
					const target = event.key === 'Backspace' ? (this.#previousRemovableIndex(index) ?? this.#nextRemovableIndex(index)) : this.#nextRemovableIndex(index);
					this.#removeAt(index, target);
				}
				break;
		}
	}

	protected onInput(event: Event): void {
		const text = (event.target as HTMLInputElement).value;
		// During an IME composition, the text is not final yet: it is split once the composition ends
		if (this.#isList(text) && !(event as InputEvent).isComposing) {
			// A typed delimiter never gets here (see onKeydown), nor a pasted one (see onPaste): this text was dropped, and every entry of the list becomes a chip
			this.#addList(this.#splitEntries(text));
			return;
		}
		this.text.set(text);
	}

	protected onPaste(event: ClipboardEvent): void {
		const pasted = event.clipboardData?.getData('text/plain') ?? '';
		// A single-line input drops the line breaks of a pasted text: the list is split before the browser joins its entries
		if (!this.#isList(pasted)) {
			return;
		}
		event.preventDefault();
		const inputElement = this.inputElementRef().nativeElement;
		const text = inputElement.value;
		const start = inputElement.selectionStart ?? text.length;
		const end = inputElement.selectionEnd ?? text.length;
		// Every entry of the list becomes a chip, along with the text around the caret
		this.#addList(this.#splitEntries(text.slice(0, start) + pasted + text.slice(end)));
	}

	protected onInputBlur(event: FocusEvent): void {
		// Tab, a click elsewhere or on the submit button validates the text instead of losing it.
		// Left and Backspace move the focus to a chip without validating it: the text is still there when the focus comes back.
		const target = event.relatedTarget as Element | null;
		if (!target?.closest('.chipsField-list')) {
			this.#commitText();
		}
	}

	protected onFocusout(event: FocusEvent): void {
		// Moving the focus to a chip or to the clear button does not leave the field
		const field = event.currentTarget as HTMLElement;
		if (!field.contains(event.relatedTarget as Node | null)) {
			// The text may have been kept while the focus was on a chip
			this.#commitText();
			this.#onTouched();
		}
	}

	protected onKill(index: number): void {
		this.#removeAt(index);
	}

	protected clearValues(): void {
		const values = this.values().filter((value) => this.unkillableValues().includes(value));
		const removed = this.values().filter((value) => !values.includes(value));
		this.#updateValues(values);
		this.focusInput();
		// The focus goes back to the input, which says nothing about the chips that are gone
		if (removed.length === 1) {
			this.#announce(this.intl().chipDeleted, { value: removed[0] });
		} else if (removed.length > 1) {
			this.#announce(this.intl().chipsDeleted, { count: removed.length });
		}
	}

	/**
	 * Removes a chip, after moving the focus to the chip of index `focusIndex` (the input without it).
	 * The focus moves first: a removed element that has the focus leaves it nowhere, and does not always fire focusout.
	 */
	#removeAt(index: number, focusIndex?: number): void {
		const chip = this.chips()[index];
		if (!chip || chip.unkillable || this.disabledInternal()) {
			return;
		}
		this.#focusChipOrInput(focusIndex);
		this.#updateValues(this.values().filter((_, i) => i !== index));
		this.#announce(this.intl().chipDeleted, { value: chip.value });
	}

	#removableIndexes(): number[] {
		return this.chips().flatMap((chip, index) => (chip.unkillable ? [] : [index]));
	}

	#previousRemovableIndex(index: number): number | undefined {
		return this.#removableIndexes()
			.filter((i) => i < index)
			.at(-1);
	}

	#nextRemovableIndex(index: number): number | undefined {
		return this.#removableIndexes().find((i) => i > index);
	}

	#focusChip(index: number): void {
		this.chipItems()[index]?.nativeElement.querySelector<HTMLElement>('.chip-kill')?.focus();
	}

	/**
	 * Focuses the delete button of a chip, or the input when there is no chip to focus
	 */
	#focusChipOrInput(index: number | undefined, caret: 'start' | 'end' = 'end'): void {
		if (index !== undefined) {
			this.#focusChip(index);
			return;
		}
		const inputElement = this.inputElementRef().nativeElement;
		inputElement.focus();
		const position = caret === 'start' ? 0 : inputElement.value.length;
		inputElement.setSelectionRange(position, position);
	}

	#isCaretAtStart(): boolean {
		const inputElement = this.inputElementRef().nativeElement;
		return inputElement.selectionStart === 0 && inputElement.selectionEnd === 0;
	}

	#announce(label: string, params: Record<string, string | number>): void {
		void this.#announcer.announce(this.#intlParams.transform(label, params), 'polite');
	}

	/**
	 * Enter or a delimiter validates the text. A value already in the list stays in the input instead of disappearing
	 * without becoming a chip, so that the user sees it was not added.
	 */
	#validateText(): void {
		const value = this.text().trim();
		if (value && this.values().includes(value)) {
			this.#announce(this.intl().chipAlreadyAdded, { value });
			return;
		}
		this.#commitText();
	}

	#commitText(): void {
		if (this.text().trim()) {
			this.#addValues([this.text()]);
		}
		this.#setText('');
	}

	#isList(text: string): boolean {
		return this.#delimiters().entries.test(text) || (this.type() === 'email' && BRACKETED_ADDRESS.test(text));
	}

	#splitEntries(text: string): string[] {
		const entries = this.#delimiters().entries;
		if (this.type() !== 'email' || !BRACKETED_ADDRESS.test(text)) {
			return text.split(entries);
		}
		// A list copied from a mail client puts a display name before each address, which may contain commas and spaces:
		// only the addresses are kept, the ones between angle brackets and the bare ones in between, which hold an @
		return text.split(BRACKETED_ADDRESS).flatMap((part, index) =>
			index % 2 === 1
				? [part]
				: part
						.replace(/"[^"]*"/g, '')
						.split(entries)
						.filter((entry) => entry.includes('@')),
		);
	}

	/**
	 * A pasted or dropped list. Like a typed value, a single value already in the list stays in the input, so that the user sees it was not added.
	 * Otherwise the values already in the list are left out, and the announcement counts them.
	 */
	#addList(texts: string[]): void {
		const values = this.values();
		const entries = [...new Set(texts.map((text) => text.trim()).filter((value) => value !== ''))];
		const added = entries.filter((value) => !values.includes(value));
		const duplicates = entries.filter((value) => values.includes(value));
		if (added.length > 0) {
			this.#updateValues([...values, ...added]);
		}
		this.#setText(added.length === 0 && duplicates.length === 1 ? duplicates[0] : '');
		const intl = this.intl();
		if (added.length === 0) {
			if (duplicates.length === 1) {
				this.#announce(intl.chipAlreadyAdded, { value: duplicates[0] });
			} else if (duplicates.length > 1) {
				this.#announce(intl.chipsAlreadyAdded, { count: duplicates.length });
			}
			return;
		}
		this.#announceAdded(added, duplicates.length);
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
		const added = values.slice(this.values().length);
		if (added.length > 0) {
			this.#updateValues(values);
			this.#announceAdded(added);
		}
	}

	/**
	 * The text disappears from the input once it becomes a chip: the new chips are announced, along with the invalid ones
	 */
	#announceAdded(added: string[], duplicateCount = 0): void {
		const isChipValid = this.isChipValid();
		const invalidCount = isChipValid ? added.filter((value) => !isChipValid(value)).length : 0;
		const intl = this.intl();
		const label =
			added.length === 1
				? this.#intlParams.transform(invalidCount ? intl.chipAddedInvalid : intl.chipAdded, { value: added[0] })
				: this.#intlParams.transform(invalidCount ? intl.chipsAddedInvalid : intl.chipsAdded, { count: added.length, invalidCount });
		const duplicates = duplicateCount ? this.#intlParams.transform(intl.chipsAlreadyAdded, { count: duplicateCount }) : '';
		void this.#announcer.announce(duplicates ? `${label}, ${duplicates}` : label, 'polite');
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
