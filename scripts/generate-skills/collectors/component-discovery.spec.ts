import { describe, expect, it, vi } from 'vitest';
import { discoverComponents, MetadataMap } from './component-discovery';
import { restrictToStoryFamily } from './storybook';
import { StorybookGroup, VersionConfig } from '../types';

vi.mock('./git-snapshot', () => ({ listDirsAtTag: () => ['date/', 'date2/'] }));

const version = { source: 'HEAD' } as VersionConfig;

/** The calendar group as the Storybook index builds it: the lu-calendar and lu-calendar2 families share its component segment. */
function calendarGroup(): StorybookGroup {
	const docsEntries = ['Documentation/Forms/Date/Calendar', 'Documentation/Forms/Date2/Calendar'].map((title, i) => ({ id: `d${i}`, title, url: `docs-${i}` }));
	return {
		storybookName: 'Calendar',
		slug: 'calendar',
		category: 'Forms',
		stories: ['Documentation/Forms/Date/Calendar', 'Documentation/Forms/Date2/Calendar', 'Documentation/Forms/Date2/Calendar/HTML'].map((title, i) => ({
			id: `s${i}`,
			name: `S${i}`,
			title,
			url: '',
			importPath: '',
			framework: 'angular',
			frameworkConfident: true,
		})),
		docsEntry: docsEntries[0],
		docsEntries,
	};
}

const metadata: MetadataMap = {
	calendar: { ngPackageOverride: 'date', ngSelectors: ['lu-calendar'], storybookFamily: 'Documentation/Forms/Date/Calendar' },
	calendar2: { ngPackageOverride: 'date2', ngSelectors: ['lu-calendar2'], storybookFamily: 'Documentation/Forms/Date2/Calendar' },
};

function discover(meta: MetadataMap) {
	vi.spyOn(console, 'log').mockImplementation(() => {});
	const storybookMap = new Map([['calendar', calendarGroup()]]);
	return { storybookMap, components: discoverComponents(storybookMap, version, meta) };
}

describe('discoverComponents', () => {
	describe('a component with no Storybook group of its own', () => {
		it('borrows the group holding a story of its storybookFamily', () => {
			const { components } = discover(metadata);

			expect(components.find(({ slug }) => slug === 'calendar2')?.entry).toMatchObject({
				storybookSlug: 'calendar',
				storybookFamily: 'Documentation/Forms/Date2/Calendar',
				category: 'Forms',
				ngPackage: 'date2',
			});
		});

		it('keeps only the stories and the docs of its family from the borrowed group', () => {
			const { storybookMap, components } = discover(metadata);
			const { entry } = components.find(({ slug }) => slug === 'calendar2')!;

			const group = restrictToStoryFamily(storybookMap.get(entry.storybookSlug!) ?? null, entry.storybookFamily, 'calendar2');

			expect(group!.stories.map(({ title }) => title)).toEqual(['Documentation/Forms/Date2/Calendar', 'Documentation/Forms/Date2/Calendar/HTML']);
			expect(group!.docsEntry?.title).toBe('Documentation/Forms/Date2/Calendar');
		});

		it('has no Storybook group when its storybookFamily matches no story', () => {
			const { components } = discover({ ...metadata, calendar2: { ...metadata.calendar2, storybookFamily: 'Documentation/Forms/Gone/Calendar' } });

			expect(components.find(({ slug }) => slug === 'calendar2')?.entry).toMatchObject({ storybookSlug: undefined, category: 'Unknown' });
		});
	});
});
