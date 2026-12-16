import { expect, test } from '@playwright/test';
import { LuMultiSelectHarness, LuSimpleSelectHarness } from '../src/index.ts';
import { MULTI_SELECT_FIELD_STORY, SIMPLE_SELECT_FIELD_STORY } from './stories.ts';
import { openStory } from './story.ts';

/**
 * Below the S breakpoint (800px) a select given `SELECT_RESPONSIVE_DIALOG` — which the Storybook
 * preview provides to every story — trades its combobox for a button, and opens its panel as a
 * dialog in `sheet` mode that carries its own search input.
 *
 * A harness answers the same way in both modes: a test written once must keep passing whatever
 * device it runs on.
 */
test.use({ viewport: { width: 375, height: 812 } });

/** The simple select story starts on the first legume and offers all of them. */
const INITIAL_VALUE = 'Artichaut';

test.describe('LuSimpleSelectHarness in bottom-sheet mode', () => {
	test('opens and closes the panel', async ({ page }) => {
		await openStory(page, SIMPLE_SELECT_FIELD_STORY);
		const select = LuSimpleSelectHarness.byLabel(page, 'Label');

		expect(await select.isOpen()).toBe(false);

		await select.open();
		expect(await select.isOpen()).toBe(true);

		await select.close();
		expect(await select.isOpen()).toBe(false);
	});

	test('selects an option, which closes the panel', async ({ page }) => {
		await openStory(page, SIMPLE_SELECT_FIELD_STORY);
		const select = LuSimpleSelectHarness.byLabel(page, 'Label');

		await select.selectOption('Carotte');

		await expect.poll(() => select.isOpen()).toBe(false);
		await expect.poll(() => select.selectedLabel()).toBe('Carotte');
	});

	test('filters the options through the search of the sheet', async ({ page }) => {
		await openStory(page, SIMPLE_SELECT_FIELD_STORY);
		const select = LuSimpleSelectHarness.byLabel(page, 'Label');

		expect(await select.isSearchable()).toBe(true);

		await select.search('Carot');

		await expect.poll(() => select.panel().optionLabels()).toEqual(['Carotte']);
	});

	test('scrolls the sheet to its end', async ({ page }) => {
		await openStory(page, SIMPLE_SELECT_FIELD_STORY);
		const select = LuSimpleSelectHarness.byLabel(page, 'Label');

		await select.open();
		const scroller = select.panel().locator.locator('lu-dialog-content');
		expect(await scroller.evaluate((element) => element.scrollTop)).toBe(0);

		await select.panel().scrollToEnd();

		expect(await scroller.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
	});

	// The search of the sheet carries no `aria-activedescendant`, so no screen reader — and no
	// harness — can tell which option the keyboard is on. A component bug, to fix outside this branch.
	test.fixme('reports the option the keyboard is on', async ({ page }) => {
		await openStory(page, SIMPLE_SELECT_FIELD_STORY);
		const select = LuSimpleSelectHarness.byLabel(page, 'Label');

		await select.open();

		await expect.poll(() => select.highlightedOptionLabel()).toBe(INITIAL_VALUE);
	});

	test('reports a disabled select', async ({ page }) => {
		await openStory(page, SIMPLE_SELECT_FIELD_STORY, { disabled: true });
		const select = LuSimpleSelectHarness.byLabel(page, 'Label');

		await expect.poll(() => select.isDisabled()).toBe(true);
	});
});

test.describe('LuMultiSelectHarness in bottom-sheet mode', () => {
	test('opens and closes the panel', async ({ page }) => {
		await openStory(page, MULTI_SELECT_FIELD_STORY);
		const select = LuMultiSelectHarness.byLabel(page, 'Label');

		expect(await select.isOpen()).toBe(false);

		await select.open();
		expect(await select.isOpen()).toBe(true);

		await select.close();
		expect(await select.isOpen()).toBe(false);
	});

	test('adds and drops values through the panel', async ({ page }) => {
		await openStory(page, MULTI_SELECT_FIELD_STORY);
		const select = LuMultiSelectHarness.byLabel(page, 'Label');

		await select.selectOption('Carotte');
		await select.selectOption('Betterave');
		await select.deselectOption('Carotte');
		await select.close();

		await expect.poll(() => select.selectedLabels()).toEqual(['Betterave']);
	});

	test('sets the value whatever search was left in the sheet', async ({ page }) => {
		await openStory(page, MULTI_SELECT_FIELD_STORY);
		const select = LuMultiSelectHarness.byLabel(page, 'Label');
		await select.selectOption('Artichaut');
		await select.search('Carotte');
		await expect.poll(() => select.panel().optionLabels()).toEqual(['Carotte']);

		await select.setValue(['Betterave']);
		await select.close();

		await expect.poll(() => select.selectedLabels()).toEqual(['Betterave']);
	});

	test('scrolls the sheet to its end', async ({ page }) => {
		await openStory(page, MULTI_SELECT_FIELD_STORY);
		const select = LuMultiSelectHarness.byLabel(page, 'Label');

		await select.open();
		await select.panel().scrollToEnd();

		const scroller = select.panel().locator.locator('lu-dialog-content');
		expect(await scroller.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
	});

	test('filters the options through the search of the sheet', async ({ page }) => {
		await openStory(page, MULTI_SELECT_FIELD_STORY);
		const select = LuMultiSelectHarness.byLabel(page, 'Label');

		expect(await select.isSearchable()).toBe(true);

		await select.search('Carot');

		await expect.poll(() => select.panel().optionLabels()).toEqual(['Carotte']);
	});
});
