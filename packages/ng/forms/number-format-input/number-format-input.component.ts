import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, input, LOCALE_ID, model, output, viewChild, ViewEncapsulation } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { FormValueControl } from '@angular/forms/signals';
import { ClearComponent } from '@lucca-front/ng/clear';
import { intlInputOptions, luBooleanAttribute, luNullableNumberAttribute, luOptionalNumberAttribute } from '@lucca-front/ng/core';
import { FormFieldWidth, InputDirective, ɵPresentationDisplayDefaultDirective, ɵPresentationNoValueComponent } from '@lucca-front/ng/form-field';
import { NumberFormat, NumberFormatCurrencyDisplay, NumberFormatDirective, NumberFormatOptions, NumberFormatStyle, NumberFormatUnit, NumberFormatUnitDisplay } from '@lucca-front/ng/number-format';
import { FormFieldIdDirective } from '../form-field-id.directive';
import { TextInputAddon } from '../text-input/text-input-addon';
import { LU_NUMBERFORMATFIELD_TRANSLATIONS } from './number-format-input.translate';

@Component({
	selector: 'lu-number-format-input',
	imports: [InputDirective, ReactiveFormsModule, FormFieldIdDirective, NumberFormatDirective, NgTemplateOutlet, ClearComponent, ɵPresentationDisplayDefaultDirective, ɵPresentationNoValueComponent],
	templateUrl: './number-format-input.component.html',
	encapsulation: ViewEncapsulation.None,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NumberFormatInputComponent implements FormValueControl<number | null> {
	#locale = inject(LOCALE_ID);

	readonly value = model<number | null>(null);

	readonly disabled = input(false, { transform: luBooleanAttribute });

	readonly touch = output<void>();

	protected readonly formControl = new FormControl<number | null>(null);

	constructor() {
		effect(() => this.formControl.setValue(this.value(), { emitEvent: false }));
		this.formControl.valueChanges.pipe(takeUntilDestroyed()).subscribe((v) => this.value.set(v ?? null));
		effect(() => (this.disabled() ? this.formControl.disable({ emitEvent: false }) : this.formControl.enable({ emitEvent: false })));
	}

	readonly formatStyle = input<NumberFormatStyle>('decimal');

	readonly useAutoPrefixSuffix = input(false, { transform: luBooleanAttribute });

	readonly prefix = input<TextInputAddon | undefined>(undefined);

	readonly suffix = input<TextInputAddon | undefined>(undefined);

	readonly currency = input<string | undefined>(undefined);

	readonly currencyDisplay = input<NumberFormatCurrencyDisplay | undefined>(undefined);

	readonly unit = input<NumberFormatUnit | undefined>(undefined);

	readonly unitDisplay = input<NumberFormatUnitDisplay | undefined>(undefined);

	readonly min = input(undefined, { transform: luOptionalNumberAttribute });

	readonly max = input(undefined, { transform: luOptionalNumberAttribute });

	/**
	 * Minimum fraction digits, overriding the default of the format style (and of the currency)
	 */
	readonly minimumFractionDigits = input(undefined, { transform: luOptionalNumberAttribute });

	/**
	 * Maximum fraction digits, displayed and kept while typing, overriding the default of the format style (and of the currency)
	 */
	readonly maximumFractionDigits = input(undefined, { transform: luOptionalNumberAttribute });

	readonly placeholder = input<string>('');

	readonly hasClearer = input(false, { transform: luBooleanAttribute });

	readonly valueAlignRight = input(false, { transform: luBooleanAttribute });

	/**
	 * Width of the input itself, using the same scale as the form field width
	 */
	readonly width = input(null, { transform: luNullableNumberAttribute<FormFieldWidth> });

	protected readonly widthClass = computed(() => (this.width() ? `mod-width${this.width()}` : null));

	readonly inputElementRef = viewChild<ElementRef<HTMLInputElement>>('inputElement');

	readonly #numberFormat = computed(() => new NumberFormat(this.formatOptions()));
	readonly prefixAddon = computed(() => {
		if (this.useAutoPrefixSuffix() === false) {
			return this.prefix();
		}
		const content = this.#numberFormat().getPrefix(this.value());
		if (content == null || content.trim() === '') {
			return undefined;
		}
		return {
			content,
			ariaLabel: content,
		};
	});
	readonly suffixAddon = computed(() => {
		if (this.useAutoPrefixSuffix() === false) {
			return this.suffix();
		}
		const content = this.#numberFormat().getSuffix(this.value());
		if (content == null || content.trim() === '') {
			return undefined;
		}
		return {
			content,
			ariaLabel: content,
		};
	});

	readonly formatOptions = computed(
		() =>
			({
				locale: this.#locale,
				style: this.formatStyle(),
				min: this.min(),
				max: this.max(),
				currency: this.currency(),
				currencyDisplay: this.currencyDisplay(),
				unit: this.unit(),
				unitDisplay: this.unitDisplay(),
				minimumFractionDigits: this.minimumFractionDigits(),
				maximumFractionDigits: this.maximumFractionDigits(),
			}) satisfies NumberFormatOptions,
	);

	readonly formattedValue = computed(() => this.#numberFormat().getBlurFormat(this.value()));

	readonly intl = input(...intlInputOptions(LU_NUMBERFORMATFIELD_TRANSLATIONS));

	clearValue(): void {
		this.value.set(null);
		this.inputElementRef()?.nativeElement.focus();
	}
}
