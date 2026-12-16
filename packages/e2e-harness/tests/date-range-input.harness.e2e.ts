import { expect, test, type Page } from '@playwright/test';
import { LuDateRangeInputHarness } from '../src/date-range-input/index.ts';
import { DATE_RANGE_INPUT_SHORTCUTS_STORY, DATE_RANGE_INPUT_STORY } from './stories.ts';
import { openStory, openStoryInFrame, type StoryArgs } from './story.ts';

const LABEL = 'Date range input example';

// The story displays dates in `fr-FR`, whatever the browser says: pinning the browser as well keeps
// the days the tests ask for, which are built in the browser's zone, the days the story shows.
test.use({ locale: 'fr-FR', timezoneId: 'Europe/Paris' });

/**
 * Opens a story on a fixed today: the stories start their range on `new Date()`, and their
 * shortcuts are computed from it.
 */
async function openOnDecember15(page: Page, storyId: string, args: StoryArgs = {}): Promise<void> {
	await page.clock.setFixedTime(new Date('2026-12-15T12:00:00+01:00'));
	await openStory(page, storyId, args);
}

test.describe('LuDateRangeInputHarness', () => {
	test('finds a date range input by its label and reads both of its dates', async ({ page }) => {
		await openOnDecember15(page, DATE_RANGE_INPUT_STORY);

		const period = LuDateRangeInputHarness.byLabel(page, LABEL);

		expect(await period.startValue()).toBe('15/12/2026');
		expect(await period.endValue()).toBeNull();
		expect(await period.hasValue()).toBe(true);
		expect(await period.isDisabled()).toBe(false);
	});

	test('picks a period through the calendars of an input inside a frame', async ({ page }) => {
		await page.clock.setFixedTime(new Date('2026-12-15T12:00:00+01:00'));
		const frame = await openStoryInFrame(page, DATE_RANGE_INPUT_STORY);
		const period = LuDateRangeInputHarness.byLabel(frame, LABEL);

		await period.selectRange('2026-12-07', '2026-12-18');

		await expect.poll(() => period.startValue()).toBe('07/12/2026');
		expect(await period.endValue()).toBe('18/12/2026');
		expect(await LuDateRangeInputHarness.byLabel(page, LABEL).startValue()).toBe('15/12/2026');
	});

	test('finds a date range input by its label inside a locator scope', async ({ page }) => {
		await openOnDecember15(page, DATE_RANGE_INPUT_STORY);

		const period = LuDateRangeInputHarness.byLabel(page.locator('lu-form-field'), LABEL);

		expect(await period.startValue()).toBe('15/12/2026');
	});

	test('opens and closes the calendar', async ({ page }) => {
		await openOnDecember15(page, DATE_RANGE_INPUT_STORY);
		const period = LuDateRangeInputHarness.byLabel(page, LABEL);

		await period.open();
		expect(await period.isOpen()).toBe(true);

		await period.close();
		expect(await period.isOpen()).toBe(false);
	});

	test('picks a range ahead through the calendar', async ({ page }) => {
		await openOnDecember15(page, DATE_RANGE_INPUT_STORY);
		const period = LuDateRangeInputHarness.byLabel(page, LABEL);

		await period.selectRange('2027-01-10', '2027-03-03');

		await expect.poll(() => period.startValue()).toBe('10/01/2027');
		expect(await period.endValue()).toBe('03/03/2027');
		expect(await period.isOpen()).toBe(false);
	});

	test('picks a range behind, across a year, through the calendar', async ({ page }) => {
		await openOnDecember15(page, DATE_RANGE_INPUT_STORY);
		const period = LuDateRangeInputHarness.byLabel(page, LABEL);

		await period.selectRange(new Date(2024, 10, 28), new Date(2025, 0, 2));

		await expect.poll(() => period.startValue()).toBe('28/11/2024');
		expect(await period.endValue()).toBe('02/01/2025');
	});

	test('picks a range from the single calendar of a narrow screen', async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 812 });
		await openOnDecember15(page, DATE_RANGE_INPUT_STORY);
		const period = LuDateRangeInputHarness.byLabel(page, LABEL);

		await period.selectRange('2026-02-27', '2026-04-01');

		await expect.poll(() => period.startValue()).toBe('27/02/2026');
		expect(await period.endValue()).toBe('01/04/2026');
	});

	test('types a range in the format the input displays', async ({ page }) => {
		await openOnDecember15(page, DATE_RANGE_INPUT_STORY);
		const period = LuDateRangeInputHarness.byLabel(page, LABEL);

		await period.typeRange('01/03/2026', '15/03/2026');

		await expect.poll(() => period.startValue()).toBe('01/03/2026');
		expect(await period.endValue()).toBe('15/03/2026');
	});

	test('reports the dates the calendar refuses, and refuses to pick them', async ({ page }) => {
		await openOnDecember15(page, DATE_RANGE_INPUT_STORY, { min: Date.UTC(2026, 11, 10, 12) });
		const period = LuDateRangeInputHarness.byLabel(page, LABEL);

		expect(await period.isDateDisabled('2026-12-05')).toBe(true);
		expect(await period.isDateDisabled('2026-12-10')).toBe(false);

		await expect(period.selectRange('2026-12-05', '2026-12-20')).rejects.toThrow('2026-12-05');
	});

	test('clears both dates through its clear button', async ({ page }) => {
		await openOnDecember15(page, DATE_RANGE_INPUT_STORY, { clearable: true });
		const period = LuDateRangeInputHarness.byLabel(page, LABEL);
		expect(await period.canClear()).toBe(true);

		await period.clear();

		await expect.poll(() => period.hasValue()).toBe(false);
		expect(await period.canClear()).toBe(false);
	});

	test('lists its shortcuts and takes one', async ({ page }) => {
		await openOnDecember15(page, DATE_RANGE_INPUT_SHORTCUTS_STORY);
		const period = LuDateRangeInputHarness.byLabel(page, LABEL);

		expect(await period.shortcutLabels()).toEqual(['Since start of week', 'Last week', 'Last month']);

		await period.selectShortcut('Last month');

		await expect.poll(() => period.startValue()).toBe('01/11/2026');
		expect(await period.endValue()).toBe('30/11/2026');
		expect(await period.isOpen()).toBe(false);
	});
});
