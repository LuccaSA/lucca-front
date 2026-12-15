import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(import.meta.url), '..', '..', '..');
const skillDir = join(root, '.github/skills/_lucca-front/llms');
const manifestPath = join(root, '.github/skills/_lucca-front/versions.json');

export const STORYBOOK_URL = 'https://lucca-front.lucca.io';
export const PRISME_URL = 'https://prisme.lucca.io';

const TARGETS = {
	storybook: { outDir: '.storybook/public', pack: false, linkRemoteOnly: false },
	npm: { outDir: 'dist/ng', pack: true, linkRemoteOnly: false },
};

/**
 * Whether the committed skill covers `version`: a skill that follows the code covers whatever this
 * commit is tagged, a minor's skill its own minor or a technical minor it covers.
 */
export function skillCovers(manifest, version) {
	if (manifest.followsCode) return true;
	const minor = /^v?(\d+\.\d+)\./.exec(version)?.[1];
	return !!minor && (manifest.minor === minor || !!manifest.technicalMinors?.[minor]);
}

/**
 * Null when the committed skill can ship for `version`. Otherwise a tagged build, which the publish workflow
 * runs, throws so the release fails instead of going out without its docs; an untagged build gets a warning.
 */
export function checkShippable(manifest, { version, tag, skillPresent }) {
	let gap = null;
	if (!skillPresent) {
		gap = `.github/skills/_lucca-front/llms has no SKILL.md`;
	} else if (!skillCovers(manifest, version)) {
		gap = `the committed skill documents ${manifest.minor}, not ${version} (.github/skills/_lucca-front/versions.json)`;
	}
	if (!gap) return null;
	if (tag) throw new Error(`[llms] ${gap}: ${tag} would ship no LLM documentation`);
	return `::warning::[llms] ${gap}: this build ships no LLM documentation.`;
}

/** Design and UX-writing content follows ZeroHeight, not the code version: a target with `linkRemoteOnly` links it on the deploy instead of shipping it. */
export function isRemoteOnly(path) {
	return /\.design\.md$/.test(path) || path.startsWith('references/documentation/');
}

export function deployedSkillUrl(ref) {
	return `${STORYBOOK_URL}/${ref}/storybook/llms`;
}

export const RELATIVE_MD_PATH = /(?<![\w./])(?:\.\.?\/)+[^\s`)'"\]]+\.md/g;

/** Points every relative path of a skill file (`fileRel`, relative to the skill folder) that resolves to a remote-only file at `remoteBase`. */
export function rewriteRemoteLinks(content, fileRel, remoteBase) {
	const dir = posix.dirname(fileRel);
	return content.replace(RELATIVE_MD_PATH, (match) => {
		const resolved = posix.join(dir, match);
		return isRemoteOnly(resolved) ? `${remoteBase}/${resolved}` : match;
	});
}

export const COMPONENT_PAGE = /^references\/components\/([^/]+)\/\1\.md$/;

/** The one-line `> ` description the generator writes at the top of a component page, before its first section. */
export function readDescription(page) {
	return /^> (.+)$/m.exec(page.split(/^## /m)[0])?.[1].trim() ?? null;
}

/**
 * llms.txt index (llmstxt.org) over the skill's files, given as POSIX paths relative to the skill folder.
 * `descriptions` maps a component page to its description.
 */
export function renderIndex(minor, files, { ref, linkRemoteOnly, descriptions = {} }) {
	const href = (path) => (linkRemoteOnly && isRemoteOnly(path) ? `${deployedSkillUrl(ref)}/${path}` : `llms/${path}`);
	const link = (path) => `- [${path}](${href(path)})`;
	const components = files.filter((f) => COMPONENT_PAGE.test(f));
	const componentLink = (path) => {
		const description = descriptions[path];
		return `- [${COMPONENT_PAGE.exec(path)[1]}](${href(path)})${description ? `: ${description}` : ''}`;
	};
	const section = (title, prefix) => {
		const entries = files.filter((f) => f.startsWith(prefix));
		return entries.length ? [`## ${title}`, '', ...entries.map(link), ''] : [];
	};
	return [
		`# Lucca Front ${minor}`,
		'',
		`> Documentation of Lucca Front ${minor} (@lucca-front/ng, @lucca-front/scss, Prisme design system), written in French. To write code, pick the components that fit the need from their descriptions below, then read each one's page (API, deprecations, changelog) and the \`.component.md\` (examples) its "Related files" section lists. SKILL.md says how to resolve \`{version}\` in Storybook links, and what to read for design, CSS tokens and UX writing.`,
		'',
		'## Guide',
		'',
		link('SKILL.md'),
		'',
		'## Components',
		'',
		...components.map(componentLink),
		'',
		...section('Documentation', 'references/documentation/'),
		...section('Tools', 'references/tools/'),
		...section('Types', 'references/types/'),
		...section('Migrations', 'references/migrations.md'),
		...section('Patch fixes', 'fixes/'),
		'## Online',
		'',
		`- [Storybook](${STORYBOOK_URL}/${ref}/storybook/): components and stories at this version`,
		`- [Prisme](${PRISME_URL}): design system reference (ZeroHeight)`,
		'',
	].join('\n');
}

function listFiles(dir) {
	return readdirSync(dir, { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile())
		.map((entry) => relative(dir, join(entry.parentPath, entry.name)).split('\\').join('/'))
		.sort();
}

function currentTag() {
	try {
		return execFileSync('git', ['describe', '--tags', '--exact-match', 'HEAD'], {
			cwd: root,
			encoding: 'utf8',
			stdio: ['ignore', 'pipe', 'ignore'],
		}).trim();
	} catch {
		return null;
	}
}

function copyCodeOnly(skillDir, outDir, files, remoteBase) {
	const shipped = files.filter((f) => !isRemoteOnly(f));
	for (const file of shipped) {
		const dest = join(outDir, file);
		mkdirSync(dirname(dest), { recursive: true });
		if (file.endsWith('.md')) {
			writeFileSync(dest, rewriteRemoteLinks(readFileSync(join(skillDir, file), 'utf8'), file, remoteBase));
		} else {
			copyFileSync(join(skillDir, file), dest);
		}
	}
	return shipped.length;
}

function packedFiles(distDir) {
	const out = execFileSync('npm', ['pack', '--dry-run', '--json'], { cwd: distDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
	return JSON.parse(out)[0].files.map((f) => f.path);
}

function publish(targetName) {
	const target = TARGETS[targetName];
	if (!target) {
		throw new Error(`Unknown target "${targetName}", expected one of: ${Object.keys(TARGETS).join(', ')}`);
	}
	const outDir = join(root, target.outDir);
	if (target.pack && !existsSync(join(outDir, 'package.json'))) {
		throw new Error(`${target.outDir}/package.json not found, run the library build first`);
	}
	rmSync(join(outDir, 'llms.txt'), { force: true });
	rmSync(join(outDir, 'llms'), { recursive: true, force: true });

	const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
	const tag = currentTag();
	const ref = tag ?? 'master';
	const version = tag ?? `${manifest.minor}.0`;
	const warning = checkShippable(manifest, { version, tag, skillPresent: existsSync(join(skillDir, 'SKILL.md')) });
	if (warning) {
		console.log(warning);
		return;
	}

	const files = listFiles(skillDir);
	mkdirSync(outDir, { recursive: true });
	let shipped = files.length;
	if (target.linkRemoteOnly) {
		shipped = copyCodeOnly(skillDir, join(outDir, 'llms'), files, deployedSkillUrl(ref));
	} else {
		cpSync(skillDir, join(outDir, 'llms'), { recursive: true });
	}
	const documented = manifest.followsCode ? ref.replace(/^v/, '') : manifest.minor;
	const descriptions = Object.fromEntries(
		files.filter((f) => COMPONENT_PAGE.test(f)).map((f) => [f, readDescription(readFileSync(join(skillDir, f), 'utf8'))]),
	);
	writeFileSync(join(outDir, 'llms.txt'), renderIndex(documented, files, { ref, linkRemoteOnly: target.linkRemoteOnly, descriptions }));

	if (target.pack) {
		const packed = packedFiles(outDir);
		const missing = ['llms.txt', 'llms/SKILL.md'].filter((f) => !packed.includes(f));
		if (missing.length) {
			throw new Error(`${missing.join(', ')} written to ${target.outDir} but absent from the npm tarball, check "files" / .npmignore`);
		}
	}
	console.log(`[llms] ${version} → skill ${documented} (${shipped}/${files.length} files shipped) → ${target.outDir}/llms.txt + llms/`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	publish(process.argv[2]);
}
