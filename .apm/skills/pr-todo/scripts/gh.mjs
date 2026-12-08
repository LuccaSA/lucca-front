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
