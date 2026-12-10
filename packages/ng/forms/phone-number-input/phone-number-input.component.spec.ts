import { ChangeDetectionStrategy, Component, input, LOCALE_ID, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';
import { vi } from 'vitest';
import { PhoneNumberInputComponent } from './phone-number-input.component';
import { PhoneNumberInputAutocomplete } from './phone-number-input.type';
import { CountryCode } from './types';
import { PhoneNumberValidationError, validPhoneNumber } from './validators';

@Component({
	selector: 'lu-phone-number-input-host',
	imports: [ReactiveFormsModule, PhoneNumberInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: ` <lu-phone-number-input [formControl]="formControl" [country]="country()" [autocomplete]="autocomplete()" (countryChange)="countryChange($event)" /> `,
})
class PhoneNumberInputHostComponent {
	readonly country = input<CountryCode>();
	readonly autocomplete = input<PhoneNumberInputAutocomplete>();

	formControl = new FormControl<string | null>('+33612345678');
	countryChange = vi.fn();

	readonly phoneNumberInput = viewChild.required(PhoneNumberInputComponent);
}

describe(PhoneNumberInputComponent.name, () => {
	let fixture: ComponentFixture<PhoneNumberInputHostComponent>;
	let host: PhoneNumberInputHostComponent;

	function getNumberInput(): HTMLInputElement {
		return (fixture.nativeElement as HTMLElement).querySelector('input#phoneNumberFieldsetTextfieldInput')!;
	}

	function type(text: string): void {
		const numberInput = getNumberInput();
		numberInput.value = text;
		numberInput.dispatchEvent(new Event('input'));
		fixture.detectChanges();
	}

	async function getDisplayedNumber(): Promise<string> {
		fixture.detectChanges();
		await fixture.whenStable();
		return getNumberInput().value;
	}

	describe('value', () => {
		beforeEach(() => {
			TestBed.configureTestingModule({
				imports: [PhoneNumberInputHostComponent],
			});

			fixture = TestBed.createComponent(PhoneNumberInputHostComponent);
			host = fixture.componentInstance;
			fixture.detectChanges();
		});

		it('should update the control when a number is typed', () => {
			// Act
			host.phoneNumberInput().updateNumber('0698765432');
			fixture.detectChanges();

			// Assert
			expect(host.formControl.value).toBe('+33698765432');
		});

		it('should empty the control when the number is erased', () => {
			// Act
			host.phoneNumberInput().updateNumber('');
			fixture.detectChanges();

			// Assert
			expect(host.formControl.value).toBe('');
		});

		it('should display the national format and deduce the country from an E.164 value', async () => {
			// Assert
			expect(await getDisplayedNumber()).toBe('06 12 34 56 78');
			expect(host.phoneNumberInput().countryCode()).toBe('FR');
		});

		it('should display a national value written programmatically in the national format, without rewriting it', async () => {
			// Arrange
			fixture.componentRef.setInput('country', 'FR');
			fixture.detectChanges();

			// Act
			host.formControl.setValue('0698765432');

			// Assert
			expect(await getDisplayedNumber()).toBe('06 98 76 54 32');
			expect(host.formControl.value).toBe('0698765432');
		});

		it('should not validate the typed number on its own', () => {
			// Act
			type('+3361');

			// Assert
			expect(host.formControl.value).toBe('+3361');
			expect(host.formControl.errors).toBeNull();
		});

		it('should not throw on an unparsable value', () => {
			// Act
			expect(() => host.formControl.setValue('abc')).not.toThrow();
			expect(() => type('abc')).not.toThrow();

			// Assert
			expect(host.formControl.value).toBe('abc');
		});

		it('should switch country and emit countryChange when an international number of another country is typed', () => {
			// Act
			type('+4915123456789');

			// Assert
			expect(host.formControl.value).toBe('+4915123456789');
			expect(host.phoneNumberInput().countryCode()).toBe('DE');
			expect(host.countryChange).toHaveBeenCalledExactlyOnceWith('DE');
		});

		it('should re-emit the number with the new prefix when the country is changed', () => {
			// Arrange
			type('0470123456');

			// Act
			host.phoneNumberInput().updatePrefix({ country: 'BE', prefix: '32', name: 'Belgium' });
			fixture.detectChanges();

			// Assert
			expect(host.formControl.value).toBe('+32470123456');
			expect(host.formControl.touched).toBe(true);
			expect(host.countryChange).toHaveBeenCalledExactlyOnceWith('BE');
		});

		it('should format the number on blur and mark the control as touched', async () => {
			// Arrange
			type('0612');

			// Act
			getNumberInput().dispatchEvent(new Event('blur'));

			// Assert
			expect(await getDisplayedNumber()).toBe('06 12');
			expect(host.formControl.touched).toBe(true);
		});

		it.each([
			{ autocomplete: undefined, countryCode: null, number: null },
			{ autocomplete: 'tel', countryCode: 'tel-country-code', number: 'tel-national' },
			{ autocomplete: 'off', countryCode: 'off', number: 'off' },
		] as const)('should set the autocomplete tokens for autocomplete=$autocomplete', ({ autocomplete, countryCode, number }) => {
			// Act
			fixture.componentRef.setInput('autocomplete', autocomplete);
			fixture.detectChanges();

			// Assert
			const select = (fixture.nativeElement as HTMLElement).querySelector('lu-simple-select input');
			expect(select?.getAttribute('autocomplete')).toBe(countryCode);
			expect(getNumberInput().getAttribute('autocomplete')).toBe(number);
		});
	});

	describe('countries', () => {
		beforeEach(() => {
			TestBed.configureTestingModule({
				imports: [PhoneNumberInputHostComponent],
				providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
			});

			fixture = TestBed.createComponent(PhoneNumberInputHostComponent);
			host = fixture.componentInstance;
			fixture.detectChanges();
		});

		it('should sort countries by their translated name', () => {
			// Act
			const names = host
				.phoneNumberInput()
				.prefixEntries.map((entry) => entry.name)
				.filter((name) => ['Afrique du Sud', 'Albanie', 'Algérie', 'Allemagne'].includes(name!));

			// Assert
			expect(names).toEqual(['Afrique du Sud', 'Albanie', 'Algérie', 'Allemagne']);
		});
	});
});

@Component({
	selector: 'lu-phone-number-input-signal-host',
	imports: [FormField, PhoneNumberInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: ` <lu-phone-number-input [formField]="phoneForm" /> `,
})
class PhoneNumberInputSignalHostComponent {
	readonly phone = signal('+33612345678');

	readonly phoneForm = form(this.phone, (path) => validPhoneNumber(path));
}

describe(`${PhoneNumberInputComponent.name} with signal forms`, () => {
	let fixture: ComponentFixture<PhoneNumberInputSignalHostComponent>;
	let host: PhoneNumberInputSignalHostComponent;

	function errors(): { kind: string; reason?: string }[] {
		return host
			.phoneForm()
			.errors()
			.map((error) => ({ kind: error.kind, reason: (error as Partial<PhoneNumberValidationError>).reason }));
	}

	beforeEach(async () => {
		TestBed.configureTestingModule({ imports: [PhoneNumberInputSignalHostComponent], providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }] });
		fixture = TestBed.createComponent(PhoneNumberInputSignalHostComponent);
		host = fixture.componentInstance;
		fixture.detectChanges();
		await fixture.whenStable();
	});

	it('should report a single phoneNumber error for an invalid typed number', async () => {
		// Assert
		expect(errors()).toEqual([]);

		// Act
		const numberInput = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('input#phoneNumberFieldsetTextfieldInput')!;
		numberInput.value = '06';
		numberInput.dispatchEvent(new Event('input'));
		fixture.detectChanges();
		await fixture.whenStable();

		// Assert
		expect(errors()).toEqual([{ kind: 'phoneNumber', reason: 'TOO_SHORT' }]);
	});

	it('should report a phoneNumber error for an invalid number set by code', () => {
		// Act
		host.phone.set('+336');

		// Assert
		expect(errors()).toEqual([{ kind: 'phoneNumber', reason: 'TOO_SHORT' }]);
	});
});
