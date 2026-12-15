import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { CountryCode } from 'libphonenumber-js';
import { PhoneNumberValidationError, validPhoneNumber } from './validators';

describe('validPhoneNumber', () => {
	function errors(value: string | null, countryCode?: CountryCode) {
		const field = TestBed.runInInjectionContext(() => form(signal(value), (path) => validPhoneNumber(path, countryCode)));
		return field()
			.errors()
			.map((error) => ({ kind: error.kind, reason: (error as Partial<PhoneNumberValidationError>).reason, message: error.message }));
	}

	it('should be valid when there is no value', () => {
		// Act
		const result = errors('');

		// Assert
		expect(result).toEqual([]);
	});

	it('should be valid for an international number', () => {
		// Act
		const result = errors('+33612345678');

		// Assert
		expect(result).toEqual([]);
	});

	it('should be valid for a national number of the given country', () => {
		// Act
		const result = errors('0612345678', 'FR');

		// Assert
		expect(result).toEqual([]);
	});

	it('should report phoneNumber with the length reason when the number is too short', () => {
		// Act
		const result = errors('+336');

		// Assert
		expect(result).toEqual([{ kind: 'phoneNumber', reason: 'TOO_SHORT', message: undefined }]);
	});

	it('should report phoneNumber as INVALID when the length is right but the number does not exist', () => {
		// Act
		const result = errors('+33012345678');

		// Assert
		expect(result).toEqual([{ kind: 'phoneNumber', reason: 'INVALID', message: undefined }]);
	});
});
