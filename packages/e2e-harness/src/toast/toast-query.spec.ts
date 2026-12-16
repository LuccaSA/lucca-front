import { describe, expect, it } from 'vitest';
import { describeToastFilter, parseAnimationDuration, toToastQuery } from './toast-query.js';

describe('parseAnimationDuration', () => {
	it('reads a delay set in milliseconds', () => {
		expect(parseAnimationDuration('5000ms')).toBe(5_000);
		expect(parseAnimationDuration('2000ms')).toBe(2_000);
	});

	it('reads a delay given back in seconds', () => {
		expect(parseAnimationDuration('5s')).toBe(5_000);
		expect(parseAnimationDuration('2.5s')).toBe(2_500);
		expect(parseAnimationDuration('.5s')).toBe(500);
	});

	it('reads the first value of a list', () => {
		expect(parseAnimationDuration('3s, 1s')).toBe(3_000);
	});

	it('reads no delay when there is no inline value, or a null one', () => {
		expect(parseAnimationDuration('')).toBeNull();
		expect(parseAnimationDuration('0s')).toBeNull();
		expect(parseAnimationDuration('0ms')).toBeNull();
	});

	it('reads no delay out of a value it does not understand', () => {
		expect(parseAnimationDuration('initial')).toBeNull();
		expect(parseAnimationDuration('var(--duration)')).toBeNull();
	});
});

describe('toToastQuery', () => {
	it('keeps a string message to be compared on its whole text', () => {
		expect(toToastQuery({ message: 'Saved' })).toEqual({ message: { exact: 'Saved' } });
	});

	it('hands a RegExp over as its source and flags', () => {
		expect(toToastQuery({ title: /saved/i, type: 'Success' })).toEqual({ title: { source: 'saved', flags: 'i' }, type: 'Success' });
	});

	it('leaves out what the filter does not give', () => {
		expect(toToastQuery({})).toEqual({});
	});
});

describe('describeToastFilter', () => {
	it('names every given field', () => {
		expect(describeToastFilter({ message: 'Saved', title: /Done/, type: 'Success' })).toBe('message "Saved", title /Done/, type Success');
	});

	it('names an empty filter', () => {
		expect(describeToastFilter({})).toBe('any toast');
	});
});
