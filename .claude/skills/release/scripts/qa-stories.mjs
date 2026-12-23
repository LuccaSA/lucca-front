#!/usr/bin/env node
// Lists the Storybook QA stories (titles under `QA/`) of a git ref, for the UI diff list.
// Usage:
//   node qa-stories.mjs <ref>                 → JSON array of every QA story
//   node qa-stories.mjs <ref> --since <base>  → JSON { added, removed }: stories whose id exists on one ref only
// Each story is { id, description, file }. `description` follows the UI diff list's naming: the title
// without `QA/`, in PascalCase, followed by the story name when it is not `Basic`.
// Ids come from Storybook's own helpers, so they match the URLs (`?path=/story/<id>`).
import { execFileSync } from 'node:child_process';
import { storyNameFromExport, toId } from 'storybook/internal/csf';

const [ref, flag, base] = process.argv.slice(2);
if (!ref || (flag && (flag !== '--since' || !base))) {
	console.error('Usage: node qa-stories.mjs <ref> [--since <base>]');
	process.exit(1);
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const pascal = (text) =>
	text
		.split(/[^A-Za-z0-9]+/)
		.filter(Boolean)
		.map((word) => word[0].toUpperCase() + word.slice(1))
		.join('');

function qaStories(at) {
	const files = git('ls-tree', '-r', '--name-only', at, '--', 'stories/qa')
		.split('\n')
		.filter((file) => file.endsWith('.stories.ts') && !file.includes('/_sample/'));
	return files.flatMap((file) => {
		const source = git('show', `${at}:${file}`);
		const title = source.match(/title:\s*['"`](QA\/[^'"`]+)['"`]/)?.[1];
		if (!title) {
			return [];
		}
		return [...source.matchAll(/^export const (\w+)/gm)].map(([, exportName]) => {
			const name = storyNameFromExport(exportName);
			const id = toId(title, name);
			const description = pascal(title.replace(/^QA\//, '')) + (name === 'Basic' ? '' : pascal(name));
			return { id, description, file };
		});
	});
}

const current = qaStories(ref);
if (!base) {
	console.log(JSON.stringify(current, null, 2));
} else {
	const previous = qaStories(base);
	const currentIds = new Set(current.map(({ id }) => id));
	const previousIds = new Set(previous.map(({ id }) => id));
	console.log(
		JSON.stringify(
			{
				added: current.filter(({ id }) => !previousIds.has(id)),
				removed: previous.filter(({ id }) => !currentIds.has(id)),
			},
			null,
			2,
		),
	);
}
