import { describe, expect, it } from 'vitest';

import { renderReport, summarize } from './report.mjs';
import { comparePairs, median } from './stats.mjs';

const base = [100, 104, 98, 110, 101, 99, 103, 100];
const rounds = (values, leakedNodes = 0) => values.map((cpu) => ({ cpu, script: cpu, rendering: 0, nodes: 10, layouts: 1, leakedNodes }));
const verdict = (head) => summarize({ scene: { base: rounds(base), head: rounds(head) } })[0].verdict;

describe('stats', () => {
	it('should compute the median', () => {
		expect(median([3, 1, 2])).toBe(2);
		expect(median([4, 1, 2, 3])).toBe(2.5);
	});

	it('should give the lowest probability when every round moves the same way', () => {
		const { change, p } = comparePairs(
			base,
			base.map((value) => value * 1.2),
		);
		expect(change).toBeCloseTo(0.2);
		expect(p).toBe(2 / 2 ** 8);
	});
});

describe('summarize', () => {
	it('should tell slower and faster versions', () => {
		expect(verdict(base.map((value) => value * 1.1))).toBe('slower');
		expect(verdict(base.map((value) => value * 0.9))).toBe('faster');
	});

	it('should ignore a steady but small difference', () => {
		expect(verdict(base.map((value) => value * 1.03))).toBe('same');
	});

	it('should ignore a large difference that changes sides', () => {
		expect(verdict(base.map((value, round) => value * (round % 2 ? 1.3 : 0.8)))).toBe('same');
	});
});

describe('renderReport', () => {
	it('should only list the scenes that leak', () => {
		const summary = summarize({
			clean: { base: rounds(base), head: rounds(base, 1) },
			leaky: { base: rounds(base), head: rounds(base, 357) },
		});
		const leaks = renderReport(summary, 8).split('**Memory')[1];
		expect(leaks).toContain('leaky: 0 DOM nodes in base, 357 in head');
		expect(leaks).not.toContain('clean');
	});
});
