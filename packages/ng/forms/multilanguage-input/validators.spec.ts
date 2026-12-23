import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { MultilanguageTranslation } from './model/multilanguage-translation';
import { form } from '@angular/forms/signals';
import { allLanguagesRequired, invariantRequired, MultiLanguageInputValidators } from './validators';

describe('MultiLanguageInputValidators', () => {
	function control(value: MultilanguageTranslation[]): FormControl<MultilanguageTranslation[]> {
		return new FormControl(value, { nonNullable: true });
	}

	describe('allLanguagesRequired', () => {
		it('should be valid when every translation is filled', () => {
			// Act
			const result = MultiLanguageInputValidators.allLanguagesRequired(
				control([
					{ cultureCode: 'invariant', value: 'Hello' },
					{ cultureCode: 'fr-FR', value: 'Bonjour' },
				]),
			);

			// Assert
			expect(result).toBeNull();
		});

		it('should return missingLang when a translation is empty', () => {
			// Act
			const result = MultiLanguageInputValidators.allLanguagesRequired(
				control([
					{ cultureCode: 'invariant', value: 'Hello' },
					{ cultureCode: 'fr-FR', value: '' },
				]),
			);

			// Assert
			expect(result).toEqual({ missingLang: true });
		});
	});

	describe('invariantRequired', () => {
		it('should be valid when the invariant is filled, even if other translations are empty', () => {
			// Act
			const result = MultiLanguageInputValidators.invariantRequired(
				control([
					{ cultureCode: 'invariant', value: 'Hello' },
					{ cultureCode: 'fr-FR', value: '' },
				]),
			);

			// Assert
			expect(result).toBeNull();
		});

		it('should return missingInvariant when the invariant is empty', () => {
			// Act
			const result = MultiLanguageInputValidators.invariantRequired(
				control([
					{ cultureCode: 'invariant', value: '' },
					{ cultureCode: 'fr-FR', value: 'Bonjour' },
				]),
			);

			// Assert
			expect(result).toEqual({ missingInvariant: true });
		});

		it('should return missingInvariant when there is no invariant translation', () => {
			// Act
			const result = MultiLanguageInputValidators.invariantRequired(control([{ cultureCode: 'fr-FR', value: 'Bonjour' }]));

			// Assert
			expect(result).toEqual({ missingInvariant: true });
		});
	});
});

describe('multilanguage signal forms validators', () => {
	const filled: MultilanguageTranslation[] = [
		{ cultureCode: 'invariant', value: 'Hello' },
		{ cultureCode: 'fr-FR', value: 'Bonjour' },
	];
	const missingLang: MultilanguageTranslation[] = [
		{ cultureCode: 'invariant', value: 'Hello' },
		{ cultureCode: 'fr-FR', value: '' },
	];
	const missingInvariant: MultilanguageTranslation[] = [
		{ cultureCode: 'invariant', value: '' },
		{ cultureCode: 'fr-FR', value: 'Bonjour' },
	];

	describe('allLanguagesRequired', () => {
		function errorKinds(value: MultilanguageTranslation[]): string[] {
			const field = TestBed.runInInjectionContext(() => form(signal(value), (path) => allLanguagesRequired(path)));
			return field()
				.errors()
				.map((error) => error.kind);
		}

		it('should be valid when every translation is filled', () => {
			// Act
			const result = errorKinds(filled);

			// Assert
			expect(result).toEqual([]);
		});

		it('should report missingLang when a translation is empty', () => {
			// Act
			const result = errorKinds(missingLang);

			// Assert
			expect(result).toEqual(['missingLang']);
		});
	});

	describe('invariantRequired', () => {
		function errorKinds(value: MultilanguageTranslation[]): string[] {
			const field = TestBed.runInInjectionContext(() => form(signal(value), (path) => invariantRequired(path)));
			return field()
				.errors()
				.map((error) => error.kind);
		}

		it('should be valid when the invariant is filled, even with another language empty', () => {
			// Act
			const result = errorKinds(missingLang);

			// Assert
			expect(result).toEqual([]);
		});

		it('should report missingInvariant when the invariant is empty', () => {
			// Act
			const result = errorKinds(missingInvariant);

			// Assert
			expect(result).toEqual(['missingInvariant']);
		});
	});
});
