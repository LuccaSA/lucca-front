#!/usr/bin/env node
// Publishes a migration skill for APM: writes its apm.yml and its row in the "Migrations" table of .github/skills/README.md.
// The row ends with the path to install, pinned on a release tag: --ref, else the tag the row already has, else vX.Y.0.
// The same path, in the "Installation" block of the skill's SKILL.md, gets the same tag.
// Run again, it changes nothing without --ref: an existing apm.yml, the text of an existing row and its tag are kept.
// Usage: node .claude/skills/release-migration-skill-writing/scripts/publish-skill.mjs --version 22.3 --summary "<what the migration covers>" [--ref v22.3.0]
// Run it from the root of lucca-front. --summary is only needed for a skill that has no row yet.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const arg = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const version = arg('--version');
const summary = arg('--summary');
if (!/^\d+\.\d+$/.test(version ?? '')) {
	console.error('Usage: publish-skill.mjs --version <major.minor> [--summary <text>] [--ref <tag>]');
	process.exit(2);
}
const fail = (message) => {
	console.error(message);
	process.exit(1);
};

// A major is migrated by lucca-front-migrate-X, a minor by lucca-front-migrate-X-Y.
const [major, minor] = version.split('.').map(Number);
const name = minor === 0 ? `lucca-front-migrate-${major}` : `lucca-front-migrate-${major}-${minor}`;
const range = minor === 0 ? `${major - 1}.x to ${major}.x` : `${major}.${minor - 1}.x to ${major}.${minor}.x`;

const skills = join(process.cwd(), '.github/skills');
const readmePath = join(skills, 'README.md');
if (!existsSync(join(skills, name, 'SKILL.md'))) {
	fail(`.github/skills/${name}/SKILL.md not found: write the skill first, and run this script from the root of lucca-front.`);
}

const rowStart = (skill) => `| [\`${skill}\`](${skill}/SKILL.md) |`;
const lines = readFileSync(readmePath, 'utf8').split('\n');
const index = lines.findIndex((line) => line.startsWith(rowStart(name)));
const last = lines.findLastIndex((line) => /^\| \[`lucca-front-migrate-\d+(-\d+)?`\]/.test(line));

const ref = arg('--ref') ?? lines[index]?.match(/Install: `[^`#]*#([^`]*)`\./)?.[1] ?? `v${major}.${minor}.0`;
if (!/^v\d+\.\d+\.\d+$/.test(ref)) {
	fail(`The row must be pinned on a release tag (vX.Y.Z), got "${ref}".`);
}
if (index < 0 && !summary) {
	fail(`${name} has no row in .github/skills/README.md yet: pass --summary "<what the migration covers>".`);
}
if (index < 0 && summary.includes('|')) {
	fail('--summary goes into a table cell: it cannot contain "|".');
}
if (index < 0 && last < 0) {
	fail('No lucca-front-migrate-* row found in .github/skills/README.md: the "Migrations" table has changed, add the row by hand.');
}

const manifest = join(skills, name, 'apm.yml');
if (existsSync(manifest)) {
	console.log(`kept     .github/skills/${name}/apm.yml`);
} else {
	writeFileSync(manifest, `name: ${name}\nversion: 1.0.0\ndescription: Migrates a project from Lucca Front ${range}\nauthor: Prisme\n`);
	console.log(`created  .github/skills/${name}/apm.yml`);
}

const install = `Install: \`LuccaSA/lucca-front/.github/skills/${name}#${ref}\`.`;
if (index >= 0) {
	const text = lines[index].replace(/\s*\|\s*$/, '').replace(/\s*Install: `[^`]*`\.$/, '');
	lines[index] = `${text} ${install} |`;
	console.log(`pinned   the ${name} row of .github/skills/README.md on ${ref}`);
} else {
	lines.splice(
		last + 1,
		0,
		`${rowStart(name)} Migrates your project from Lucca Front ${range} (${summary.replace(/\.$/, '')}). ${install} |`,
	);
	console.log(`added    the ${name} row to .github/skills/README.md, pinned on ${ref}`);
}
writeFileSync(readmePath, lines.join('\n'));

const skillPath = join(skills, name, 'SKILL.md');
const dependency = `- LuccaSA/lucca-front/.github/skills/${name}`;
const skill = readFileSync(skillPath, 'utf8').split('\n');
const block = skill.findIndex((line) => line.trim() === dependency || line.trim().startsWith(`${dependency}#`));
if (block < 0) {
	console.log(`skipped  .github/skills/${name}/SKILL.md: no "${dependency}" line to pin`);
} else {
	skill[block] = `${skill[block].slice(0, skill[block].indexOf('-'))}${dependency}#${ref}`;
	writeFileSync(skillPath, skill.join('\n'));
	console.log(`pinned   the install path of .github/skills/${name}/SKILL.md on ${ref}`);
}
