// Extra tables each user declares in their own config file, one GitHub search per table.
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { escapeCell, graphql, REPO } from './gh.mjs';

export const CONFIG_PATH = process.env.PR_TODO_CONFIG ?? join(homedir(), '.claude', 'pr-todo.json');

function readConfig() {
	const config = JSON.parse(readFileSync(CONFIG_PATH, 'utf8'));
	if (!Array.isArray(config) || config.some((table) => typeof table?.title !== 'string' || typeof table?.query !== 'string')) {
		throw new Error(`${CONFIG_PATH}: expected an array of { "title": string, "query": string }`);
	}
	return config;
}

const query = `query($search: String!) {
	search(query: $search, type: ISSUE, first: 100) {
		nodes { ... on PullRequest { number title url isDraft } }
	}
}`;

async function table({ title, query: userQuery }) {
	// Scoped to the open pull requests of the repo, whatever the user query says.
	const data = await graphql(query, { search: `repo:${REPO} is:pr is:open sort:created-desc ${userQuery}` });
	const prs = data.search.nodes;
	if (!prs.length) return `**${title} (0)**\n\nAucune PR ouverte.`;
	return [
		`**${title} (${prs.length})**`,
		'',
		'| PR | Titre |',
		'|---|---|',
		...prs.map((pr) => `| [#${pr.number}](${pr.url})${pr.isDraft ? ' (draft)' : ''} | ${escapeCell(pr.title)} |`),
	].join('\n');
}

// Shown until the user has a config file: an empty array `[]` hides it.
const HINT = "_Astuce : tu peux suivre d'autres PR dans pr-todo, par exemple « ajoute un tableau avec les PR accessibilité »._";

export async function extra() {
	if (!existsSync(CONFIG_PATH)) return [HINT];
	return Promise.all(readConfig().map(table));
}
