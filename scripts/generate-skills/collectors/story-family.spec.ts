import { describe, expect, it, vi } from 'vitest';
import { collectStoryFamilies, restrictToStoryFamily } from './storybook';
import { StorybookGroup } from '../types';

function group(titles: string[], ...docsTitles: string[]): StorybookGroup {
	const docsEntries = docsTitles.map((title, i) => ({ id: `d${i}`, title, url: '' }));
	return {
		storybookName: 'Checkbox',
		slug: 'checkbox',
		category: 'Forms',
		stories: titles.map((title, i) => ({ id: `s${i}`, name: `S${i}`, title, url: '', importPath: '', framework: 'angular', frameworkConfident: true })),
		docsEntry: docsEntries[0] ?? null,
		docsEntries,
	};
}

/**
 * `groupStoriesByComponent` keys on the component segment of the title, so two unrelated families
 * whose segment matches collapse into one group — which is how the `checkbox` page documented a
 * filter pill under `## Angular`.
 */
describe('restrictToStoryFamily', () => {
	it('drops the stories of another family', () => {
		const g = restrictToStoryFamily(group(['Documentation/Forms/Checkbox/Basic', 'Documentation/Forms/FiltersPills/Checkbox/Angular']), 'Documentation/Forms/Checkbox', 'checkbox');

		expect(g!.stories.map((s) => s.title)).toEqual(['Documentation/Forms/Checkbox/Basic']);
	});

	it('cuts at the component segment, so the framework siblings survive', () => {
		const g = restrictToStoryFamily(group(['Documentation/Actions/Button/Angular/Basic', 'Documentation/Actions/Button/HTML&CSS/Basic']), 'Documentation/Actions/Button/Angular', 'button');

		expect(g!.stories).toHaveLength(2);
	});

	it('does not read a full story title as a family prefix', () => {
		// Cutting at the component segment, not the literal prefix: the latter left data-table with 1 of 30.
		const titles = ['Documentation/Listings/Data table/Angular/Basic', 'Documentation/Listings/Data table/Angular/Sortable', 'Documentation/Listings/Data table/HTML&CSS/Basic'];
		const g = restrictToStoryFamily(group(titles), 'Documentation/Listings/Data table/Angular/Basic', 'data-table');

		expect(g!.stories).toHaveLength(3);
	});

	it('keeps the group untouched when no family is declared — grouping is the useful default', () => {
		const g = group(['Documentation/Forms/Checkbox/Basic']);
		expect(restrictToStoryFamily(g, undefined, 'checkbox')).toBe(g);
	});

	it('ignores a family that matches nothing rather than emptying the page', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const g = group(['Documentation/Forms/Checkbox/Basic']);

		expect(restrictToStoryFamily(g, 'Documentation/Gone/Away', 'checkbox')).toBe(g);
		expect(warn).toHaveBeenCalled();
		warn.mockRestore();
	});

	it('drops a docs entry that belongs to the family it filtered out', () => {
		const g = restrictToStoryFamily(
			group(['Documentation/Forms/Checkbox/Basic', 'Documentation/Forms/FiltersPills/Checkbox/Angular'], 'Documentation/Forms/FiltersPills/Checkbox'),
			'Documentation/Forms/Checkbox',
			'checkbox',
		);

		expect(g!.docsEntry).toBeNull();
	});

	it('links the docs entry of its own family when the group keeps the other one first', () => {
		// The calendar group holds the lu-calendar and lu-calendar2 families: its first docs entry is lu-calendar's.
		const titles = ['Documentation/Forms/Date/Calendar', 'Documentation/Forms/Date2/Calendar', 'Documentation/Forms/Date2/Calendar/HTML'];
		const g = restrictToStoryFamily(group(titles, ...titles), 'Documentation/Forms/Date2/Calendar', 'calendar2');

		expect(g!.docsEntry?.title).toBe('Documentation/Forms/Date2/Calendar');
	});

	it('links the docs entry of its own family even when every story belongs to it', () => {
		const g = restrictToStoryFamily(
			group(['Documentation/Forms/Date2/Calendar'], 'Documentation/Forms/Date/Calendar', 'Documentation/Forms/Date2/Calendar'),
			'Documentation/Forms/Date2/Calendar',
			'calendar2',
		);

		expect(g!.docsEntry?.title).toBe('Documentation/Forms/Date2/Calendar');
	});
});

/** A component documented under several names is split into groups that match no component, and were skipped. */
describe('collectStoryFamilies', () => {
	const tableCard = group(['Documentation/Listings/Table/Card'], 'Documentation/Listings/Table/Card');
	const card2 = group(['Documentation/Structure/Card2/Angular/Basic', 'Documentation/Structure/Card2/HTML&CSS/Basic'], 'Documentation/Structure/Card2/Angular/Basic');
	const index = new Map([
		['card', tableCard],
		['card2', card2],
	]);

	it('gathers the families in their order, and links to the docs page of the first', () => {
		const g = collectStoryFamilies(index, tableCard, ['Documentation/Structure/Card2', 'Documentation/Listings/Table/Card'], 'card');

		expect(g!.stories.map((s) => s.title)).toEqual([...card2.stories, ...tableCard.stories].map((s) => s.title));
		expect(g!.docsEntry).toBe(card2.docsEntry);
	});

	it('takes the sub-titles of a family, and prefers the docs page of the component', () => {
		const skeleton = group(['Documentation/Loaders/Skeleton'], 'Documentation/Loaders/Skeleton');
		const text = group(['Documentation/Loaders/Skeleton/Skeleton Text'], 'Documentation/Loaders/Skeleton/Skeleton Text');
		const other = group(['Documentation/Loaders/SkeletonLegacy']);
		const g = collectStoryFamilies(
			new Map([
				['skeleton-text', text],
				['skeletonlegacy', other],
				['skeleton', skeleton],
			]),
			skeleton,
			['Documentation/Loaders/Skeleton'],
			'skeleton',
		);

		expect(g!.stories).toEqual([...skeleton.stories, ...text.stories]);
		expect(g!.docsEntry).toBe(skeleton.docsEntry);
	});

	it('skips a family this version does not have', () => {
		const g = collectStoryFamilies(new Map([['card', tableCard]]), tableCard, ['Documentation/Structure/Card2', 'Documentation/Listings/Table/Card'], 'card');

		expect(g!.stories).toEqual(tableCard.stories);
		expect(g!.docsEntry).toBe(tableCard.docsEntry);
	});

	it('keeps the group when no family matches, rather than emptying the page', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

		expect(collectStoryFamilies(index, tableCard, ['Documentation/Gone/Away'], 'card')).toBe(tableCard);
		expect(warn).toHaveBeenCalled();
		warn.mockRestore();
	});
});
