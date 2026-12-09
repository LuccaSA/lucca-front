import { AbstractControl } from '@angular/forms';
import { PathKind, SchemaPath, SchemaPathRules, validate } from '@angular/forms/signals';
import { validatePhoneNumberLength, isValidPhoneNumber, CountryCode } from 'libphonenumber-js';

export class PhoneNumberValidators {
	static validPhoneNumber(control: AbstractControl<string>, countryCode?: CountryCode) {
		if (control.value) {
			const reason = validatePhoneNumberLength(control.value, countryCode);
			if (reason) {
				return { validPhoneNumber: reason };
			}
			if (!isValidPhoneNumber(control.value, countryCode)) {
				return { validPhoneNumber: 'INVALID' };
			}
		}
		// Else, everything is fine !
		return null;
	}
}

/**
 * Signal forms validator that requires the value to be a valid phone number.
 * Reports a `phoneNumber` error otherwise, with the reason as its message.
 * @param countryCode country to validate a national number against, not needed for an international number
 */
export function validPhoneNumber<TValue extends string | null, TPathKind extends PathKind = PathKind.Root>(
	path: SchemaPath<TValue, SchemaPathRules.Supported, TPathKind>,
	countryCode?: CountryCode,
): void {
	validate(path, ({ value }) => {
		const phoneNumber = value();
		if (!phoneNumber) {
			return undefined;
		}
		const reason = validatePhoneNumberLength(phoneNumber, countryCode) ?? (isValidPhoneNumber(phoneNumber, countryCode) ? undefined : 'INVALID');
		return reason ? { kind: 'phoneNumber', message: reason } : undefined;
	});
}
