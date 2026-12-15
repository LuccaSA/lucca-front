// Based on Intl number input
// (more info: https://dm4t2.github.io/)

import { computed, Directive, ElementRef, forwardRef, inject, input, Renderer2, signal } from '@angular/core';
import type { ControlValueAccessor } from '@angular/forms';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { NumberFormat } from './number-format';
import { NumberFormatOptions } from './number-format.models';

@Directive({
	selector: 'input[luNumberFormatInput]',
	host: {
		'(focus)': 'focus()',
		'(blur)': 'lostFocus()',
		'(input)': 'input()',
	},
	providers: [
		{
			provide: NG_VALUE_ACCESSOR,
			useExisting: forwardRef(() => NumberFormatDirective),
			multi: true,
		},
	],
})
export class NumberFormatDirective implements ControlValueAccessor {
	readonly #inputElement = inject<ElementRef<HTMLInputElement>>(ElementRef<HTMLInputElement>).nativeElement;
	readonly #renderer = inject(Renderer2);

	readonly #value = signal<number | undefined | null>(null);
	readonly #isFocused = signal<boolean>(false);

	readonly formatOptions = input.required<NumberFormatOptions>();
	readonly #numberFormat = computed(() => {
		return new NumberFormat(this.formatOptions());
	});

	onChange: (_value: number | undefined | null) => void = () => {};

	onTouched: () => void = (): void => {};

	writeValue(value: number | undefined | null): void {
		value = this.#numberFormat().applyRange(value);
		this.#value.set(value);
		this.#inputElement.value = this.#isFocused() ? this.#numberFormat().getFocusFormat(value) : this.#numberFormat().getBlurFormat(value);
	}

	registerOnChange(fn: (_value: number | undefined | null) => void): void {
		this.onChange = fn;
	}

	registerOnTouched(fn: () => void): void {
		this.onTouched = fn;
	}

	setDisabledState(isDisabled: boolean): void {
		this.#renderer.setProperty(this.#inputElement, 'disabled', isDisabled);
	}
	focus(): void {
		this.#isFocused.set(true);
		const focusValue = this.#numberFormat().getFocusFormat(this.#value());
		const { selectionStart, selectionEnd, value } = this.#inputElement;
		// Rewriting the value collapses the selection, even with the same value: skip it when the value does not change
		if (value === focusValue) {
			return;
		}
		// Keyboard focus selects the whole value: select it again once rewritten
		const isValueSelected = value !== '' && selectionStart === 0 && selectionEnd === value.length;
		this.#inputElement.value = focusValue;
		if (isValueSelected) {
			this.#inputElement.select();
		}
	}

	lostFocus(): void {
		this.#isFocused.set(false);
		this.#inputElement.value = this.#numberFormat().getBlurFormat(this.#value());
		this.onTouched();
	}

	input(): void {
		const parsedInput = this.#numberFormat().parse(this.#inputElement.value);

		this.#inputElement.value = parsedInput.cleanInput;

		this.#value.set(parsedInput.value);

		this.onChange?.(parsedInput.value);
	}
}
