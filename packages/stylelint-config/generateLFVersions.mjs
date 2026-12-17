// Writes LFVersions.json: the due date of every Lucca Front milestone, keyed by normalised version.
// Run before publishing the package, so that the config reads the dates from disk, without any request at load time.
// Usage: node packages/stylelint-config/generateLFVersions.mjs (GITHUB_TOKEN is used when set, to avoid the rate limit)
import { writeFileSync } from 'node:fs';
import { normalizeVersion } from './LFVersions.mjs';

// The API caps page size at 100 and the repo already has >100 milestones, so paginate to the last
// page: every referenced version must resolve, not just the 100 most recent.
const PER_PAGE = 100;
const MAX_PAGES = 20; // Safety bound against an unbounded loop; far exceeds the milestone count.

const headers = { Accept: 'application/vnd.github+json' };

if (process.env.GITHUB_TOKEN) {
	headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
}

const versions = {};
let page = 1;
let hasMore = true;

while (hasMore && page <= MAX_PAGES) {
	const response = await fetch(
		`https://api.github.com/repos/LuccaSA/lucca-front/milestones?state=all&sort=due_on&direction=desc&per_page=${PER_PAGE}&page=${page}`,
		{ headers },
	);

	// A partial file would silently drop dates from the messages: keep the current one instead
	if (!response.ok) {
		console.error(`Could not fetch the milestones (HTTP ${response.status}), LFVersions.json is left unchanged.`);
		process.exit(1);
	}

	const milestones = await response.json();

	for (const milestone of milestones) {
		// due_on is already ISO 8601 UTC; store as-is (a locale string breaks new Date() outside en-US).
		// Skip milestones with no due date so they don't resolve to the epoch.
		if (milestone.title && milestone.due_on) {
			versions[normalizeVersion(milestone.title)] = milestone.due_on;
		}
	}

	hasMore = milestones.length === PER_PAGE;
	page++;
}

// Sorted keys keep the diff readable when the file is regenerated
const sorted = Object.fromEntries(Object.entries(versions).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true })));

writeFileSync(new URL('./LFVersions.json', import.meta.url), `${JSON.stringify(sorted, null, 2)}\n`, 'utf8');

console.info(`LFVersions.json: ${Object.keys(sorted).length} versions.`);
