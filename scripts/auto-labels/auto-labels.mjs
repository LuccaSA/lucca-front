// Adds the labels that follow from fixed rules to a pull request, never removes any, and never adds back a label someone removed.
// The labels that need judgment (component family, accessibility, priority…) are added by the review-label-triage skill.
// Run by .github/workflows/auto-labels.yml; locally: `node scripts/auto-labels/auto-labels.mjs pr <number> [--dry-run]`.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const REPO = process.env.GITHUB_REPOSITORY ?? 'LuccaSA/lucca-front';

const TYPE_LABELS = {
	fix: [':bookmark::bug: FIX'],
	feat: [':bookmark::sparkles: Feature'],
	chore: [':hammer: Technical'],
	refactor: [':hammer: Technical'],
	test: [':hammer: Technical'],
	docs: [':hammer: Technical'],
};
const BREAKING = ':boom: Breaking change';
const DEPRECATE = ':skull: Deprecate';

const TITLE = /^(?<type>[a-z]+)(?:\((?<scope>[^)]*)\))?(?<breaking>!)?:/;
const DEPRECATION = /@deprecated|versionDeprecated/;

const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
const ghJson = (path) => JSON.parse(gh('api', '--paginate', '--slurp', path)).flat();

/** Labels the pull request title implies: its type, and Breaking change for a `!`. */
export function titleLabels(title) {
	const match = TITLE.exec(title.trim());
	if (!match) return [];
	// A dependency bump fixes nothing users see, even when its title says `fix`
	const type = match.groups.scope === 'deps' ? 'chore' : match.groups.type;
	return [...(TYPE_LABELS[type] ?? []), ...(match.groups.breaking ? [BREAKING] : [])];
}

/** Deprecate when an added line of a published package marks something as deprecated (not a skill or a script that talks about it). */
export function diffLabels(files) {
	const deprecates = files.some(({ filename, patch = '' }) =>
		filename.startsWith('packages/') &&
		patch.split('\n').some((line) => line.startsWith('+') && !line.startsWith('+++') && DEPRECATION.test(line)),
	);
	return deprecates ? [DEPRECATE] : [];
}

function plan(kind, number, steps) {
	const item = ghJson(`repos/${REPO}/issues/${number}`)[0];
	const labels = new Set();
	const add = (list) => list.forEach((l) => labels.add(l));

	if (kind === 'pr') {
		const { head } = ghJson(`repos/${REPO}/pulls/${number}`)[0];
		// A sync or release pull request carries changes already labeled on their own pull requests: the diff rule skips it.
		// The title rule does not: a sync pull request is Technical, and a release title (`Release X.Y`) matches no type.
		const aggregate = head.ref.startsWith('chore/sync-') || head.ref.startsWith('release/');
		if (steps.includes('title')) add(titleLabels(item.title));
		if (steps.includes('diff') && !aggregate) add(diffLabels(ghJson(`repos/${REPO}/pulls/${number}/files?per_page=100`)));
	}

	const present = new Set(item.labels.map((l) => l.name));
	const removed = new Set(
		ghJson(`repos/${REPO}/issues/${number}/events?per_page=100`)
			.filter((e) => e.event === 'unlabeled')
			.map((e) => e.label.name),
	);
	return [...labels].filter((l) => !present.has(l) && !removed.has(l));
}

function apply(number, labels, dryRun) {
	if (!labels.length) return console.log(`#${number}: nothing to add`);
	console.log(`#${number}: ${dryRun ? '[dry-run] ' : ''}adding ${labels.join(', ')}`);
	if (!dryRun) gh('api', '--method', 'POST', `repos/${REPO}/issues/${number}/labels`, ...labels.flatMap((l) => ['-f', `labels[]=${l}`]));
}

/** Both rules run on every event: a pending run can be replaced by a later one, which must still catch up on the title and the diff. */
function fromEvent() {
	const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
	return { kind: 'pr', number: event.pull_request.number, steps: ['title', 'diff'] };
}

if (import.meta.url === `file://${process.argv[1]}`) {
	const [kind, number] = process.argv.slice(2);
	const dryRun = process.argv.includes('--dry-run');
	const run = process.env.GITHUB_EVENT_PATH ? fromEvent() : { kind, number: Number(number), steps: ['title', 'diff'] };
	if (run.kind !== 'pr' || !run.number) {
		console.error('Usage: node scripts/auto-labels/auto-labels.mjs pr <number> [--dry-run]');
		process.exit(1);
	}
	if (run.steps.length) apply(run.number, plan(run.kind, run.number, run.steps), dryRun);
}
