import type { Page } from '@playwright/test';
import { expect, expectNoAxeViolations, test } from './fixtures';

const planningLink = (page: Page) => page.getByRole('navigation', { name: 'Scénarios' }).getByRole('link', { name: 'Planning des récoltes' });

test('The navigation of the app lists its scenario pages', async ({ page }) => {
	const planning = planningLink(page);

	await test.step('The root URL leads to the first page, current in the navigation', async () => {
		await page.goto('/');
		await expect(page).toHaveURL('/harvests');
		await expect(page).toHaveTitle('Planning des récoltes');
		await expect(planning).toHaveAttribute('aria-current', 'page');
	});

	await test.step('The page of a harvest keeps the planning current, as its section', async () => {
		await page.getByRole('row').nth(1).getByRole('link').click();
		await expect(page).toHaveURL('/harvests/1');
		await expect(planning).toHaveAttribute('aria-current', 'page');
	});

	await test.step('The link of the navigation leads back to the planning', async () => {
		await planning.click();
		await expect(page).toHaveURL('/harvests');
		await expect(page).toHaveTitle('Planning des récoltes');
		await expect(page.getByRole('row')).toHaveCount(41);
	});
});

test.describe('On a small screen', () => {
	test.use({ viewport: { width: 375, height: 812 } });

	test('The navigation is folded behind its menu button', async ({ page }) => {
		const menu = page.getByRole('button', { name: 'Menu' });
		const planning = planningLink(page);
		await page.goto('/harvests/1');

		await test.step('The links are hidden until the menu button unfolds them', async () => {
			await expect(planning).toBeHidden();
			await expect(menu).toHaveAttribute('aria-expanded', 'false');
			await menu.click();
			await expect(menu).toHaveAttribute('aria-expanded', 'true');
			await expect(planning).toBeVisible();
			await expectNoAxeViolations(page, { include: 'nav' });
		});

		await test.step('Following a link folds the navigation again', async () => {
			await planning.click();
			await expect(page).toHaveURL('/harvests');
			await expect(menu).toHaveAttribute('aria-expanded', 'false');
			await expect(planning).toBeHidden();
		});
	});
});
