import { describe, expect, it } from 'vitest';
import { matchesLabel } from './option.harness.js';

describe('matchesLabel', () => {
	it('matches a string on the whole label, not on part of it', () => {
		expect(matchesLabel('Paris', 'Paris')).toBe(true);
		expect(matchesLabel('Paris Nord', 'Paris')).toBe(false);
	});

	it('ignores the whitespace around a string, and nothing else', () => {
		expect(matchesLabel(' Paris Nord ', '  Paris Nord')).toBe(true);
		expect(matchesLabel('Paris', 'paris')).toBe(false);
	});

	it('tests a regular expression as it is', () => {
		expect(matchesLabel('Paris Nord', /Paris/)).toBe(true);
		expect(matchesLabel('Paris Nord', /^Paris$/)).toBe(false);
	});
});
