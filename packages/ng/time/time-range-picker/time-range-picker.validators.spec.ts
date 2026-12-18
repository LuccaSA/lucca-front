import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { TimeRangePickerRange } from './time-range-picker';
import { form } from '@angular/forms/signals';
import { endTimeBeforeStartTime, endTimeBeforeStartTimeValidator } from './time-range-picker.validators';

describe('endTimeBeforeStartTimeValidator', () => {
	const validator = endTimeBeforeStartTimeValidator();

	it('should be valid when there is no value', () => {
		// Act
		const result = validator(new FormControl<TimeRangePickerRange | null>(null));

		// Assert
		expect(result).toBeNull();
	});

	it('should return endTimeBeforeStartTime when the end is before the start', () => {
		// Act
		const result = validator(new FormControl<TimeRangePickerRange | null>({ start: '17:30:00', end: '09:00:00' }));

		// Assert
		expect(result).toEqual({ endTimeBeforeStartTime: true });
	});

	it('should be valid when the end is after the start', () => {
		// Act
		const result = validator(new FormControl<TimeRangePickerRange | null>({ start: '09:00:00', end: '17:30:00' }));

		// Assert
		expect(result).toBeNull();
	});
});

describe('endTimeBeforeStartTime', () => {
	function errorKinds(value: TimeRangePickerRange | null): string[] {
		const field = TestBed.runInInjectionContext(() => form(signal(value), (path) => endTimeBeforeStartTime(path)));
		return field()
			.errors()
			.map((error) => error.kind);
	}

	it('should be valid when there is no value', () => {
		// Act
		const result = errorKinds(null);

		// Assert
		expect(result).toEqual([]);
	});

	it('should report endTimeBeforeStartTime when the end is before the start', () => {
		// Act
		const result = errorKinds({ start: '17:30:00', end: '09:00:00' });

		// Assert
		expect(result).toEqual(['endTimeBeforeStartTime']);
	});

	it('should be valid when the end is after the start', () => {
		// Act
		const result = errorKinds({ start: '09:00:00', end: '17:30:00' });

		// Assert
		expect(result).toEqual([]);
	});
});
