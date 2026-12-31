import { describe, expect, it } from 'vitest';
import { changedComponents, parseRelease, parseScssImports, previousStableTag, prevTagMismatch, syncCandidates } from './context.mjs';

const TAGS = ['v21.4.4', 'v22.0.0', 'v22.0.5', 'v22.1.0', 'v22.1.1', 'v22.1.3', 'v22.2.0-rc.1'];

describe('parseRelease', () => {
	it.each`
		input        | version     | type       | milestone
		${'22.1'}    | ${'22.1.0'} | ${'minor'} | ${'22.1'}
		${'v22.1.0'} | ${'22.1.0'} | ${'minor'} | ${'22.1'}
		${'23.0'}    | ${'23.0.0'} | ${'major'} | ${'23.0'}
		${'22.0.6'}  | ${'22.0.6'} | ${'patch'} | ${'22.0.6'}
	`('should read $input as a $type $version on milestone $milestone', ({ input, version, type, milestone }) => {
		const release = parseRelease(input);

		expect(release).toMatchObject({ version, type, milestone });
	});

	it('should refuse a version that is not a release number', () => {
		const input = '22';

		expect(() => parseRelease(input)).toThrow(/attendu/);
	});
});

describe('previousStableTag', () => {
	it('should skip a missing patch and the pre-releases when the release follows a gap', () => {
		const release = parseRelease('22.1.4');

		const prevTag = previousStableTag(TAGS, release);

		expect(prevTag).toBe('v22.1.3');
	});

	it('should take the last tag of the previous line when releasing a minor', () => {
		const release = parseRelease('22.2');

		const prevTag = previousStableTag(TAGS, release);

		expect(prevTag).toBe('v22.1.3');
	});
});

describe('prevTagMismatch', () => {
	it.each`
		input       | prevTag      | coherent
		${'22.1.4'} | ${'v22.1.3'} | ${true}
		${'22.2.1'} | ${'v22.1.3'} | ${false}
		${'22.2'}   | ${'v22.1.3'} | ${true}
		${'23.0'}   | ${'v22.1.3'} | ${true}
		${'23.0'}   | ${'v21.4.4'} | ${false}
	`('should judge $prevTag coherent=$coherent before $input', ({ input, prevTag, coherent }) => {
		const release = parseRelease(input);

		const mismatch = prevTagMismatch(release, prevTag);

		expect(mismatch === null).toBe(coherent);
	});
});

describe('changedComponents', () => {
	const changelogDirs = ['packages/ng/forms/textarea-input', 'packages/ng/box', 'packages/prisme/icon', 'packages/prisme/button'];

	it('should attribute a nested entrypoint, a SCSS folder and the icons to their CHANGELOG.md when they changed', () => {
		const changedFiles = [
			'packages/ng/forms/textarea-input/textarea-input.component.ts',
			'packages/scss/src/components/box/component.scss',
			'packages/icons/src/icons.json',
		];

		const components = changedComponents(changedFiles, changelogDirs);

		expect(components).toEqual({
			withChangelog: ['packages/ng/box', 'packages/ng/forms/textarea-input', 'packages/prisme/icon'],
			withoutChangelog: [],
		});
	});

	it('should list a component without CHANGELOG.md by its path and ignore specs and stories', () => {
		const changedFiles = [
			'packages/scss/src/components/boxDisclosure/index.scss',
			'packages/ng/box/box.spec.ts',
			'packages/ng/box/stories/basic.ts',
		];

		const components = changedComponents(changedFiles, changelogDirs);

		expect(components).toEqual({ withChangelog: [], withoutChangelog: ['packages/scss/src/components/boxDisclosure'] });
	});

	it.each`
		scssComponent      | importer                                                            | owner
		${'userTile'}      | ${'packages/ng/user/tile/user-tile.component.scss'}                 | ${'packages/ng/user/tile'}
		${'checkboxField'} | ${'packages/ng/forms/checkbox-input/checkbox-input.component.scss'} | ${'packages/ng/forms/checkbox-input'}
	`(
		'should attribute $scssComponent to $owner when no changelog shares its name but $importer uses it',
		({ scssComponent, importer, owner }) => {
			const changedFiles = [`packages/scss/src/components/${scssComponent}/index.scss`];
			const scssImporters = parseScssImports([`origin/master:${importer}:1:@use '@lucca-front/scss/src/components/${scssComponent}';`]);

			const components = changedComponents(changedFiles, [...changelogDirs, owner], scssImporters);

			expect(components).toEqual({ withChangelog: [owner], withoutChangelog: [] });
		},
	);

	it('should attribute a SCSS component to its same-named changelog and to every component importing it', () => {
		const changedFiles = ['packages/scss/src/components/segmentedControl/index.scss'];
		const scssImporters = parseScssImports([
			"origin/master:packages/ng/segmented-control/segmented-control.component.scss:1:@use '@lucca-front/scss/src/components/segmentedControl';",
			"origin/master:packages/ng/segmented-control-tabs/segmented-control-tabs.component.scss:1:@use '@lucca-front/scss/src/components/segmentedControl';",
		]);

		const components = changedComponents(
			changedFiles,
			[...changelogDirs, 'packages/ng/segmented-control', 'packages/ng/segmented-control-tabs'],
			scssImporters,
		);

		expect(components).toEqual({
			withChangelog: ['packages/ng/segmented-control', 'packages/ng/segmented-control-tabs'],
			withoutChangelog: [],
		});
	});

	it.each`
		changedFile                           | owner
		${'packages/prisme/tag/tag.ts'}       | ${'packages/ng/tag'}
		${'packages/ng/button/public-api.ts'} | ${'packages/prisme/button'}
	`('should attribute $changedFile to $owner when its own package keeps no changelog at that path', ({ changedFile, owner }) => {
		const changedFiles = [changedFile];

		const components = changedComponents(changedFiles, [...changelogDirs, 'packages/ng/tag']);

		expect(components).toEqual({ withChangelog: [owner], withoutChangelog: [] });
	});
});

describe('syncCandidates', () => {
	it('should keep the unreleased release branches above the patched line', () => {
		const release = parseRelease('22.1.4');

		const lines = syncCandidates(['22.0', '22.1', '22.2', '23.0', '22.10'], release, [...TAGS, 'v22.10.0']);

		expect(lines).toEqual(['22.2', '23.0']);
	});

	it('should keep the unreleased release branches above a released minor', () => {
		const release = parseRelease('22.2');

		const lines = syncCandidates(['22.1', '22.2', '23.0'], release, [...TAGS, 'v22.2.0']);

		expect(lines).toEqual(['23.0']);
	});
});
