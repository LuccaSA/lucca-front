#!/usr/bin/env node
/**
 * The deterministic part of the `release` skill: what a release of `<version>` is, where it comes from,
 * and what it touches. Prints one JSON object, or `{ "error": … }` with exit code 1.
 *
 * Usage: node scripts/release/context.mjs <version> [--no-fetch] [--sync-only]   (22.1, 22.1.0, v22.1.0, 22.0.6)
 * `--sync-only` only computes the `syncTargets`, even once the version is tagged: run it once the version is in `master`
 * (patch PR or release PR merged), since a release branch that contained `master` no longer does.
 */
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const REPO = 'LuccaSA/lucca-front';
const STABLE_TAG = /^v(\d+)\.(\d+)\.(\d+)$/;
const COMPONENT_SOURCES = ['packages/ng', 'packages/prisme', 'packages/scss/src/components', 'packages/icons'];
const NOT_SHIPPED = /\.spec\.ts$|\/stories\/|\/schematics\/|CHANGELOG\.md$/;

export function parseRelease(input) {
	const match = /^v?(\d+)\.(\d+)(?:\.(\d+))?$/.exec(input ?? '');
	if (!match) throw new Error(`« ${input} » : attendu une version 22.1, 22.1.0, v22.1.0 ou 22.0.6.`);
	const [major, minor, patch] = [Number(match[1]), Number(match[2]), Number(match[3] ?? 0)];
	const type = patch > 0 ? 'patch' : minor > 0 ? 'minor' : 'major';
	return {
		version: `${major}.${minor}.${patch}`,
		tag: `v${major}.${minor}.${patch}`,
		type,
		line: `${major}.${minor}`,
		milestone: type === 'patch' ? `${major}.${minor}.${patch}` : `${major}.${minor}`,
	};
}

function tagParts(tag) {
	return STABLE_TAG.exec(tag)?.slice(1).map(Number) ?? null;
}

export function compareTags(a, b) {
	const [pa, pb] = [tagParts(a), tagParts(b)];
	return pa[0] - pb[0] || pa[1] - pb[1] || pa[2] - pb[2];
}

/** The last stable tag strictly older than the release: never `Z-1`, a patch may have been skipped. */
export function previousStableTag(tags, release) {
	return (
		tags
			.filter((tag) => STABLE_TAG.test(tag) && compareTags(tag, release.tag) < 0)
			.sort(compareTags)
			.at(-1) ?? null
	);
}

export function prevTagMismatch(release, prevTag) {
	if (!prevTag) return 'aucun tag stable ne précède cette version.';
	const [major, minor] = tagParts(prevTag);
	const [releaseMajor, releaseMinor] = release.line.split('.').map(Number);
	const expected = {
		patch: major === releaseMajor && minor === releaseMinor,
		minor: major === releaseMajor,
		major: major === releaseMajor - 1,
	}[release.type];
	return expected
		? null
		: `${prevTag} ne précède pas logiquement un ${release.type} ${release.version} (premier patch d'une ligne sans tag ?).`;
}

function compactName(name) {
	return name.replace(/-/g, '').toLowerCase();
}

/** Changed shipped files → their CHANGELOG.md: the nearest one, else the other Angular package's; a SCSS component → its same-named one and those of its importers. */
export function changedComponents(changedFiles, changelogDirs, scssImporters = {}) {
	const withChangelog = new Set();
	const withoutChangelog = new Set();
	const nearestChangelog = (file) => changelogDirs.filter((dir) => file.startsWith(`${dir}/`)).sort((a, b) => b.length - a.length)[0];
	const angularChangelog = (file) =>
		nearestChangelog(file) ??
		nearestChangelog(file.replace(/^packages\/(ng|prisme)\//, (_, pkg) => `packages/${pkg === 'ng' ? 'prisme' : 'ng'}/`));
	const byCompactName = (name) => changelogDirs.filter((dir) => compactName(dir.split('/').at(-1)) === compactName(name));
	const byImport = (name) => (scssImporters[name] ?? []).map(angularChangelog).filter(Boolean);
	for (const file of changedFiles.filter((f) => !NOT_SHIPPED.test(f))) {
		const scss = /^packages\/scss\/src\/components\/([^/]+)\//.exec(file);
		const angular = /^packages\/(ng|prisme)\/([^/]+)\//.exec(file);
		let owners = [];
		let name = null;
		if (scss) {
			name = scss[0].slice(0, -1);
			owners = [...byCompactName(scss[1]), ...byImport(scss[1])];
		} else if (file.startsWith('packages/icons/')) {
			name = 'packages/icons';
			owners = byCompactName('icon');
		} else if (angular) {
			name = angular[0].slice(0, -1);
			const owner = angularChangelog(file);
			owners = owner ? [owner] : [];
		}
		if (!name) continue;
		if (owners.length) owners.forEach((dir) => withChangelog.add(dir));
		else withoutChangelog.add(name);
	}
	return { withChangelog: [...withChangelog].sort(), withoutChangelog: [...withoutChangelog].sort() };
}

/** `release/A.B` branches newer than the patched line and not released yet (no `vA.B.0`). */
export function syncCandidates(releaseBranchLines, release, tags) {
	const [major, minor] = release.line.split('.').map(Number);
	return releaseBranchLines
		.filter((line) => {
			const [a, b] = line.split('.').map(Number);
			return (a > major || (a === major && b > minor)) && !tags.includes(`v${line}.0`);
		})
		.sort((x, y) => compareTags(`v${x}.0`, `v${y}.0`));
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf-8' }).trim();
const lines = (text) =>
	text
		.split('\n')
		.map((l) => l.trim())
		.filter(Boolean);
const succeeds = (...args) => {
	try {
		git(...args);
		return true;
	} catch {
		return false;
	}
};
const gh = (...args) => JSON.parse(execFileSync('gh', args, { encoding: 'utf-8' }) || 'null');

/** `<ref>:packages/ng/user/tile/user-tile.component.scss:1:@use '@lucca-front/scss/src/components/userTile'` → `{ userTile: [file] }`. */
export function parseScssImports(grepLines) {
	const importers = {};
	for (const line of grepLines) {
		const match = /^[^:]+:([^:]+):\d+:.*@lucca-front\/scss\/src\/components\/([A-Za-z0-9]+)['"]/.exec(line);
		if (match) (importers[match[2]] ??= []).push(match[1]);
	}
	return importers;
}

function scssImporters(source) {
	try {
		return parseScssImports(
			lines(
				git(
					'grep',
					'-n',
					'-E',
					'@lucca-front/scss/src/components/[A-Za-z0-9]+[\'"]',
					source,
					'--',
					'packages/ng/*.scss',
					'packages/prisme/*.scss',
				),
			),
		);
	} catch (err) {
		if (err.status === 1) return {};
		throw err;
	}
}

function sourceBranch(release) {
	if (release.type !== 'patch') {
		const branch = `origin/release/${release.line}`;
		if (!succeeds('rev-parse', '--verify', '--quiet', branch)) throw new Error(`${branch} n'existe pas.`);
		return branch;
	}
	const masterTag = git('describe', '--tags', '--abbrev=0', '--match', 'v*', '--exclude', '*-*', 'origin/master');
	if (masterTag.startsWith(`v${release.line}.`)) return 'origin/master';
	const lts = `origin/v${release.line}-lts`;
	if (succeeds('rev-parse', '--verify', '--quiet', lts)) return lts;
	throw new Error(`ni origin/master (ligne de ${masterTag}) ni ${lts} ne publient la ligne ${release.line}.`);
}

function syncTargetsOf(release, source, tags) {
	return source === 'origin/master' || release.type !== 'patch' // A patch from vX.Y-lts backports a fix already on master
		? syncCandidates(
				lines(git('branch', '-r', '--list', 'origin/release/*')).map((b) => b.replace('origin/release/', '')),
				release,
				tags,
			)
				.filter((line) => !succeeds('merge-base', '--is-ancestor', 'origin/master', `origin/release/${line}`))
				.map((line) => {
					const open = gh(
						'pr',
						'list',
						'-R',
						REPO,
						'--base',
						`release/${line}`,
						'--state',
						'open',
						'--limit',
						'500',
						'--json',
						'number,headRefName,url',
					);
					const existing = open.find((pr) => pr.headRefName.startsWith('chore/sync')) ?? null;
					return {
						base: `release/${line}`,
						branch: `chore/sync-${release.version}-to-${line}`,
						existingPr: existing && { number: existing.number, url: existing.url },
					};
				})
		: [];
}

export function releaseContext(input, { fetch = true, syncOnly = false } = {}) {
	const release = parseRelease(input);
	if (fetch) git('fetch', '--quiet', 'origin', '--tags', '--prune');
	if (syncOnly) {
		const source = sourceBranch(release);
		return { version: release.version, source, syncTargets: syncTargetsOf(release, source, lines(git('tag', '-l', 'v*'))) };
	}

	const milestones = lines(
		execFileSync('gh', ['api', `repos/${REPO}/milestones`, '--paginate', '--jq', '.[] | "\\(.number)\\t\\(.title)"'], {
			encoding: 'utf-8',
		}),
	).map((row) => {
		const [number, title] = row.split('\t');
		return { number: Number(number), title };
	});
	const milestone = milestones.find((m) => m.title === release.milestone);
	if (!milestone) throw new Error(`le milestone ${release.milestone} n'existe pas ou est fermé.`);

	const source = sourceBranch(release);
	const tags = lines(git('tag', '-l', 'v*'));
	if (tags.includes(release.tag)) throw new Error(`${release.tag} existe déjà : cette version est sortie.`);
	const prevTag = previousStableTag(tags, release);
	const mismatch = prevTagMismatch(release, prevTag);
	if (mismatch) throw new Error(mismatch);
	if (!succeeds('merge-base', '--is-ancestor', prevTag, source)) throw new Error(`${source} ne contient pas ${prevTag} : branche périmée.`);

	const changelogDirs = lines(git('ls-tree', '-r', '--name-only', source, '--', 'packages'))
		.filter((f) => f.endsWith('/CHANGELOG.md') && !f.includes('node_modules'))
		.map((f) => f.slice(0, -'/CHANGELOG.md'.length));
	const components = changedComponents(
		lines(git('diff', '--name-only', `${prevTag}..${source}`, '--', ...COMPONENT_SOURCES)),
		changelogDirs,
		scssImporters(source),
	);

	const syncTargets = syncTargetsOf(release, source, tags);

	const releasePr =
		release.type === 'patch'
			? null
			: (gh(
					'pr',
					'list',
					'-R',
					REPO,
					'--head',
					`release/${release.line}`,
					'--base',
					'master',
					'--state',
					'open',
					'--json',
					'number,url,isDraft',
				)[0] ?? null);

	return {
		...release,
		milestone: { title: milestone.title, number: milestone.number },
		source,
		prevTag,
		components,
		changelogBranch: `docs/components-changelog-${release.version}`,
		syncTargets,
		releasePr,
	};
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
	try {
		const [input] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
		console.log(
			JSON.stringify(
				releaseContext(input, { fetch: !process.argv.includes('--no-fetch'), syncOnly: process.argv.includes('--sync-only') }),
				null,
				'\t',
			),
		);
	} catch (err) {
		console.log(JSON.stringify({ error: err.message }));
		process.exit(1);
	}
}
