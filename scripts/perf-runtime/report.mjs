import { comparePairs, median } from './stats.mjs';

/** A duration changed when the difference is both large enough to matter and unlikely to be noise. */
const MIN_CHANGE = 0.05;
const MAX_P = 0.02;

/**
 * Counters hardly depend on the machine, so they need no statistics: a difference counts from `min` units and `ratio` of
 * the base. One unit more or less is not a change, some interactions end with a step that the measure catches or not.
 */
const COUNTERS = {
	nodes: { min: 10, ratio: 0.05 },
	layouts: { min: 2, ratio: 0 },
	leakedNodes: { min: 10, ratio: 0.05 },
};

const ICONS = { same: '⚪', worse: '🔴', better: '🟢' };

function verdictOf(difference, changed) {
	return !changed ? 'same' : difference > 0 ? 'worse' : 'better';
}

/** @param results by scene name, the rounds of each version: `{ base: Round[], head: Round[] }` */
export function summarize(results) {
	return Object.entries(results).map(([name, rounds]) => {
		const version = (key) => {
			const of = (field) => median(rounds[key].map((round) => round[field]));
			return {
				cpu: of('cpu'),
				script: of('script'),
				rendering: of('rendering'),
				nodes: Math.round(of('nodes')),
				layouts: Math.round(of('layouts')),
				leakedNodes: Math.round(of('leakedNodes')),
			};
		};
		const base = version('base');
		const head = version('head');

		const change = head.cpu / base.cpu - 1;
		const { trend, p } = comparePairs(
			rounds.base.map(({ cpu }) => cpu),
			rounds.head.map(({ cpu }) => cpu),
		);
		// The medians shown in the report and the trend of the rounds must agree
		const changed = Math.abs(change) >= MIN_CHANGE && p <= MAX_P && Math.sign(change) === Math.sign(trend);
		const verdicts = { cpu: verdictOf(change, changed) };
		for (const [counter, { min, ratio }] of Object.entries(COUNTERS)) {
			const difference = head[counter] - base[counter];
			verdicts[counter] = verdictOf(difference, Math.abs(difference) >= Math.max(min, Math.abs(base[counter]) * ratio));
		}

		const all = Object.values(verdicts);
		const verdict = all.includes('worse') ? 'worse' : all.includes('better') ? 'better' : 'same';
		return { name, base, head, change, p, verdicts, verdict };
	});
}

export function renderReport(summary, rounds) {
	const highlight = (text, verdict) => (verdict === 'same' ? text : `**${text}**`);
	const percent = (ratio) => `${ratio < 0 ? '−' : '+'}${Math.abs(ratio * 100).toFixed(1)}%`;
	const counter = ({ base, head, verdicts }, field) =>
		Math.abs(head[field] - base[field]) <= 1 ? `${head[field]}` : highlight(`${base[field]} → ${head[field]}`, verdicts[field]);

	const lines = [
		'### Runtime performance\n',
		`Median of ${rounds} rounds in Chromium. 🔴 worse, 🟢 better, ⚪ no significant change; what changed is in bold.\n`,
		'| Interaction | CPU base | CPU head | Δ CPU | DOM nodes | Layouts |',
		'| --- | ---: | ---: | ---: | ---: | ---: |',
		...summary.map(
			(scene) =>
				`| ${ICONS[scene.verdict]} ${scene.name} | ${scene.base.cpu.toFixed(1)} ms | ${scene.head.cpu.toFixed(1)} ms | ${highlight(percent(scene.change), scene.verdicts.cpu)} | ${counter(scene, 'nodes')} | ${counter(scene, 'layouts')} |`,
		),
	];
	const leaks = summary.filter(({ base, head }) => Math.max(base.leakedNodes, head.leakedNodes) >= COUNTERS.leakedNodes.min);
	if (leaks.length) {
		lines.push('\n**DOM nodes kept in memory at each opening, once closed**\n');
		for (const scene of leaks) {
			lines.push(`- ${ICONS[scene.verdicts.leakedNodes]} ${scene.name}: ${counter(scene, 'leakedNodes')}`);
		}
	}
	return lines.join('\n');
}
