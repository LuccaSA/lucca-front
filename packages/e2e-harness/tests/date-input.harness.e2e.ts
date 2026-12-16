import { expect, test } from '@playwright/test';
import { LuDateInputHarness } from '../src/date-input/index.ts';
import { DATE_INPUT_FROM_YEAR_STORY, DATE_INPUT_STORY } from './stories.ts';
import { openStory, openStoryInFrame } from './story.ts';

const LABEL = 'Date input example';

/** Noon, so that the day a story arg stands for is the same in every time zone. */
function day(year: number, monthIndex: number, date: number): number {
	return Date.UTC(year, monthIndex, date, 12);
}

// The story displays dates in `fr-FR`, whatever the browser says: pinning the browser as well keeps
// the days the tests ask for, which are built in the browser's zone, the days the story shows.
test.use({ locale: 'fr-FR', timezoneId: 'Europe/Paris' });

test.describe('LuDateInputHarness', () => {
	test('finds a date input by its label and reads the date it displays', async ({ page }) => {
		await openStory(page, DATE_INPUT_STORY, { selected: day(2026, 11, 15) });

		const date = LuDateInputHarness.byLabel(page, LABEL);

		expect(await date.value()).toBe('15/12/2026');
		expect(await date.hasValue()).toBe(true);
		expect(await date.isDisabled()).toBe(false);
	});

	test('finds a date input by its label inside a locator scope', async ({ page }) => {
		await openStory(page, DATE_INPUT_STORY, { selected: day(2026, 11, 15) });

		const date = LuDateInputHarness.byLabel(page.locator('lu-form-field'), LABEL);

		expect(await date.value()).toBe('15/12/2026');
	});

	test('opens and closes the calendar', async ({ page }) => {
		await openStory(page, DATE_INPUT_STORY, { selected: day(2026, 11, 15) });
		const date = LuDateInputHarness.byLabel(page, LABEL);

		await date.open();
		expect(await date.isOpen()).toBe(true);

		await date.close();
		expect(await date.isOpen()).toBe(false);
	});

	test('picks a date in another year through the calendar', async ({ page }) => {
		await openStory(page, DATE_INPUT_STORY, { selected: day(2026, 11, 15) });
		const date = LuDateInputHarness.byLabel(page, LABEL);

		await date.selectDate(new Date(2024, 1, 29));

		await expect.poll(() => date.value()).toBe('29/02/2024');
		expect(await date.isOpen()).toBe(false);
	});

	test('takes a date written as an ISO day', async ({ page }) => {
		await openStory(page, DATE_INPUT_STORY, { selected: day(2026, 11, 15) });
		const date = LuDateInputHarness.byLabel(page, LABEL);

		await date.selectDate('2026-12-25');

		await expect.poll(() => date.value()).toBe('25/12/2026');
	});

	test('picks the day of the asked month, not the one overflowing from the next', async ({ page }) => {
		// December 2026 ends on a Thursday: its grid also shows January 1st, 2nd and 3rd.
		await openStory(page, DATE_INPUT_STORY, { selected: day(2026, 11, 15) });
		const date = LuDateInputHarness.byLabel(page, LABEL);

		await date.selectDate('2026-12-01');

		await expect.poll(() => date.value()).toBe('01/12/2026');
	});

	test('picks a date from a calendar opening on its years', async ({ page }) => {
		await openStory(page, DATE_INPUT_FROM_YEAR_STORY);
		const date = LuDateInputHarness.byLabel(page, LABEL);
		expect(await date.hasValue()).toBe(false);

		await date.selectDate('2031-06-14');

		await expect.poll(() => date.value()).toBe('14/06/2031');
	});

	test('picks a date from a calendar opening on its months, in a language writing them in digits', async ({ page }) => {
		// The story is in `fr-FR`: only the names of its months are turned to Japanese, `1月` to `12月`.
		await page.addInitScript(() => {
			Intl.DateTimeFormat = new Proxy(Intl.DateTimeFormat, {
				construct: (target, [locale, options]: [string, Intl.DateTimeFormatOptions?]) => new target(options?.month === 'long' ? 'ja' : locale, options),
			});
		});
		await openStory(page, DATE_INPUT_STORY, { selected: day(2026, 11, 15), calendarMode: 'month' });
		const date = LuDateInputHarness.byLabel(page, LABEL);
		await date.open();
		await expect(page.getByRole('grid').getByRole('button').first()).toHaveText('1月');

		await date.selectDate('2024-02-29');

		await expect.poll(() => date.value()).toBe('29/02/2024');
	});

	test('picks a date through the calendar of an input inside a frame', async ({ page }) => {
		const frame = await openStoryInFrame(page, DATE_INPUT_STORY, { selected: day(2026, 11, 15) });
		const date = LuDateInputHarness.byLabel(frame, LABEL);

		await date.selectDate('2026-12-25');

		await expect.poll(() => date.value()).toBe('25/12/2026');
		expect(await LuDateInputHarness.byLabel(page, LABEL).value()).toBe('15/12/2026');
	});

	test('types a date in the format the input displays', async ({ page }) => {
		await openStory(page, DATE_INPUT_STORY, { selected: day(2026, 11, 15) });
		const date = LuDateInputHarness.byLabel(page, LABEL);

		await date.typeDate('14/07/2025');

		await expect.poll(() => date.value()).toBe('14/07/2025');
		expect(await (await date.calendar()).isDateSelected('2025-07-14')).toBe(true);
	});

	test('reports the dates the calendar refuses, and refuses to pick them', async ({ page }) => {
		await openStory(page, DATE_INPUT_STORY, { selected: day(2026, 11, 15), min: day(2026, 11, 10) });
		const date = LuDateInputHarness.byLabel(page, LABEL);

		expect(await date.isDateDisabled('2026-12-05')).toBe(true);
		expect(await date.isDateDisabled('2025-03-01')).toBe(true);
		expect(await date.isDateDisabled('2026-12-10')).toBe(false);

		await expect(date.selectDate('2026-12-05')).rejects.toThrow('2026-12-05');
		expect(await date.value()).toBe('15/12/2026');
	});

	test('clears the date through its clear button', async ({ page }) => {
		await openStory(page, DATE_INPUT_STORY, { selected: day(2026, 11, 15), clearable: true });
		const date = LuDateInputHarness.byLabel(page, LABEL);
		expect(await date.canClear()).toBe(true);

		await date.clear();

		await expect.poll(() => date.hasValue()).toBe(false);
		expect(await date.value()).toBeNull();
		expect(await date.canClear()).toBe(false);
	});
});
