#!/usr/bin/env node
// Searches the organization's code for the terms extract-surface.mjs returns, and prints each hit with its surrounding lines.
// GitHub code search allows 10 requests per minute: queries are paced, and a rate-limit answer waits for the reset.
// Usage: node extract-surface.mjs <pr> --json | node .claude/skills/qa-luccasa-breaking-check/scripts/search-usages.mjs [--depth low|high] [--org LuccaSA] [--json]
// --depth (default low): low reads up to 60 of the files found for each term, high up to 300 (3 search pages, so 3 times the search time).
// Only default branches of indexed repositories are searched, and files over 384 KB are not.

import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const json = args.includes('--json');
const org = opt('--org', 'LuccaSA');
// The design system's own repositories use every class and input by definition: their hits say nothing about apps.
const EXCLUDED_REPO = new RegExp(opt('--exclude', `^${org}/(lucca-front|[\\w.-]*prisme[\\w.-]*|design-system[\\w.-]*)$`), 'i');
// Docs, changelogs and lockfiles cannot break.
const EXCLUDED_PATH = /(\.md|\.mdx|CHANGELOG[^/]*|package-lock\.json|yarn\.lock|\.snap)$/i;
const CONTEXT = 3;
const MAX_SNIPPETS_PER_FILE = 4;

// Both depths search every signal; high reads more of the files GitHub finds for each term.
const DEPTHS = {
	low: { maxFiles: 60, pages: 1 },
	high: { maxFiles: 300, pages: 3 },
};
const depth = opt('--depth', 'low');
if (!DEPTHS[depth]) throw new Error(`--depth must be one of ${Object.keys(DEPTHS).join(', ')}`);
const { maxFiles, pages } = DEPTHS[depth];

const report = JSON.parse(readFileSync(0, 'utf8'));
const searched = report.signals;

const gh = async (apiArgs) => {
	const { stdout } = await exec('gh', ['api', ...apiArgs], { maxBuffer: 64 * 1024 * 1024 });
	return JSON.parse(stdout);
};

// ---------------------------------------------------------------------------
// Code search, paced under the 10 requests / minute limit
// ---------------------------------------------------------------------------

let lastSearch = 0;
async function searchPage(query, page) {
	const q = `${query} org:${org} -repo:${org}/lucca-front -extension:md`;
	for (let attempt = 0; attempt < 3; attempt++) {
		const wait = lastSearch + 6500 - Date.now();
		if (wait > 0) await sleep(wait);
		lastSearch = Date.now();
		try {
			return await gh(['-X', 'GET', 'search/code', '-f', `q=${q}`, '-f', 'per_page=100', '-f', `page=${page}`]);
		} catch (e) {
			if (!/rate limit|403|429/i.test(String(e.stderr ?? e.message))) throw e;
			const { resources } = await gh(['rate_limit']);
			const resetIn = resources.code_search.reset * 1000 - Date.now();
			process.stderr.write(`rate limited, waiting ${Math.ceil(resetIn / 1000)} s\n`);
			await sleep(Math.max(resetIn, 0) + 1000);
		}
	}
	throw new Error(`search failed after retries: ${q}`);
}

// Each page is one search request: only fetch the next one when the previous was full.
async function search(query) {
	const first = await searchPage(query, 1);
	const items = [...first.items];
	let incomplete = first.incomplete_results;
	for (let page = 2; page <= pages && items.length < first.total_count && items.length === (page - 1) * 100; page++) {
		const next = await searchPage(query, page);
		items.push(...next.items);
		incomplete ||= next.incomplete_results;
	}
	return { total_count: first.total_count, incomplete_results: incomplete, items };
}

// ---------------------------------------------------------------------------
// File contents (REST API, 5000 requests / hour): only the lines around the term
// ---------------------------------------------------------------------------

const blobCache = new Map();
function blob(repo, sha) {
	const key = `${repo}@${sha}`;
	if (!blobCache.has(key)) {
		blobCache.set(
			key,
			gh([`repos/${repo}/git/blobs/${sha}`]).then((b) => Buffer.from(b.content, 'base64').toString('utf8')),
		);
	}
	return blobCache.get(key);
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Whole-token match: `u-clearLeft` must not match `pr-u-clearLeft`.
// A CSS class only matches as a class (`.x`, `class="… x"`, `[class.x]`), never as the element of the same name (`lu-user-picture {`).
const CLASS_PREFIX = String.raw`(?:\.|\bclass(?:Name)?\s*=\s*["'][^"']*?|\[class\.)`;
const matcher = (needle, classOnly) => new RegExp(`${classOnly ? CLASS_PREFIX : ''}(?<![\\w-])${escapeRe(needle)}(?![\\w-])`);

// Lines matching the needle, merged with their context when snippets overlap.
function snippets(content, re) {
	const all = content.split('\n');
	const hits = all.flatMap((l, i) => (re.test(l) ? [i] : []));
	const ranges = [];
	for (const i of hits) {
		const [from, to] = [Math.max(0, i - CONTEXT), Math.min(all.length - 1, i + CONTEXT)];
		const last = ranges.at(-1);
		if (last && from <= last.to + 1) last.to = to;
		else ranges.push({ from, to });
	}
	return {
		occurrences: hits.length,
		snippets: ranges.slice(0, MAX_SNIPPETS_PER_FILE).map(({ from, to }) => ({
			start: from + 1,
			lines: all.slice(from, to + 1).map((text, k) => `${from + k + 1}${hits.includes(from + k) ? '>' : ':'} ${text}`.slice(0, 240)),
		})),
	};
}

// A bounded pool: fetching every blob at once would trip the secondary rate limit.
async function pool(items, size, fn) {
	const out = [];
	let next = 0;
	await Promise.all(
		Array.from({ length: Math.min(size, items.length) }, async () => {
			while (next < items.length) {
				const i = next++;
				out[i] = await fn(items[i]);
			}
		}),
	);
	return out;
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

// A search entry is either a bare term (`listboxOption-content`) or a ready query (`"lu-x" "name"`).
const toQuery = (s) => (s.includes('"') ? s : `"${s}"`);
// The needle to show in context: the last quoted term of the query (the input name, the class…).
const needleOf = (s) => [...s.matchAll(/"([^"]+)"/g)].map((m) => m[1]).at(-1) ?? s;

const queries = [...new Set(searched.flatMap((s) => s.search))];
process.stderr.write(`depth ${depth}: ${queries.length} queries, about ${Math.ceil((queries.length * 6.5) / 60)} min\n`);

const byQuery = new Map();
for (const s of queries) {
	const res = await search(toQuery(s));
	const items = res.items.filter((it) => !EXCLUDED_REPO.test(it.repository.full_name) && !EXCLUDED_PATH.test(it.path));
	const kept = items.slice(0, maxFiles);
	const classOnly = searched.filter((sig) => sig.search.includes(s)).every((sig) => sig.kind === 'css-class-removed');
	const re = matcher(needleOf(s), classOnly);
	const files = await pool(kept, 8, async (it) => {
		const content = await blob(it.repository.full_name, it.sha);
		return { repo: it.repository.full_name, path: it.path, url: it.html_url, ...snippets(content, re) };
	});
	byQuery.set(s, {
		query: toQuery(s),
		total: res.total_count,
		// Incomplete when GitHub says so, when it caps at 100 hits, or when this script skipped files
		incomplete: res.incomplete_results || res.total_count > res.items.length || items.length > kept.length,
		// Tokenized search also matches files where the exact needle is absent (`foo-bar` matches `foo bar`)
		files: files.filter((f) => f.occurrences > 0),
	});
	process.stderr.write(`  ${toQuery(s)}: ${byQuery.get(s).files.length} files\n`);
}

// A signal with nothing to search (a DOM change with no class around it) was not checked: it must not read as green.
const results = searched.map((signal) => ({
	...signal,
	...(!signal.search.length && { unsearchable: true }),
	queries: signal.search.map((s) => byQuery.get(s)),
}));

const incomplete = results.some((r) => r.unsearchable || r.queries.some((q) => q.incomplete));
const out = { target: report.target, org, depth, incomplete, signals: results };

if (json) {
	console.log(JSON.stringify(out, null, 2));
} else {
	console.log(`${report.target} — usages in ${org}, depth ${depth}${incomplete ? ' (⚠️ incomplete search)' : ''}`);
	for (const r of results) {
		console.log(
			`\n## [${r.kind}] ${r.subject}${r.detail ? ` — ${r.detail}` : ''}${r.unsearchable ? ' (⚠️ nothing to search: not checked)' : ''}`,
		);
		for (const q of r.queries) {
			console.log(`\n### ${q.query}: ${q.files.length} files${q.incomplete ? ` (incomplete, ${q.total} hits on GitHub)` : ''}`);
			for (const f of q.files) {
				console.log(`\n${f.repo} ${f.path} (${f.occurrences}×)`);
				for (const sn of f.snippets) console.log(sn.lines.map((l) => `    ${l}`).join('\n'));
			}
		}
	}
}
