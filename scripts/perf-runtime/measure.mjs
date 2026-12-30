// Compares the runtime performance of two versions of the built packages, in Chromium.
//
//   node scripts/perf-runtime/measure.mjs --base <dist> [--head <dist>] [--rounds 32] [--workers 2] [--scene <text>] [--out <json>]
//
// A <dist> is the output of `npm run build`. The same application is compiled against both versions, then each scene is
// measured in turn on one and the other: a slow moment of the machine weighs on both, so only their difference is reliable.
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { root } from '../bundle-size/workspace.mjs';
import { openScene, serve } from './browser.mjs';
import { buildApp } from './build.mjs';
import { renderReport, summarize } from './report.mjs';
import { SCENES } from './scenes.mjs';
import { median } from './stats.mjs';

/** Cycles of each page in a round: the first ones run code that the browser has not optimized yet */
const WARMUP = 2;
const SAMPLES = 5;

const { values: args } = parseArgs({
	options: {
		base: { type: 'string' },
		head: { type: 'string', default: join(root, 'dist') },
		rounds: { type: 'string', default: '32' },
		workers: { type: 'string', default: '2' },
		scene: { type: 'string', default: '' },
		out: { type: 'string' },
	},
});
if (!args.base) {
	console.error('--base is required: the dist folder of the version to compare to.');
	process.exit(1);
}
const rounds = Number(args.rounds);
const scenes = SCENES.filter(({ name }) => name.toLowerCase().includes(args.scene.toLowerCase()));

const [base, head] = await Promise.all([args.base, args.head].map((dist) => buildApp(resolve(dist)).then(serve)));
const origins = { base: base.origin, head: head.origin };

const results = Object.fromEntries(scenes.map(({ name }) => [name, { base: [], head: [] }]));
const queue = [...scenes];

/** One round: a new page for each version, whose cycles alternate so that both go through the same state of the machine. */
async function measureRound(browser, scene, order) {
	const pages = await Promise.all(order.map((version) => openScene(browser, origins[version], scene)));
	const cycles = async (count) => {
		const samples = order.map(() => []);
		for (let i = 0; i < count; i++) {
			for (const [index, page] of pages.entries()) {
				samples[index].push(await page.cycle());
			}
		}
		return samples;
	};
	await cycles(WARMUP);
	const start = await Promise.all(pages.map((page) => page.collect()));
	const samples = await cycles(SAMPLES);
	const end = await Promise.all(pages.map((page) => page.collect()));
	await Promise.all(pages.map((page) => page.close()));

	for (const [index, version] of order.entries()) {
		// Noise only ever adds time: the fastest cycle is the closest to the cost of the code
		const fastest = samples[index].reduce((best, sample) => (sample.cpu < best.cpu ? sample : best));
		const of = (field) => median(samples[index].map((sample) => sample[field]));
		results[scene.name][version].push({
			...fastest,
			nodes: of('nodes'),
			layouts: of('layouts'),
			leakedNodes: (end[index] - start[index]) / SAMPLES,
		});
	}
}

async function work() {
	const browser = await chromium.launch();
	try {
		for (let scene = queue.shift(); scene; scene = queue.shift()) {
			for (let round = 0; round < rounds; round++) {
				await measureRound(browser, scene, round % 2 ? ['head', 'base'] : ['base', 'head']);
			}
		}
	} finally {
		await browser.close();
	}
}

try {
	await Promise.all(Array.from({ length: Number(args.workers) }, work));
} finally {
	base.close();
	head.close();
}

const summary = summarize(results);
if (args.out) {
	writeFileSync(resolve(args.out), `${JSON.stringify({ rounds, summary, results }, null, '\t')}\n`);
}
console.log(renderReport(summary, rounds));
