import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { LuMultiSelection } from './select.model';
import { multiSelectionRequired } from './select.validators';

describe('multiSelectionRequired', () => {
	function field(value: LuMultiSelection<string> | null) {
		return TestBed.runInInjectionContext(() => form(signal(value), (path) => multiSelectionRequired(path)));
	}

	it('should report required when there is no value', () => {
		// Act
		const result = field(null)().errors();

		// Assert
		expect(result.map((error) => error.kind)).toEqual(['required']);
	});

	it('should report required when the selection is empty', () => {
		// Act
		const result = field({ mode: 'none' })().errors();

		// Assert
		expect(result.map((error) => error.kind)).toEqual(['required']);
	});

	it('should be valid when options are selected', () => {
		// Act
		const result = field({ mode: 'include', values: ['a'] })().errors();

		// Assert
		expect(result).toEqual([]);
	});

	it('should mark the field as required', () => {
		// Act
		const result = field({ mode: 'all' })().required();

		// Assert
		expect(result).toBe(true);
	});
});
