import { describe, expect, it } from 'vitest';

import { renderReport, summarize } from './report.mjs';
import { comparePairs, median } from './stats.mjs';

const base = Array.from({ length: 32 }, (_, round) => 100 + ((round * 7) % 11));
const rounds = (values, counters = {}) =>
	values.map((cpu) => ({ cpu, script: cpu, rendering: 0, nodes: 100, layouts: 2, leakedNodes: 0, ...counters }));
const compare = (head, baseCounters, headCounters) =>
	summarize({ scene: { base: rounds(base, baseCounters), head: rounds(head, headCounters) } })[0];
const scaled = (factor) => base.map((value) => value * factor);

describe('stats', () => {
	it('should compute the median', () => {
		expect(median([3, 1, 2])).toBe(2);
		expect(median([4, 1, 2, 3])).toBe(2.5);
	});

	it('should give a low probability when every round moves the same way, and the same one each time', () => {
		const { trend, p } = comparePairs(base, scaled(1.2));
		expect(Math.exp(trend) - 1).toBeCloseTo(0.2);
		expect(p).toBeLessThan(0.001);
		expect(comparePairs(base, scaled(1.2)).p).toBe(p);
	});
});

describe('summarize', () => {
	it('should tell slower and faster versions', () => {
		expect(compare(scaled(1.1)).verdicts.cpu).toBe('worse');
		expect(compare(scaled(0.9)).verdicts.cpu).toBe('better');
	});

	it('should ignore a steady but small difference', () => {
		expect(compare(scaled(1.03)).verdict).toBe('same');
	});

	it('should ignore large differences that change sides', () => {
		expect(compare(base.map((value, round) => value * (round % 2 ? 1.3 : 0.75))).verdict).toBe('same');
	});

	it('should give a change consistent with the medians', () => {
		const { base: before, head: after, change } = compare(base.map((value, round) => value * (round % 3 ? 0.9 : 1.4)));
		expect(change).toBe(after.cpu / before.cpu - 1);
	});

	it.each`
		counter          | before | after  | verdict
		${'nodes'}       | ${100} | ${101} | ${'same'}
		${'nodes'}       | ${100} | ${120} | ${'worse'}
		${'nodes'}       | ${120} | ${100} | ${'better'}
		${'nodes'}       | ${900} | ${920} | ${'same'}
		${'layouts'}     | ${2}   | ${3}   | ${'same'}
		${'layouts'}     | ${2}   | ${4}   | ${'worse'}
		${'leakedNodes'} | ${0}   | ${357} | ${'worse'}
		${'leakedNodes'} | ${357} | ${0}   | ${'better'}
	`('should be $verdict when $counter goes from $before to $after', ({ counter, before, after, verdict }) => {
		const scene = compare(base, { [counter]: before }, { [counter]: after });
		expect(scene.verdicts[counter]).toBe(verdict);
		expect(scene.verdict).toBe(verdict);
	});
});

describe('renderReport', () => {
	it('should render whole counters and hide a difference of one', () => {
		const half = rounds(base).map((round, index) => ({ ...round, nodes: index % 2 ? 100 : 101 }));
		const report = renderReport(summarize({ scene: { base: rounds(base), head: half } }), 32);
		expect(report).toContain('| ⚪ scene |');
		expect(report).toMatch(/\| 10[01] \| 2 \|$/m);
	});

	it('should only list the scenes that leak', () => {
		const summary = summarize({
			clean: { base: rounds(base), head: rounds(base, { leakedNodes: 1 }) },
			leaky: { base: rounds(base), head: rounds(base, { leakedNodes: 357 }) },
		});
		const leaks = renderReport(summary, 32).split('**DOM nodes kept')[1];
		expect(leaks).toContain('🔴 leaky: **0 → 357**');
		expect(leaks).not.toContain('clean');
	});
});
