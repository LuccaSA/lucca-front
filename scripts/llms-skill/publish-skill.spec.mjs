import { readdirSync, readFileSync } from 'node:fs';
import { join, posix, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import {
	checkShippable,
	COMPONENT_PAGE,
	deployedSkillUrl,
	isRemoteOnly,
	readDescription,
	RELATIVE_MD_PATH,
	renderIndex,
	rewriteRemoteLinks,
	skillCovers,
} from './publish-skill.mjs';

const repoRoot = resolve(fileURLToPath(import.meta.url), '..', '..', '..');
const skillDir = join(repoRoot, '.github/skills/_lucca-front/llms');
const manifest = JSON.parse(readFileSync(join(repoRoot, '.github/skills/_lucca-front/versions.json'), 'utf8'));

describe('skillCovers', () => {
	const skill22 = { minor: '22.0' };
	const skill21 = { minor: '21.3', technicalMinors: { 21.4: { reason: 'compatibilité Angular 22' } } };
	const codeSkill = { minor: '22.1', followsCode: true };

	it.each`
		skill        | version           | expected
		${codeSkill} | ${'v22.2.0'}      | ${true}
		${codeSkill} | ${'v23.0.0'}      | ${true}
		${codeSkill} | ${'master'}       | ${true}
		${skill22}   | ${'v22.0.5'}      | ${true}
		${skill22}   | ${'22.0.0'}       | ${true}
		${skill22}   | ${'v22.1.0-rc.1'} | ${false}
		${skill22}   | ${'v99.0.0'}      | ${false}
		${skill22}   | ${'master'}       | ${false}
		${skill21}   | ${'v21.4.2'}      | ${true}
		${skill21}   | ${'v21.3.1'}      | ${true}
	`('$version against the $skill.minor skill: $expected', ({ skill, version, expected }) => {
		expect(skillCovers(skill, version)).toBe(expected);
	});

	it('is given a manifest whose minor the committed skill documents', () => {
		expect(skillCovers(manifest, `${manifest.minor}.0`)).toBe(true);
		expect(readdirSync(skillDir)).toContain('SKILL.md');
	});
});

describe('checkShippable', () => {
	const skill22 = { minor: '22.0' };

	it('lets a covered version through', () => {
		expect(checkShippable(skill22, { version: 'v22.0.5', tag: 'v22.0.5', skillPresent: true })).toBeNull();
	});

	it('fails a tagged release the skill does not cover, so it is not published without its docs', () => {
		expect(() => checkShippable(skill22, { version: 'v22.1.0', tag: 'v22.1.0', skillPresent: true })).toThrow(
			/documents 22\.0, not v22\.1\.0/,
		);
	});

	it('fails a tagged release whose skill folder has no SKILL.md', () => {
		expect(() => checkShippable(skill22, { version: 'v22.0.5', tag: 'v22.0.5', skillPresent: false })).toThrow(/no SKILL\.md/);
	});

	it('only warns on an untagged build', () => {
		expect(checkShippable(skill22, { version: '22.1.0', tag: null, skillPresent: true })).toMatch(/^::warning::\[llms\] /);
	});
});

const files = readdirSync(skillDir, { recursive: true, withFileTypes: true })
	.filter((entry) => entry.isFile())
	.map((entry) => relative(skillDir, join(entry.parentPath, entry.name)).split('\\').join('/'));
const remote = deployedSkillUrl('v22.0.5');

describe('renderIndex', () => {
	const localLinks = (index) => [...index.matchAll(/\]\(llms\/([^)]+)\)/g)].map(([, path]) => path);

	it('links only files that exist in the skill', () => {
		const links = localLinks(renderIndex(manifest.minor, files, { ref: 'master', linkRemoteOnly: false }));

		expect(links.filter((path) => !files.includes(path))).toEqual([]);
	});

	it('links the guide and each component entry once', () => {
		const links = localLinks(renderIndex(manifest.minor, files, { ref: 'master', linkRemoteOnly: false }));

		expect(links).toContain('SKILL.md');
		expect(links).toContain('references/components/button/button.md');
		expect(links).not.toContain('references/components/button/button.design.md');
		expect(new Set(links).size).toBe(links.length);
	});

	it('names each component by its slug, followed by its description', () => {
		const index = renderIndex(manifest.minor, files, {
			ref: 'master',
			linkRemoteOnly: false,
			descriptions: { 'references/components/button/button.md': 'Triggers an action.' },
		});

		expect(index).toContain('- [button](llms/references/components/button/button.md): Triggers an action.\n');
		expect(index).toContain('- [callout](llms/references/components/callout/callout.md)\n');
	});

	it('links remote-only files on the deploy of the ref when they are not shipped', () => {
		const index = renderIndex(manifest.minor, files, { ref: 'v22.0.5', linkRemoteOnly: true });

		expect(localLinks(index).filter(isRemoteOnly)).toEqual([]);
		expect(index).toContain(`](${remote}/references/documentation/`);
		expect(index).toContain('](https://lucca-front.lucca.io/v22.0.5/storybook/)');
		expect(index).toContain('](https://prisme.lucca.io)');
	});
});

describe('readDescription', () => {
	it('reads the description above the first section, after the table of contents', () => {
		expect(readDescription('# button\n\n**Sommaire**\n\n- Import\n\n> Triggers an action.\n\n## Import\n\n> Not this one.\n')).toBe(
			'Triggers an action.',
		);
	});

	it('finds none on a page without one', () => {
		expect(readDescription('# button\n\n## Import\n\n> Not this one.\n')).toBeNull();
	});

	it('finds one on every component page of the committed skill, which llms.txt lists it with', () => {
		const missing = files.filter((f) => COMPONENT_PAGE.test(f)).filter((f) => !readDescription(readFileSync(join(skillDir, f), 'utf8')));

		expect(missing).toEqual([]);
	});
});

describe('rewriteRemoteLinks', () => {
	it.each`
		file                                        | content                                                | expected
		${'references/components/button/button.md'} | ${'[Design](./button.design.md)'}                      | ${`[Design](${remote}/references/components/button/button.design.md)`}
		${'references/components/button/button.md'} | ${'[Code](./button.component.md)'}                     | ${'[Code](./button.component.md)'}
		${'SKILL.md'}                               | ${'`./references/documentation/<dossier>/<slug>.md`'}  | ${`\`${remote}/references/documentation/<dossier>/<slug>.md\``}
		${'SKILL.md'}                               | ${'`./references/components/<slug>/<slug>.design.md`'} | ${`\`${remote}/references/components/<slug>/<slug>.design.md\``}
		${'SKILL.md'}                               | ${'`./references/tools/<slug>.md`'}                    | ${'`./references/tools/<slug>.md`'}
	`('rewrites $content in $file', ({ file, content, expected }) => {
		expect(rewriteRemoteLinks(content, file, remote)).toBe(expected);
	});

	it('leaves every relative path of a shipped file of the committed skill on a shipped file', () => {
		const shipped = files.filter((file) => !isRemoteOnly(file));
		const dangling = shipped
			.filter((file) => file.endsWith('.md'))
			.flatMap((file) =>
				[...rewriteRemoteLinks(readFileSync(join(skillDir, file), 'utf8'), file, remote).matchAll(RELATIVE_MD_PATH)]
					.map(([path]) => posix.join(posix.dirname(file), path))
					.filter((target) => !target.includes('<') && !shipped.includes(target))
					.map((target) => `${file} → ${target}`),
			);

		expect(dangling).toEqual([]);
	});
});
