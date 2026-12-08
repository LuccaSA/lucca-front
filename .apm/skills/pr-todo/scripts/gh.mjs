// Shared helpers around the GitHub CLI.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

export const OWNER = 'LuccaSA';
export const NAME = 'lucca-front';
export const REPO = `${OWNER}/${NAME}`;

const execFileAsync = promisify(execFile);
const MAX_BUFFER = 64 * 1024 * 1024;

/** Runs `gh` and returns its stdout; throws on a non-zero exit. */
export async function run(args) {
	return (await execFileAsync('gh', args, { encoding: 'utf8', maxBuffer: MAX_BUFFER })).stdout;
}

/** Runs `gh` without throwing on a non-zero exit, for commands whose exit code carries a result. */
export async function runCapture(args) {
	try {
		const { stdout, stderr } = await execFileAsync('gh', args, { encoding: 'utf8', maxBuffer: MAX_BUFFER });
		return { code: 0, stdout, stderr };
	} catch (error) {
		if (typeof error.code !== 'number') throw error;
		return { code: error.code, stdout: error.stdout ?? '', stderr: error.stderr ?? '' };
	}
}

export const ghJson = async (args) => JSON.parse(await run(args));
export const ghPaged = async (path) => (await ghJson(['api', path, '--paginate', '--slurp'])).flat();
export const graphql = async (query, variables = {}) =>
	(
		await ghJson([
			'api',
			'graphql',
			'-f',
			`query=${query}`,
			...Object.entries(variables).flatMap(([key, value]) => ['-f', `${key}=${value}`]),
		])
	).data;

let mePromise;
/** Login of the authenticated user. */
export const me = () => (mePromise ??= ghJson(['api', 'user']).then((user) => user.login));

export const escapeCell = (text) => text.replaceAll('|', '\\|');

/** Kind of a PR from its title: `fix` and `feat` as is, anything else (chore, refactor, docs, test…) is a `task`. */
export const kindOf = (title) => /^(fix|feat)\b/i.exec(title)?.[1].toLowerCase() ?? 'task';

/** GraphQL fields every table row needs. */
export const PR_ROW_FIELDS = 'number title url isDraft baseRefName milestone { title }';
/** Headers of the columns shared by every table. */
export const PR_HEADERS = ['PR', 'Type', 'Titre'];

/** Markdown table: headers, then one row per item. */
export const table = (headers, rows) =>
	[`| ${headers.join(' | ')} |`, `|${headers.map(() => '---').join('|')}|`, ...rows.map((cells) => `| ${cells.join(' | ')} |`)].join('\n');

/** Cells of the shared columns for one PR. */
export const prCells = (pr) => [
	`[#${pr.number}](${pr.url})${pr.isDraft ? ' (draft)' : ''}`,
	[kindOf(pr.title), pr.milestone && `${pr.milestone.deduced ? '~' : ''}${pr.milestone.title}`].filter(Boolean).join(' · '),
	escapeCell(pr.title),
];

// Milestones are version numbers: the nearest one first, PRs without a milestone last.
function compareMilestones(a, b) {
	if (a === b) return 0;
	if (!a || !b) return a ? -1 : 1;
	const [partsA, partsB] = [a, b].map((title) => title.split('.').map(Number));
	if ([...partsA, ...partsB].some(Number.isNaN)) return a.localeCompare(b);
	for (let i = 0; i < Math.max(partsA.length, partsB.length); i++) {
		const diff = (partsA[i] ?? 0) - (partsB[i] ?? 0);
		if (diff) return diff;
	}
	return 0;
}

let openMilestonesPromise;
const openMilestones = () => (openMilestonesPromise ??= ghPaged(`repos/${REPO}/milestones?state=open&per_page=100`));
const isPatch = (title) => /^\d+\.\d+\.\d+$/.test(title);

// Milestone a PR without one most likely targets, from its base branch: `release/X.Y` → `X.Y`,
// `master` → the open patch milestone due first. Other bases (feature branches) get none.
function deduceMilestone(base, milestones) {
	const release = /^release\/(\d+\.\d+)$/.exec(base)?.[1];
	if (release) return milestones.find((milestone) => milestone.title === release)?.title;
	if (base !== 'master') return undefined;
	return milestones
		.filter((milestone) => isPatch(milestone.title))
		.toSorted((a, b) => (a.due_on ?? '9999').localeCompare(b.due_on ?? '9999') || compareMilestones(a.title, b.title))[0]?.title;
}

let milestoneDeduced = false;

/** Legend of the `~` mark, once a table shows a deduced milestone. */
export const DEDUCED_LEGEND = '_`~` : milestone déduite de la branche cible._';
export const anyMilestoneDeduced = () => milestoneDeduced;

/**
 * Sorts rows by the milestone of their PR; the sort is stable, so the order is kept within a milestone.
 * A PR without milestone first gets the one deduced from its base branch, shown with a `~`.
 */
export async function byMilestone(rows, prOf = (row) => row) {
	if (rows.some((row) => !prOf(row).milestone)) {
		const milestones = await openMilestones();
		for (const pr of rows.map(prOf).filter((pr) => !pr.milestone)) {
			const title = deduceMilestone(pr.baseRefName, milestones);
			if (title) {
				pr.milestone = { title, deduced: true };
				milestoneDeduced = true;
			}
		}
	}
	return rows.toSorted((a, b) => compareMilestones(prOf(a).milestone?.title, prOf(b).milestone?.title));
}
