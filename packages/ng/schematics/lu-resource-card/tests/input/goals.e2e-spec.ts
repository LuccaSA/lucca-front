import { expect, test } from '@playwright/test';

test('lists the goals', async ({ page }) => {
	await page.goto('/goals');
	await expect(page.locator('lu-resource-card')).toHaveCount(3);
});
