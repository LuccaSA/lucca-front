import { AbstractControl } from '@angular/forms';
import { PathKind, SchemaPath, SchemaPathRules, validate, ValidationError } from '@angular/forms/signals';
import { validatePhoneNumberLength, isValidPhoneNumber, CountryCode, ValidatePhoneNumberLengthResult } from 'libphonenumber-js';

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
 * Why a phone number is not valid: a length check of `libphonenumber-js` that failed, or `INVALID` when the length
 * is right but the number does not exist.
 */
export type PhoneNumberValidationErrorReason = ValidatePhoneNumberLengthResult | 'INVALID';

/** Error reported by the `validPhoneNumber` signal forms validator. */
export interface PhoneNumberValidationError extends ValidationError {
	readonly kind: 'phoneNumber';
	/** Why the phone number is not valid. */
	readonly reason: PhoneNumberValidationErrorReason;
}

/**
 * Signal forms validator that requires the value to be a valid phone number.
 * Reports a `PhoneNumberValidationError` otherwise: a `phoneNumber` error, with a `reason`.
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
		const reason: PhoneNumberValidationErrorReason | undefined = validatePhoneNumberLength(phoneNumber, countryCode) ?? (isValidPhoneNumber(phoneNumber, countryCode) ? undefined : 'INVALID');
		return reason ? ({ kind: 'phoneNumber', reason } satisfies PhoneNumberValidationError) : undefined;
	});
}
