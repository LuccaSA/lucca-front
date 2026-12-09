import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, ElementRef, input, model, output, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FormValueControl } from '@angular/forms/signals';
import { LuccaIcon } from '@lucca-front/icons';
import { ButtonComponent } from '@lucca-front/ng/button';
import { ClearComponent } from '@lucca-front/ng/clear';
import { intlInputOptions, isNotNil, luBooleanAttribute, luNullableNumberAttribute, luNumberAttribute, PortalDirective } from '@lucca-front/ng/core';
import { FormFieldWidth, InputDirective, ɵPresentationDisplayDefaultDirective, ɵPresentationNoValueComponent } from '@lucca-front/ng/form-field';
import { IconComponent } from '@lucca-front/ng/icon';
import { NgxMaskDirective, provideNgxMask } from 'ngx-mask';
import { FormFieldIdDirective } from '../form-field-id.directive';
import { TextInputAddon } from './text-input-addon';
import { LU_TEXTFIELD_TRANSLATIONS } from './text-input.translate';

type TextFieldType = 'text' | 'email' | 'password' | 'url';

@Component({
	selector: 'lu-text-input',
	imports: [
		InputDirective,
		ButtonComponent,
		IconComponent,
		FormsModule,
		FormFieldIdDirective,
		NgTemplateOutlet,
		NgxMaskDirective,
		ClearComponent,
		ɵPresentationNoValueComponent,
		ɵPresentationDisplayDefaultDirective,
		PortalDirective,
	],
	templateUrl: './text-input.component.html',
	encapsulation: ViewEncapsulation.None,
	changeDetection: ChangeDetectionStrategy.OnPush,
	providers: [provideNgxMask()],
})
export class TextInputComponent implements FormValueControl<string> {
	readonly intl = input(...intlInputOptions(LU_TEXTFIELD_TRANSLATIONS));

	readonly value = model<string>('');

	readonly disabled = input(false, { transform: luBooleanAttribute });

	readonly required = input(false, { transform: luBooleanAttribute });

	readonly touch = output<void>();

	readonly inputElementRef = viewChild.required<ElementRef<HTMLInputElement>>('inputElement');

	readonly mask = input<string | null>(null);

	readonly placeholder = input<string>('');

	readonly autocomplete = input<AutoFill>('off');

	readonly hasClearer = input(false, { transform: luBooleanAttribute });

	readonly hasSearchIcon = input(false, { transform: luBooleanAttribute });

	readonly valueAlignRight = input(false, { transform: luBooleanAttribute });

	readonly prefix = input<TextInputAddon>();

	readonly suffix = input<TextInputAddon>();

	readonly minlength = input<number>(0, { transform: luNumberAttribute });
	readonly maxlength = input<number>(0, { transform: luNumberAttribute });

	/**
	 * Search icon to use for when `hasSearchIcon` is true, defaults to 'searchMagnifyingGlass'
	 */
	readonly searchIcon = input<LuccaIcon>('searchMagnifyingGlass');

	readonly type = input<TextFieldType>('text');

	/**
	 * Width of the input itself, using the same scale as the form field width
	 */
	readonly width = input(null, { transform: luNullableNumberAttribute<FormFieldWidth> });

	// eslint-disable-next-line @angular-eslint/no-output-native
	readonly blur = output<FocusEvent>();

	protected readonly showPassword = signal<boolean>(false);

	protected readonly typeRef = computed(() => (this.showPassword() ? 'text' : this.type()));

	protected readonly hasTogglePasswordVisibilityIcon = computed(() => this.type() === 'password');

	protected readonly widthClass = computed(() => (this.width() ? `mod-width${this.width()}` : null));

	protected hasValue(): boolean {
		const value: unknown = this.value();
		return isNotNil(value) && value !== '';
	}

	clearValue(): void {
		this.value.set('');
		this.inputElementRef().nativeElement.focus();
	}

	togglePasswordVisibility() {
		const _showPassword = this.showPassword();
		this.showPassword.set(!_showPassword);
	}
}
