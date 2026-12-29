import { comparePairs, median } from './stats.mjs';

/** A duration changed when the difference is both large enough to matter and unlikely to be noise. */
const MIN_CHANGE = 0.05;
const MAX_P = 0.02;
/** DOM nodes kept by each cycle, once closed and garbage collected, from which a scene is said to leak. */
const LEAKED_NODES = 10;

const percent = (ratio) => `${ratio < 0 ? '−' : '+'}${Math.abs(ratio * 100).toFixed(1)}%`;

/** @param results by scene name, the rounds of each version: `{ base: Round[], head: Round[] }` */
export function summarize(results) {
	return Object.entries(results).map(([name, { base, head }]) => {
		const { change, p } = comparePairs(
			base.map(({ cpu }) => cpu),
			head.map(({ cpu }) => cpu),
		);
		const of = (rounds, field) => median(rounds.map((round) => round[field]));
		const version = (rounds) => ({
			cpu: of(rounds, 'cpu'),
			script: of(rounds, 'script'),
			rendering: of(rounds, 'rendering'),
			nodes: of(rounds, 'nodes'),
			layouts: of(rounds, 'layouts'),
			leakedNodes: of(rounds, 'leakedNodes'),
		});
		const changed = Math.abs(change) >= MIN_CHANGE && p <= MAX_P;
		return { name, base: version(base), head: version(head), change, p, verdict: !changed ? 'same' : change > 0 ? 'slower' : 'faster' };
	});
}

export function renderReport(summary, rounds) {
	const icon = { same: '⚪', slower: '🔴', faster: '🟢' };
	const counter = (before, after) => (before === after ? `${after}` : `${before} → ${after}`);
	const lines = [
		'### Runtime performance\n',
		`CPU time of each interaction in Chromium, median of ${rounds} rounds. 🔴 slower, 🟢 faster, ⚪ no significant change.\n`,
		'| Interaction | Base | Head | Δ CPU | DOM nodes | Layouts |',
		'| --- | ---: | ---: | ---: | ---: | ---: |',
		...summary.map(
			({ name, base, head, change, verdict }) =>
				`| ${icon[verdict]} ${name} | ${base.cpu.toFixed(1)} ms | ${head.cpu.toFixed(1)} ms | ${percent(change)} | ${counter(base.nodes, head.nodes)} | ${counter(base.layouts, head.layouts)} |`,
		),
	];
	const leaks = summary.filter(({ base, head }) => Math.max(base.leakedNodes, head.leakedNodes) >= LEAKED_NODES);
	if (leaks.length) {
		lines.push('\n**Memory kept after closing, at each cycle**\n');
		for (const { name, base, head } of leaks) {
			lines.push(`- ${name}: ${Math.round(base.leakedNodes)} DOM nodes in base, ${Math.round(head.leakedNodes)} in head`);
		}
	}
	return lines.join('\n');
}
