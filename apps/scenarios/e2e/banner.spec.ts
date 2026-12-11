import { expect, expectNoAxeViolations, test, userPictureInitialsContrast } from './fixtures';

test('The banner names the app and the signed in user', async ({ page }) => {
	const banner = page.getByRole('banner');
	const app = banner.getByRole('navigation', { name: 'Applications' }).getByRole('link', { name: 'Scénarios' });
	await page.goto('/harvests/1');
	await test.step('It shows the logo, the current app and the user', async () => {
		await expect(banner.getByRole('img', { name: 'Lucca' })).toBeVisible();
		await expect(app).toBeVisible();
		await expect(banner.getByText('Capucine Coquelicot')).toBeAttached();
		await expectNoAxeViolations(page, { include: 'app-banner', knownViolations: [userPictureInitialsContrast] });
	});
	await test.step('The current app leads to its home', async () => {
		await app.click();
		await expect(page).toHaveURL('/harvests');
	});
});

test('The skip links lead to the navigations and to the content', async ({ page }) => {
	await page.goto('/harvests');
	// The load event comes before Angular renders the app, and the page is lazy loaded: a Tab pressed earlier
	// lands on an empty body, and the content link finds no content to focus
	await expect(page.getByRole('main')).toBeAttached();
	await test.step('They are the first links reached with the keyboard', async () => {
		// The app starts its mocked API before it renders: Tab only once the page shows
		await expect(page.getByRole('heading', { name: 'Planning des récoltes', level: 1 })).toBeVisible();
		await page.keyboard.press('Tab');
		await expect(page.getByRole('link', { name: 'Aller à la navigation principale' })).toBeFocused();
	});
	await test.step('The main navigation is the current app, in the banner', async () => {
		await page.keyboard.press('Enter');
		await expect(page.getByRole('banner').getByRole('link', { name: 'Scénarios' })).toBeFocused();
	});
	await test.step('The internal navigation is the side navigation', async () => {
		await page.getByRole('link', { name: 'Aller à la navigation interne' }).focus();
		await page.keyboard.press('Enter');
		await expect(page.getByRole('navigation', { name: 'Scénarios' })).toBeFocused();
	});
	await test.step('The content is the page', async () => {
		await page.getByRole('link', { name: 'Aller au contenu' }).focus();
		await page.keyboard.press('Enter');
		await expect(page.getByRole('main')).toBeFocused();
	});
});
