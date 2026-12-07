import { expect, test } from './fixtures';

test('The navigation of the app lists its scenario pages', async ({ page }) => {
	const planning = page.getByRole('navigation', { name: 'Scénarios' }).getByRole('link', { name: 'Planning des récoltes' });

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
