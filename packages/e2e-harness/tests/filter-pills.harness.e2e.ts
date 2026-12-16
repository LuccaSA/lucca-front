import { expect, test, type Page } from '@playwright/test';
import { LuCheckboxFilterPillHarness, LuFilterBarHarness, LuFilterPillHarness } from '../src/filter-pills/index.ts';
import { openStory, openStoryInFrame, type StoryArgs } from './story.ts';
import {
	FILTER_BAR_STORY,
	FILTER_PILLS_CHECKBOX_STORY,
	FILTER_PILLS_DATE_DEFAULT_VALUE_STORY,
	FILTER_PILLS_DATE_STORY,
	FILTER_PILLS_SELECT_DEFAULT_VALUE_STORY,
	FILTER_PILLS_STORY,
} from './stories.ts';

const SIMPLE_LABEL = 'Legume (simple)';
const MULTI_LABEL = 'Légume (multi)';
const CHECKBOX_LABEL = 'Inclure les collaborateurs partis';

// The date stories display dates in `fr-FR`: pinning the browser as well keeps the days the tests
// ask for, which are built in the browser's zone, the days the stories show.
test.use({ locale: 'fr-FR', timezoneId: 'Europe/Paris' });

/**
 * Opens a story on a fixed today: a range pill's calendars open on the current month and are paged
 * from there, so the days the tests pick stay a few clicks away whenever the suite runs.
 */
async function openOnDecember15(page: Page, storyId: string, args: StoryArgs = {}): Promise<void> {
	await page.clock.setFixedTime(new Date('2026-12-15T12:00:00+01:00'));
	await openStory(page, storyId, args);
}

/** The `n`-th pill of the page, for the pills whose label is no way to find them. */
function nthPill(page: Page, index: number): LuFilterPillHarness {
	return LuFilterPillHarness.from(page.locator('lu-filter-pill').nth(index));
}

test.describe('LuFilterPillHarness', () => {
	test('finds a pill by its label and reads it empty', async ({ page }) => {
		await openStory(page, FILTER_PILLS_STORY);

		const pill = LuFilterPillHarness.byLabel(page, SIMPLE_LABEL);

		expect(await pill.label()).toBe(SIMPLE_LABEL);
		expect(await pill.value()).toBeNull();
		expect(await pill.hasValue()).toBe(false);
		expect(await pill.isDefault()).toBe(false);
		expect(await pill.isDisabled()).toBe(false);
		expect(await pill.isOpen()).toBe(false);
	});

	test('finds a pill by a test id carried by the pill element', async ({ page }) => {
		await openStory(page, FILTER_PILLS_STORY);
		// No story sets one, so the test puts it where a consumer would: on the `lu-filter-pill` itself.
		await page
			.locator('lu-filter-pill')
			.nth(2)
			.evaluate((element) => element.setAttribute('data-testid', 'vegetable'));

		const pill = LuFilterPillHarness.byTestId(page, 'vegetable');

		expect(await pill.label()).toBe(SIMPLE_LABEL);
	});

	test('opens and closes a pill', async ({ page }) => {
		await openStory(page, FILTER_PILLS_STORY);
		const pill = LuFilterPillHarness.byLabel(page, SIMPLE_LABEL);

		await pill.open();
		expect(await pill.isOpen()).toBe(true);

		await pill.close();
		expect(await pill.isOpen()).toBe(false);
	});

	test('picks a value through the wrapped simple select, which closes the pill', async ({ page }) => {
		await openStory(page, FILTER_PILLS_STORY);
		const pill = LuFilterPillHarness.byLabel(page, SIMPLE_LABEL);

		await (await pill.simpleSelect()).selectOption('Aubergine');

		await expect.poll(() => pill.value()).toBe('Aubergine');
		expect(await pill.label()).toBe(SIMPLE_LABEL);
		expect(await pill.hasValue()).toBe(true);
		expect(await pill.isOpen()).toBe(false);

		// The pill opens again for a second pick: the select is reached anew through it.
		await (await pill.simpleSelect()).selectOption('Carotte');
		await expect.poll(() => pill.value()).toBe('Carotte');
	});

	test('clears a filled pill through its clear button', async ({ page }) => {
		await openStory(page, FILTER_PILLS_STORY);
		const pill = LuFilterPillHarness.byLabel(page, SIMPLE_LABEL);
		expect(await pill.canClear()).toBe(false);
		await (await pill.simpleSelect()).selectOption('Aubergine');
		await expect.poll(() => pill.canClear()).toBe(true);

		await pill.clear();

		await expect.poll(() => pill.hasValue()).toBe(false);
		expect(await pill.value()).toBeNull();
		expect(await pill.canClear()).toBe(false);
	});

	test('offers no clear button on a pill that is not clearable', async ({ page }) => {
		await openStory(page, FILTER_PILLS_STORY, { clearable: false });
		const pill = LuFilterPillHarness.byLabel(page, SIMPLE_LABEL);

		await (await pill.simpleSelect()).selectOption('Aubergine');

		await expect.poll(() => pill.value()).toBe('Aubergine');
		expect(await pill.canClear()).toBe(false);
	});

	test('displays the single value of a multi select pill', async ({ page }) => {
		await openStory(page, FILTER_PILLS_STORY);
		const pill = LuFilterPillHarness.byLabel(page, MULTI_LABEL);

		await (await pill.multiSelect()).selectOption('Artichaut');
		await pill.close();

		await expect.poll(() => pill.value()).toBe('Artichaut');
		expect(await pill.label()).toBe(MULTI_LABEL);
	});

	test('keeps the pill open while picking several values, and reads them on its multi select', async ({ page }) => {
		await openStory(page, FILTER_PILLS_STORY);
		// Through its position: once it holds two values, the pill no longer shows its label at all.
		const pill = nthPill(page, 1);
		const select = await pill.multiSelect();

		await select.selectOption('Artichaut');
		await select.selectOption('Aubergine');

		expect(await pill.isOpen()).toBe(true);
		await expect.poll(() => select.selectedLabels()).toEqual(['Artichaut', 'Aubergine']);
	});

	test('displays the count of a multi select pill holding several values, in place of its label', async ({ page }) => {
		await openStory(page, FILTER_PILLS_STORY);
		const pill = nthPill(page, 1);
		const select = await pill.multiSelect();
		await select.selectOption('Artichaut');
		await select.selectOption('Aubergine');

		await pill.close();

		await expect.poll(() => pill.value()).toBe('2 légumes');
		expect(await pill.label()).toBe('2 légumes');
		expect(await pill.isOpen()).toBe(false);
	});

	test('searches the options of a multi select pill', async ({ page }) => {
		await openStory(page, FILTER_PILLS_STORY);
		const select = await LuFilterPillHarness.byLabel(page, MULTI_LABEL).multiSelect();

		await select.search('Bet');

		await expect.poll(() => select.panel().optionLabels()).toEqual(['Betterave']);
	});

	test('reports a disabled pill holding a value, which cannot be cleared', async ({ page }) => {
		await openStory(page, FILTER_PILLS_STORY, { disabled: true, label: 'Fruit' });

		const pill = LuFilterPillHarness.byLabel(page, 'Fruit (multi)');

		expect(await pill.isDisabled()).toBe(true);
		expect(await pill.value()).toBe('Artichaut');
		expect(await pill.canClear()).toBe(false);
	});

	test('reports a pill holding its default value as default, and not clearable', async ({ page }) => {
		await openStory(page, FILTER_PILLS_SELECT_DEFAULT_VALUE_STORY);
		// `Légume` and `Légumes` contain one another: the pills are told apart by position.
		const pill = nthPill(page, 0);

		expect(await pill.value()).toBe('Artichaut');
		expect(await pill.hasValue()).toBe(true);
		expect(await pill.isDefault()).toBe(true);
		expect(await pill.canClear()).toBe(false);
	});

	test('reads the count of a multi select pill starting on several default values', async ({ page }) => {
		await openStory(page, FILTER_PILLS_SELECT_DEFAULT_VALUE_STORY);
		const pill = nthPill(page, 1);

		expect(await pill.value()).toBe('2 légumes');
		expect(await pill.label()).toBe('2 légumes');
		expect(await pill.isDefault()).toBe(true);
		expect(await (await pill.multiSelect()).selectedLabels()).toEqual(['Artichaut', 'Asperge']);
	});

	test('brings the default value back when clearing a pill moved off it', async ({ page }) => {
		await openStory(page, FILTER_PILLS_SELECT_DEFAULT_VALUE_STORY);
		const pill = nthPill(page, 0);
		await (await pill.simpleSelect()).selectOption('Aubergine');
		await expect.poll(() => pill.isDefault()).toBe(false);
		expect(await pill.canClear()).toBe(true);

		await pill.clear();

		await expect.poll(() => pill.value()).toBe('Artichaut');
		expect(await pill.isDefault()).toBe(true);
		expect(await pill.canClear()).toBe(false);
	});

	test('refuses a control the pill does not wrap, with a readable error', async ({ page }) => {
		await openStory(page, FILTER_PILLS_STORY);
		const pill = LuFilterPillHarness.byLabel(page, SIMPLE_LABEL);

		await expect(pill.calendar()).rejects.toThrow(/does not wrap a date/);
		await expect(pill.multiSelect()).rejects.toThrow(/does not wrap a multi select/);
	});

	test('refuses to pick a date in a date range pill, and a period in a date pill', async ({ page }) => {
		await openOnDecember15(page, FILTER_PILLS_DATE_STORY);
		const range = LuFilterPillHarness.byLabel(page, 'Période');
		const date = LuFilterPillHarness.byLabel(page, 'Date de début');

		await expect(range.selectDate('2026-12-25')).rejects.toThrow('This filter pill does not wrap a date input.');
		expect(await range.hasValue()).toBe(false);
		await range.close();

		await expect(date.selectRange('2026-12-07', '2026-12-18')).rejects.toThrow('This filter pill does not wrap a date range input.');
		expect(await date.hasValue()).toBe(false);
	});

	test('matches the label alone, never the value nor the placeholder another pill displays', async ({ page }) => {
		await openStory(page, FILTER_PILLS_STORY);
		const pill = LuFilterPillHarness.byLabel(page, SIMPLE_LABEL);

		// Every empty pill displays the placeholder, which its accessible name holds.
		expect(await LuFilterPillHarness.byLabel(page, 'Aucune valeur').locator.count()).toBe(0);

		await (await pill.simpleSelect()).selectOption('Aubergine');
		await expect.poll(() => pill.value()).toBe('Aubergine');

		expect(await LuFilterPillHarness.byLabel(page, 'Aubergine').locator.count()).toBe(0);
		// Filled, the label is followed by its colon, which a pattern anchored at the start ignores.
		expect(await LuFilterPillHarness.byLabel(page, /^Legume \(simple\)/).label()).toBe(SIMPLE_LABEL);
	});

	test('finds a pill and a checkbox pill by their labels inside a frame', async ({ page }) => {
		const frame = await openStoryInFrame(page, FILTER_PILLS_STORY);

		const pill = LuFilterPillHarness.byLabel(frame, SIMPLE_LABEL);
		const checkbox = LuCheckboxFilterPillHarness.byLabel(frame, CHECKBOX_LABEL);

		await expect.poll(() => pill.locator.count()).toBe(1);
		expect(await pill.label()).toBe(SIMPLE_LABEL);
		expect(await pill.hasValue()).toBe(false);
		await checkbox.check();
		expect(await checkbox.isChecked()).toBe(true);
		// The page's own checkbox pill is left as it was.
		expect(await LuCheckboxFilterPillHarness.byLabel(page, CHECKBOX_LABEL).isChecked()).toBe(false);
	});

	test('drives the popover of a pill inside a frame', async ({ page }) => {
		const frame = await openStoryInFrame(page, FILTER_PILLS_STORY);
		const pill = LuFilterPillHarness.byLabel(frame, SIMPLE_LABEL);

		await (await pill.simpleSelect()).selectOption('Aubergine');

		await expect.poll(() => pill.value()).toBe('Aubergine');
		expect(await LuFilterPillHarness.byLabel(page, SIMPLE_LABEL).hasValue()).toBe(false);
	});

	test('picks a date through the calendar of a date pill', async ({ page }) => {
		await openOnDecember15(page, FILTER_PILLS_DATE_STORY);
		const pill = LuFilterPillHarness.byLabel(page, 'Date de début');

		await pill.selectDate('2026-12-25');

		await expect.poll(() => pill.value()).toBe('25/12/2026');
		expect(await pill.isOpen()).toBe(false);
		expect(await pill.canClear()).toBe(true);
	});

	test("reads the picked day back on the pill's calendar", async ({ page }) => {
		await openOnDecember15(page, FILTER_PILLS_DATE_STORY);
		const pill = LuFilterPillHarness.byLabel(page, 'Date de début');
		await pill.selectDate('2026-12-25');

		const calendar = await pill.calendar();

		expect(await calendar.isDateSelected('2026-12-25')).toBe(true);
		expect(await calendar.isDateSelected('2026-12-24')).toBe(false);
	});

	test('picks a period through a date range pill', async ({ page }) => {
		await openOnDecember15(page, FILTER_PILLS_DATE_STORY);
		const pill = LuFilterPillHarness.byLabel(page, 'Période');

		await pill.selectRange('2026-12-07', '2027-01-18');

		await expect.poll(() => pill.value()).toBe('Du 07/12/2026 au 18/01/2027');
		expect(await pill.isOpen()).toBe(false);
	});

	test('clears a date pill back to its default value', async ({ page }) => {
		await openOnDecember15(page, FILTER_PILLS_DATE_DEFAULT_VALUE_STORY);
		const pill = LuFilterPillHarness.byLabel(page, 'Date de début');
		expect(await pill.value()).toBe('01/01/2025');
		expect(await pill.isDefault()).toBe(true);

		await pill.selectDate('2025-01-15');
		await expect.poll(() => pill.canClear()).toBe(true);
		await pill.clear();

		await expect.poll(() => pill.value()).toBe('01/01/2025');
		expect(await pill.isDefault()).toBe(true);
	});

	test('clears a date range pill back to its default value', async ({ page }) => {
		await openOnDecember15(page, FILTER_PILLS_DATE_DEFAULT_VALUE_STORY);
		const pill = LuFilterPillHarness.byLabel(page, 'Période');
		const defaultValue = await pill.value();
		expect(await pill.isDefault()).toBe(true);

		await pill.selectRange('2026-12-07', '2026-12-18');
		await expect.poll(() => pill.isDefault()).toBe(false);
		await pill.clear();

		await expect.poll(() => pill.value()).toBe(defaultValue);
		expect(await pill.isDefault()).toBe(true);
	});
});

test.describe('LuCheckboxFilterPillHarness', () => {
	test('finds a checkbox pill by its label and reads it unchecked', async ({ page }) => {
		await openStory(page, FILTER_PILLS_CHECKBOX_STORY);

		const pill = LuCheckboxFilterPillHarness.byLabel(page, 'collaborateurs partis');

		expect(await pill.label()).toBe(CHECKBOX_LABEL);
		expect(await pill.isChecked()).toBe(false);
	});

	test('finds a checkbox pill by a test id carried by the pill element', async ({ page }) => {
		await openStory(page, FILTER_PILLS_CHECKBOX_STORY);
		await page.locator('lu-filter-pill').evaluate((element) => element.setAttribute('data-testid', 'former-employees'));

		const pill = LuCheckboxFilterPillHarness.byTestId(page, 'former-employees');

		expect(await pill.label()).toBe(CHECKBOX_LABEL);
	});

	test('checks and unchecks a checkbox pill, doing nothing when already in that state', async ({ page }) => {
		await openStory(page, FILTER_PILLS_CHECKBOX_STORY);
		const pill = LuCheckboxFilterPillHarness.byLabel(page, CHECKBOX_LABEL);

		await pill.check();
		expect(await pill.isChecked()).toBe(true);
		await pill.check();
		expect(await pill.isChecked()).toBe(true);

		await pill.uncheck();
		expect(await pill.isChecked()).toBe(false);
		await pill.uncheck();
		expect(await pill.isChecked()).toBe(false);
	});

	test('toggles a checkbox pill', async ({ page }) => {
		await openStory(page, FILTER_PILLS_CHECKBOX_STORY);
		const pill = LuCheckboxFilterPillHarness.byLabel(page, CHECKBOX_LABEL);

		await pill.toggle();
		expect(await pill.isChecked()).toBe(true);

		await pill.toggle();
		expect(await pill.isChecked()).toBe(false);
	});

	test('is not reached by the select pill factory, nor the other way round', async ({ page }) => {
		await openStory(page, FILTER_PILLS_STORY);

		expect(await LuFilterPillHarness.byLabel(page, CHECKBOX_LABEL).locator.count()).toBe(0);
		expect(await LuCheckboxFilterPillHarness.byLabel(page, SIMPLE_LABEL).locator.count()).toBe(0);
	});
});

test.describe('LuFilterBarHarness', () => {
	const REQUIRED_PILLS = [CHECKBOX_LABEL, 'Établissement', 'Départements', 'Date de début'];

	test('lists the labels of the displayed pills, the add-filter pill aside', async ({ page }) => {
		await openStory(page, FILTER_BAR_STORY, { optionalFilter: true });

		const bar = LuFilterBarHarness.on(page);

		expect(await bar.pillLabels()).toEqual(REQUIRED_PILLS);
	});

	test('refuses to read the label or the value of an icon-only pill, which displays neither', async ({ page }) => {
		await openStory(page, FILTER_BAR_STORY, { optionalFilter: true });
		// The add-filter pill is the icon-only pill the stories render; a consumer's `iconOnly` pill
		// is built the same way.
		const iconOnly = nthPill(page, 0);

		await expect(iconOnly.label()).rejects.toThrow('This filter pill is icon-only: it displays no label nor value.');
		await expect(iconOnly.value()).rejects.toThrow(/icon-only/);
		await expect(iconOnly.hasValue()).rejects.toThrow(/icon-only/);
		await expect(iconOnly.isDefault()).rejects.toThrow(/icon-only/);

		// It still opens and closes.
		await iconOnly.open();
		expect(await iconOnly.isOpen()).toBe(true);
		await iconOnly.close();
		expect(await iconOnly.isOpen()).toBe(false);
	});

	test('finds a bar by a test id carried by the bar element', async ({ page }) => {
		await openStory(page, FILTER_BAR_STORY);
		await page.locator('lu-filter-bar').evaluate((element) => element.setAttribute('data-testid', 'employees-filters'));

		const bar = LuFilterBarHarness.byTestId(page, 'employees-filters');

		expect(await bar.pillLabels()).toEqual(REQUIRED_PILLS);
	});

	test('offers its add-filter pill only when it holds optional pills', async ({ page }) => {
		await openStory(page, FILTER_BAR_STORY);
		expect(await LuFilterBarHarness.on(page).canAddFilter()).toBe(false);

		await openStory(page, FILTER_BAR_STORY, { optionalFilter: true });
		expect(await LuFilterBarHarness.on(page).canAddFilter()).toBe(true);
	});

	test('lists the optional filters, grouped ones in the order of their groups', async ({ page }) => {
		await openStory(page, FILTER_BAR_STORY, { optionalFilter: true, groupedOptionalFilters: true });
		const bar = LuFilterBarHarness.on(page);

		expect(await bar.optionalFilterLabels()).toEqual(['Période', 'Date d’entrée', 'Départements', 'Établissement', 'Collaborateurs partis']);
		expect(await bar.pillLabels()).toEqual(REQUIRED_PILLS);
	});

	test('adds an optional filter, displayed empty at its place', async ({ page }) => {
		await openStory(page, FILTER_BAR_STORY, { optionalFilter: true });
		const bar = LuFilterBarHarness.on(page);

		await bar.addFilter('Période');

		expect(await bar.pillLabels()).toEqual([...REQUIRED_PILLS, 'Période']);
		expect(await bar.pill('Période').hasValue()).toBe(false);

		// Adding it again does nothing.
		await bar.addFilter('Période');
		expect(await bar.pillLabels()).toEqual([...REQUIRED_PILLS, 'Période']);
	});

	test('adds an optional filter sharing the label of a displayed one', async ({ page }) => {
		await openStory(page, FILTER_BAR_STORY, { optionalFilter: true, groupedOptionalFilters: true });
		const bar = LuFilterBarHarness.on(page);

		await bar.addFilter('Collaborateurs partis');
		await bar.addFilter('Départements');

		expect(await bar.pillLabels()).toEqual([...REQUIRED_PILLS, 'Départements', 'Collaborateurs partis']);
		// Both checkbox pills contain `collaborateurs partis`: a pattern anchored at the start tells them apart.
		const optionalCheckbox = bar.checkboxPill(/^Collaborateurs partis/);
		await optionalCheckbox.check();
		expect(await optionalCheckbox.isChecked()).toBe(true);
		expect(await bar.checkboxPill(/^Inclure/).isChecked()).toBe(false);
	});

	test('removes an optional filter, which empties it', async ({ page }) => {
		await openOnDecember15(page, FILTER_BAR_STORY, { optionalFilter: true });
		const bar = LuFilterBarHarness.on(page);
		await bar.addFilter('Période');
		await bar.pill('Période').selectRange('2026-12-07', '2026-12-18');
		await expect.poll(() => bar.pill('Période').hasValue()).toBe(true);

		await bar.removeFilter('Période');

		expect(await bar.pillLabels()).toEqual(REQUIRED_PILLS);
		await bar.addFilter('Période');
		expect(await bar.pill('Période').hasValue()).toBe(false);

		// Removing a filter that is not displayed does nothing.
		await bar.removeFilter('Période');
		await bar.removeFilter('Période');
		expect(await bar.pillLabels()).toEqual(REQUIRED_PILLS);
	});

	test('adds and removes an optional filter displayed as an icon', async ({ page }) => {
		await openStory(page, FILTER_BAR_STORY, { optionalFilter: true });
		const bar = LuFilterBarHarness.on(page);
		// No story gives `iconOnly` to an optional pill: its trigger is stripped of what such a pill
		// does not render, as soon as it is displayed.
		await page.locator('lu-filter-bar').evaluate((root) => {
			const strip = () => {
				const trigger = Array.from(root.querySelectorAll('lu-filter-pill > button')).find((button) => button.textContent?.includes('Période'));
				trigger?.querySelectorAll('.filterPill-label, .filterPill-value').forEach((part) => part.remove());
			};
			new MutationObserver(strip).observe(root, { childList: true, subtree: true, characterData: true });
		});
		const triggers = page.locator('lu-filter-pill > button');
		const before = await triggers.count();

		await bar.addFilter('Période');
		expect(await triggers.count()).toBe(before + 1);
		expect(await bar.pillLabels()).toEqual(REQUIRED_PILLS);

		await bar.removeFilter('Période');
		expect(await triggers.count()).toBe(before);
	});

	test('drives a pill and a checkbox pill found through the bar', async ({ page }) => {
		await openOnDecember15(page, FILTER_BAR_STORY);
		const bar = LuFilterBarHarness.on(page);

		await bar.pill('Date de début').selectDate('2026-12-25');
		await bar.checkboxPill(CHECKBOX_LABEL).check();

		await expect.poll(() => bar.pill('Date de début').value()).toBe('25/12/2026');
		expect(await bar.checkboxPill(CHECKBOX_LABEL).isChecked()).toBe(true);
	});

	test('drives the pills of a narrow screen, scrolled into view', async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 812 });
		await openOnDecember15(page, FILTER_BAR_STORY, { optionalFilter: true });
		const bar = LuFilterBarHarness.on(page);

		await bar.addFilter('Période');
		await bar.pill('Période').selectRange('2026-12-07', '2026-12-18');

		await expect.poll(() => bar.pill('Période').hasValue()).toBe(true);
		expect(await bar.pillLabels()).toEqual([...REQUIRED_PILLS, 'Période']);
	});

	test('reads the results count the bar announces', async ({ page }) => {
		await openStory(page, FILTER_BAR_STORY, { resultsCount: 24 });
		expect(await LuFilterBarHarness.on(page).resultsCountLabel()).toBe('24 résultats');

		await openStory(page, FILTER_BAR_STORY);
		expect(await LuFilterBarHarness.on(page).resultsCountLabel()).toBeNull();
	});
});
