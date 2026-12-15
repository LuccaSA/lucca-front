import type { Locator, Page } from '@playwright/test';
import { expect, expectNoAxeViolations, shellKnownViolations, test } from './fixtures';

const title = 'Catalogue des variétés';

/** Results count of the filter bar, announced once the varieties are loaded */
const results = (page: Page) => page.getByRole('status');

/** Rows of the table body, the skeleton rows included while the next varieties load */
const varietyRows = (page: Page) => page.getByRole('row').filter({ has: page.getByRole('cell') });

const historyLength = (page: Page) => page.evaluate(() => history.length);

/** Distinct texts of a column of the table body, `column` counted from 0: to poll, until the varieties are loaded */
const columnValues = (page: Page, column: number) => () => varietyRows(page).evaluateAll((rows, index) => [...new Set(rows.map((row) => row.children[index].textContent!.trim()))], column);

/** Opens a filter pill and picks one of its options, failing fast when the panel shows none */
async function pickOption(page: Page, pill: Locator, name: string | RegExp): Promise<void> {
	const option = page.getByRole('option', { name });
	await pill.click();
	await expect(option).toBeVisible();
	await option.click();
}

test('The catalog has no accessibility violation', async ({ page }) => {
	await page.goto('/varieties');
	await expect(results(page)).toHaveText('148 résultats');
	await expectNoAxeViolations(page, { knownViolations: shellKnownViolations });
});

test('A filter replaces the history entry, a page of the pagination adds one', async ({ page }) => {
	const next = page.getByRole('button', { name: 'Suivant' });
	const vegetables = page.getByRole('radio', { name: 'Légumes' });
	// The radio button of a view sits under its label, which takes the clicks
	const vegetablesLabel = page.getByRole('radiogroup', { name: 'Type de variété' }).getByText('Légumes', { exact: true });
	await page.goto('/varieties');
	await expect(results(page)).toHaveText('148 résultats');
	const entries = await historyLength(page);

	await test.step('A page of the pagination is a history entry, named in the title', async () => {
		await next.click();
		await expect(page).toHaveURL('/varieties?page=2');
		await expect(page).toHaveTitle(`${title}, page 2`);
		await expect(page.getByText('Résultats de 21 à 40 sur 148')).toBeAttached();
		await expect(next).toBeFocused();
		expect(await historyLength(page)).toBe(entries + 1);
	});

	await test.step('A filter replaces the entry, leads back to the first page and keeps the focus', async () => {
		await vegetablesLabel.click();
		await expect(page).toHaveURL('/varieties?kind=vegetable');
		await expect(page).toHaveTitle(title);
		await expect(results(page)).toHaveText('88 résultats');
		await expect(vegetables).toBeFocused();
		expect(await historyLength(page)).toBe(entries + 1);
	});

	await test.step('The pagination keeps the filters', async () => {
		await next.click();
		await expect(page).toHaveURL('/varieties?kind=vegetable&page=2');
		await expect(page.getByText('Résultats de 21 à 40 sur 88')).toBeAttached();
		await expect.poll(columnValues(page, 1)).toEqual(['Légume']);
	});

	await test.step('Back and forward walk through the pages, each with its filters', async () => {
		await page.goBack();
		await expect(page).toHaveURL('/varieties?kind=vegetable');
		await expect(page).toHaveTitle(title);
		await expect(vegetables).toBeChecked();
		await expect(page.getByText('Résultats de 1 à 20 sur 88')).toBeAttached();

		await page.goBack();
		await expect(page).toHaveURL('/varieties');
		await expect(page.getByRole('radio', { name: 'Toutes' })).toBeChecked();
		await expect(results(page)).toHaveText('148 résultats');

		await page.goForward();
		await page.goForward();
		await expect(page).toHaveURL('/varieties?kind=vegetable&page=2');
		await expect(page).toHaveTitle(`${title}, page 2`);
		await expect(page.getByText('Résultats de 21 à 40 sur 88')).toBeAttached();
	});
});

test('A link to a page past the last one leads to the last page', async ({ page }) => {
	await page.goto('/varieties?page=9');
	await expect(page).toHaveURL('/varieties?page=8');
	await expect(page).toHaveTitle(`${title}, page 8`);
	await expect(page.getByText('Résultats de 141 à 148 sur 148')).toBeAttached();
	await expect(varietyRows(page)).toHaveCount(8);
});

test('A link opens the very view it was copied from', async ({ page }) => {
	const catalogRequest = page.waitForRequest((request) => new URL(request.url()).pathname === '/api/varieties');
	await page.goto('/varieties?kind=vegetable&season=autumn&referent=42&search=po&sort=-name');

	await test.step('The API receives the filters, the sort and the page of the link', async () => {
		const params = Object.fromEntries(new URL((await catalogRequest).url()).searchParams);
		expect(params).toEqual({ kind: 'vegetable', sowingSeasons: 'autumn', referentId: '42', search: 'po', sort: '-name', paging: '0,20' });
	});

	await test.step('Each filter shows its value, the referent once fetched by its id', async () => {
		await expect(page.getByRole('radio', { name: 'Légumes' })).toBeChecked();
		await expect(page.getByRole('button', { name: /^Saison de semis/ })).toHaveAccessibleName(/Automne/);
		await expect(page.getByRole('button', { name: /^Référent/ })).toHaveAccessibleName(/Bourrache Lison/);
		await expect(page.getByRole('textbox', { name: 'Rechercher une variété' })).toHaveValue('po');
		await expect(page.getByRole('columnheader', { name: 'Variété' })).toHaveAttribute('aria-sort', 'descending');
	});

	await test.step('The table lists the matching varieties, in that order', async () => {
		await expect(results(page)).toHaveText('1 résultat');
		await expect.poll(columnValues(page, 0)).toEqual(['Pois chiche rayée']);
		await expectNoAxeViolations(page, { knownViolations: shellKnownViolations });
	});
});

test('Sorting by name', async ({ page }) => {
	const nameHeader = page.getByRole('columnheader', { name: 'Variété' });
	const sortButton = nameHeader.getByRole('button', { name: 'Variété' });
	await page.goto('/varieties');
	await expect(results(page)).toHaveText('148 résultats');
	const entries = await historyLength(page);

	await test.step('The header sorts the names from A to Z, then from Z to A, then back to the catalog order', async () => {
		await sortButton.click();
		await expect(page).toHaveURL('/varieties?sort=name');
		await expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');
		await expect(varietyRows(page).first()).toContainText('Abricot ancienne');

		await sortButton.click();
		await expect(page).toHaveURL('/varieties?sort=-name');
		await expect(nameHeader).toHaveAttribute('aria-sort', 'descending');
		await expect(varietyRows(page).first()).toContainText('Topinambour rayée');

		await sortButton.click();
		await expect(page).toHaveURL('/varieties');
		await expect(nameHeader).toHaveAttribute('aria-sort', 'none');
		await expect(varietyRows(page).first()).toContainText('Abricot ancienne');
	});

	await test.step('Like a filter, the sort replaces the history entry and keeps the focus', async () => {
		await expect(sortButton).toBeFocused();
		expect(await historyLength(page)).toBe(entries);
	});
});

test('A search without result offers to reset the filters', async ({ page }) => {
	const search = page.getByRole('textbox', { name: 'Rechercher une variété' });
	const resetButton = page.getByRole('button', { name: 'Réinitialiser les filtres' });
	await page.goto('/varieties?kind=fruit');
	await expect(results(page)).toHaveText('60 résultats');

	await test.step('The search applies once typing pauses, the empty state replaces the table', async () => {
		await search.fill('zzz');
		await expect(page).toHaveURL('/varieties?kind=fruit&search=zzz');
		await expect(results(page)).toHaveText('Aucun résultat');
		await expect(page.getByRole('heading', { name: 'Aucune variété ne correspond à vos filtres' })).toBeVisible();
		await expect(page.getByRole('table')).toHaveCount(0);
		await expect(search).toBeFocused();
		await expectNoAxeViolations(page, { knownViolations: shellKnownViolations });
	});

	await test.step('Resetting the filters lists the whole catalog and moves the focus to the search field', async () => {
		// A search typed right before the reset is dropped, not applied after it
		await search.fill('zzzz');
		await resetButton.click();
		await expect(page).toHaveURL('/varieties');
		await expect(results(page)).toHaveText('148 résultats');
		await expect(page.getByRole('radio', { name: 'Toutes' })).toBeChecked();
		await expect(search).toHaveValue('');
		await expect(search).toBeFocused();
		await page.waitForTimeout(500);
		await expect(page).toHaveURL('/varieties');
	});
});

test('The filters survive a visit to another page', async ({ page }) => {
	const referent = page.getByRole('button', { name: /^Référent/ });
	await page.goto('/varieties');
	await expect(results(page)).toHaveText('148 résultats');

	await test.step('The referent is picked among the gardeners, the person using the app first', async () => {
		await pickOption(page, referent, 'Moi : Bourrache Lison');
		await expect(page).toHaveURL('/varieties?referent=42');
		await expect(results(page)).toHaveText('14 résultats');
		await expect.poll(columnValues(page, 3)).toEqual(['Bourrache Lison']);
	});

	await test.step('Back from another page of the app, the catalog shows the same filters', async () => {
		await page.getByRole('navigation', { name: 'Scénarios' }).getByRole('link', { name: 'Planning des récoltes' }).click();
		await expect(page).toHaveURL('/harvests');
		const referentRequest = page.waitForRequest((request) => request.url().includes('/api/gardeners?id=42'));

		await page.goBack();
		await expect(page).toHaveURL('/varieties?referent=42');
		await referentRequest;
		await expect(referent).toHaveAccessibleName(/Bourrache Lison/);
		await expect(results(page)).toHaveText('14 résultats');
	});
});

test('Picking and clearing sowing seasons', async ({ page }) => {
	const seasonPill = page.getByRole('button', { name: /^Saison de semis/ });
	await page.goto('/varieties');
	await expect(results(page)).toHaveText('148 résultats');

	await test.step('Several seasons are picked in the same opening of the pill', async () => {
		await pickOption(page, seasonPill, 'Printemps');
		await page.getByRole('option', { name: 'Été' }).click();
		await expect(page).toHaveURL('/varieties?season=spring&season=summer');
		await expect(page.getByRole('option', { selected: true })).toHaveText(['Printemps', 'Été']);
	});

	await test.step('Unchecking them all removes the filter, and a season can be picked again', async () => {
		await page.getByRole('option', { name: 'Printemps' }).click();
		await page.getByRole('option', { name: 'Été' }).click();
		await expect(page).toHaveURL('/varieties');
		await page.getByRole('option', { name: 'Hiver' }).click();
		await expect(page).toHaveURL('/varieties?season=winter');
		await expect(page.getByRole('option', { selected: true })).toHaveText(['Hiver']);
	});

	await test.step('Once the pill is closed, it shows the picked season', async () => {
		await page.keyboard.press('Escape');
		await expect(seasonPill).toHaveAccessibleName(/Hiver/);
		await expect(seasonPill).toBeFocused();
		await expect(results(page)).toHaveText('49 résultats');
	});
});
