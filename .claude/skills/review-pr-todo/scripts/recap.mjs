// What the others did on the repo since the user's last recap: merged and opened PRs, releases.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { escapeCell, graphql, NAME, OWNER, REPO } from './gh.mjs';

const STATE_PATH = process.env.PR_TODO_STATE ?? join(homedir(), '.claude', 'pr-todo.state.json');
const DEFAULT_DAYS = 7;
const MAX_PER_GROUP = 10;
// Order of the public PRs: what changes most for the apps first.
const TYPE_ORDER = ['feat', 'fix', 'refactor'];
// Lines of the highlights block, by category, so that one category cannot hide the other.
const MAX_KEY_CHANGES = 3;
const MAX_HOT_TOPICS = 2;
// Same scope in this many public PRs or more: a topic the team is working on.
const HOT_TOPIC_MIN = 3;

const lastRecap = () => (existsSync(STATE_PATH) ? JSON.parse(readFileSync(STATE_PATH, 'utf8')).lastRecap : undefined);
const defaultSince = () => new Date(Date.now() - DEFAULT_DAYS * 86_400_000).toISOString();

function saveRecap(date) {
	mkdirSync(dirname(STATE_PATH), { recursive: true });
	writeFileSync(STATE_PATH, `${JSON.stringify({ lastRecap: date }, null, '\t')}\n`);
}

const formatDate = (iso) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
function ago(iso) {
	const days = Math.floor((Date.now() - new Date(iso)) / 86_400_000);
	return days === 0 ? "aujourd'hui" : days === 1 ? 'hier' : `il y a ${days} j`;
}
const plural = (count, singular, pluralForm = `${singular}s`) => `${count} ${count > 1 ? pluralForm : singular}`;

const searches = (since) => ({
	merged: `repo:${REPO} is:pr is:merged -author:@me merged:>=${since}`,
	opened: `repo:${REPO} is:pr is:open -is:draft -author:@me created:>=${since}`,
});
const releasesQuery = `releases(first: 20, orderBy: { field: CREATED_AT, direction: DESC }) { nodes { tagName url publishedAt isDraft } }`;
const releasesSince = (data, since) => data.repository.releases.nodes.filter((release) => !release.isDraft && release.publishedAt >= since);

function summary(counts) {
	const parts = [
		plural(counts.merged, 'PR mergée', 'PR mergées'),
		plural(counts.opened, 'ouverte', 'ouvertes'),
		...(counts.releases ? [plural(counts.releases, 'release')] : []),
	];
	return parts.join(' · ');
}

/** One line for the end of /review-pr-todo: how much happened since the last recap. Empty when nothing did. */
export async function recapTeaser() {
	const last = lastRecap();
	const since = last ?? defaultSince();
	const { merged, opened } = searches(since);
	const data = await graphql(`query {
		merged: search(query: "${merged}", type: ISSUE) { issueCount }
		opened: search(query: "${opened}", type: ISSUE) { issueCount }
		repository(owner: "${OWNER}", name: "${NAME}") { ${releasesQuery} }
	}`);
	const counts = { merged: data.merged.issueCount, opened: data.opened.issueCount, releases: releasesSince(data, since).length };
	if (!counts.merged && !counts.opened && !counts.releases) return '';
	const period = last ? `Depuis ton dernier récap (${ago(last)})` : `Ces ${DEFAULT_DAYS} derniers jours`;
	return `_${period} : ${summary(counts)}. Demande « quoi de neuf » pour le détail._`;
}

const TITLE = /^(\w+)(?:\(([^)]*)\))?(!)?:/;
const typeOf = (title) => TITLE.exec(title)?.[1]?.toLowerCase();
const scopesOf = (title) =>
	(TITLE.exec(title)?.[2] ?? '')
		.split(',')
		.map((scope) => scope.trim())
		.filter(Boolean);
const hasLabel = (pr, name) => pr.labels.nodes.some((label) => label.name === name);
// Public: changes what the apps receive, i.e. a published file under packages/ (tests are not published).
const isPublic = (pr) => pr.files.nodes.some(({ path }) => path.startsWith('packages/') && !path.endsWith('.spec.ts'));
function typeRank(pr) {
	const rank = TYPE_ORDER.indexOf(typeOf(pr.title));
	return rank === -1 ? TYPE_ORDER.length : rank;
}

// Most important topics, from objective signals only: breaking changes, deprecations, hot scopes.
function highlights(merged, opened) {
	const tagged = [...merged.map((pr) => ({ ...pr, open: false })), ...opened.map((pr) => ({ ...pr, open: true }))];
	const line = (icon, pr) => `- ${icon} [#${pr.number}](${pr.url}) ${escapeCell(pr.title)}${pr.open ? ' (ouverte)' : ''}`;
	const breaking = tagged.filter((pr) => hasLabel(pr, ':boom: Breaking change') || TITLE.exec(pr.title)?.[3]);
	const deprecations = tagged.filter((pr) => !breaking.includes(pr) && hasLabel(pr, ':skull: Deprecate'));
	const keyChanges = [...breaking.map((pr) => line('💥', pr)), ...deprecations.map((pr) => line('💀', pr))];
	const moreKeyChanges =
		keyChanges.length > MAX_KEY_CHANGES ? [`- et ${keyChanges.length - MAX_KEY_CHANGES} autres breaking changes ou dépréciations`] : [];

	const byScope = Map.groupBy(
		tagged.filter(isPublic).flatMap((pr) => scopesOf(pr.title).map((scope) => ({ scope, pr }))),
		({ scope }) => scope,
	);
	const hot = [...byScope]
		.filter(([, entries]) => entries.length >= HOT_TOPIC_MIN)
		.sort(([, a], [, b]) => b.length - a.length)
		.map(
			([scope, entries]) =>
				`- 🔥 **${scope}** : ${entries.length} PR (${entries.map(({ pr }) => `[#${pr.number}](${pr.url})`).join(', ')})`,
		);

	return [...keyChanges.slice(0, MAX_KEY_CHANGES), ...moreKeyChanges, ...hot.slice(0, MAX_HOT_TOPICS)];
}

const prLine = (pr) => `  - [#${pr.number}](${pr.url}) ${escapeCell(pr.title)}`;
// Public PRs listed one by one, internal ones (tooling, stories, docs, CI) only counted.
function section(title, prs, total) {
	const publicPrs = prs.filter(isPublic).sort((a, b) => typeRank(a) - typeRank(b));
	const internal = prs.filter((pr) => !isPublic(pr));
	const lines = ['', `**${title} (${total})**`, ''];
	if (publicPrs.length) {
		lines.push(`- Pour les applications (${publicPrs.length})`, ...publicPrs.slice(0, MAX_PER_GROUP).map(prLine));
		if (publicPrs.length > MAX_PER_GROUP) lines.push(`  - et ${publicPrs.length - MAX_PER_GROUP} autres`);
	}
	if (internal.length) {
		const types = [...new Set(internal.map((pr) => typeOf(pr.title) ?? 'autre'))].join(', ');
		lines.push(`- Interne (${internal.length}) : ${types}, sans détail`);
	}
	return lines;
}

/** Full recap since `sinceArg`, or since the last recap; then records now as the last recap. */
export async function recap(sinceArg) {
	const now = new Date().toISOString();
	const since = sinceArg ? new Date(sinceArg).toISOString() : (lastRecap() ?? defaultSince());
	const { merged, opened } = searches(since);
	const prFields = '... on PullRequest { number title url labels(first: 20) { nodes { name } } files(first: 100) { nodes { path } } }';
	const data = await graphql(`query {
		merged: search(query: "${merged} sort:updated-desc", type: ISSUE, first: 100) { issueCount nodes { ${prFields} } }
		opened: search(query: "${opened} sort:created-desc", type: ISSUE, first: 100) { issueCount nodes { ${prFields} } }
		repository(owner: "${OWNER}", name: "${NAME}") { ${releasesQuery} }
	}`);
	const releases = releasesSince(data, since);
	const counts = { merged: data.merged.issueCount, opened: data.opened.issueCount, releases: releases.length };

	const lines = [`**Depuis le ${formatDate(since)} (${ago(since)}) : ${summary(counts)}**`];
	if (releases.length) {
		lines.push('', `**Releases** : ${releases.map((release) => `[${release.tagName}](${release.url})`).join(', ')}`);
	}
	const topics = highlights(data.merged.nodes, data.opened.nodes);
	if (topics.length) lines.push('', '**À retenir**', '', ...topics);
	if (counts.merged) lines.push(...section('Mergées', data.merged.nodes, counts.merged));
	if (counts.opened) lines.push(...section('Ouvertes, hors draft', data.opened.nodes, counts.opened));
	if (!counts.merged && !counts.opened && !counts.releases) lines.push('', 'Rien de nouveau.');

	if (!sinceArg) saveRecap(now);
	return lines.join('\n');
}
