import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, LOCALE_ID, model, output, signal, untracked, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { transformedValue, type FormValueControl } from '@angular/forms/signals';
import { CDN_URL, luBooleanAttribute } from '@lucca-front/ng/core';
import { LuDisplayerDirective, LuOptionDirective } from '@lucca-front/ng/core-select';
import { InputDirective, ɵPresentationDisplayDefaultDirective, ɵPresentationNoValueComponent } from '@lucca-front/ng/form-field';
import { LuSimpleSelectInputComponent } from '@lucca-front/ng/simple-select';
import { type CountryCallingCode, formatIncompletePhoneNumber, getCountries, getCountryCallingCode, getExampleNumber, parsePhoneNumber } from 'libphonenumber-js';
import examples from 'libphonenumber-js/mobile/examples';
import { PhoneNumberInputAutocomplete } from './phone-number-input.type';
import { CountryCode } from './types';

interface PrefixEntry {
	country: CountryCode;
	prefix: CountryCallingCode;
	name: string | undefined;
}

type ParsePhoneNumberResult = {
	number: string;
	country?: CountryCode;
	nationalNumber?: string;
	isValid: boolean;
};

function tryParsePhoneNumber(phoneNumber: string, countryCode?: CountryCode): ParsePhoneNumberResult {
	try {
		const parsedNumber = parsePhoneNumber(phoneNumber, countryCode);
		return {
			country: parsedNumber.country,
			number: parsedNumber.number,
			nationalNumber: parsedNumber.formatNational(),
			isValid: parsedNumber.isValid(),
		};
	} catch {
		return {
			number: phoneNumber,
			nationalNumber: phoneNumber,
			isValid: false,
		};
	}
}

@Component({
	selector: 'lu-phone-number-input',
	imports: [LuSimpleSelectInputComponent, FormsModule, LuDisplayerDirective, LuOptionDirective, InputDirective, ɵPresentationDisplayDefaultDirective, ɵPresentationNoValueComponent],
	templateUrl: './phone-number-input.component.html',
	styleUrl: './phone-number-input.component.scss',
	encapsulation: ViewEncapsulation.None,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PhoneNumberInputComponent implements FormValueControl<string> {
	protected readonly cdnUrl = CDN_URL;

	#locale = inject(LOCALE_ID);

	readonly label = input<string>();

	readonly autocomplete = input<PhoneNumberInputAutocomplete>();

	/**
	 * Which countries should be shown? Defaults to empty array which means all of them.
	 *
	 * You can use CountryCode to make sure it's properly typed on your end, string is also accepted
	 */
	readonly allowedCountries = input<ReadonlyArray<CountryCode | string>>([]);

	readonly noAutoPlaceholder = input(false, { transform: luBooleanAttribute });

	readonly defaultCountryCode = input<CountryCode>(undefined, { alias: 'country' });

	readonly countryChange = output<CountryCode>();

	readonly value = model<string>('');

	readonly disabled = input(false, { transform: luBooleanAttribute });

	readonly touch = output<void>();

	#displayNames = new Intl.DisplayNames(this.#locale, { type: 'region' });

	prefixEntries = getCountries()
		.map((country) => ({
			country,
			prefix: getCountryCallingCode(country),
			name: this.#displayNames.of(country),
		}))
		.sort((a, b) => (a.name && b.name ? a.name.localeCompare(b.name) : 0));

	readonly #prefixEntries = computed(() => {
		const whitelist = this.allowedCountries();
		if (whitelist.length === 0) {
			return this.prefixEntries;
		}
		return this.prefixEntries.filter((e) => whitelist.includes(e.country));
	});

	readonly query = signal('');

	protected readonly prefixesDisplay = computed(() => {
		const query = this.query();
		if (query === '') {
			return this.#prefixEntries();
		}
		return this.#prefixEntries().filter((entry) => {
			return entry.country.toLowerCase().includes(query.toLowerCase()) || `+${entry.prefix}`.includes(query) || entry.name?.toLowerCase().includes(query.toLowerCase());
		});
	});

	readonly countryCodeSelected = linkedSignal<string, CountryCode | undefined>({
		source: this.value,
		computation: (value, previous) => {
			if (!value) {
				return previous?.value;
			}
			return tryParsePhoneNumber(value, previous?.value ?? untracked(() => this.defaultCountryCode())).country ?? previous?.value;
		},
	});

	readonly countryCode = computed(() => this.countryCodeSelected() ?? this.defaultCountryCode());

	readonly placeholder = computed(() => {
		const countryCode = this.countryCode();
		const exampleNumber = this.noAutoPlaceholder() === false && countryCode ? getExampleNumber(countryCode, examples) : undefined;
		return exampleNumber?.formatNational() ?? '';
	});

	readonly displayedNumber = transformedValue(this.value, {
		parse: (rawValue: string) => {
			if (!rawValue) {
				return { value: '' };
			}
			// The validity of the number is not checked here, it is up to the `validPhoneNumber` validator of the schema.
			const { number } = tryParsePhoneNumber(
				rawValue,
				untracked(() => this.countryCode()),
			);
			return { value: number };
		},
		format: (value) =>
			value
				? (tryParsePhoneNumber(
						value,
						untracked(() => this.countryCode()),
					).nationalNumber ?? value)
				: '',
	});

	readonly prefixEntry = computed(() => this.#prefixEntries().find((p) => p.country === this.countryCode()) ?? null);

	protected getPrefixKey = (prefix: PrefixEntry) => prefix?.country;

	protected prefixComparator = (a: PrefixEntry, b: PrefixEntry) => this.getPrefixKey(a) === this.getPrefixKey(b);

	updatePrefix(prefixEntry: PrefixEntry | null) {
		if (!prefixEntry) {
			return;
		}
		this.countryCodeSelected.set(prefixEntry.country);
		this.countryChange.emit(prefixEntry.country);
		this.touch.emit();
		this.formatNationalNumber();
	}

	updateNumber(number: string) {
		const previousCountry = untracked(() => this.countryCodeSelected());
		this.displayedNumber.set(number);
		const country = this.countryCodeSelected();
		if (country && country !== previousCountry) {
			this.countryChange.emit(country);
		}
	}

	formatNationalNumber(): void {
		const countryCode = untracked(() => this.countryCode());
		const displayedNumber = this.displayedNumber();

		if (displayedNumber) {
			const { isValid, nationalNumber } = tryParsePhoneNumber(displayedNumber, countryCode);
			if (isValid && nationalNumber) {
				this.displayedNumber.set(nationalNumber);
			} else if (countryCode) {
				this.displayedNumber.set(formatIncompletePhoneNumber(displayedNumber, countryCode));
			}
		}
	}
}
