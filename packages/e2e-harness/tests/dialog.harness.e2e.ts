import { expect, test, type Page } from '@playwright/test';
import { LuDialogHarness } from '../src/dialog/index.ts';
import { openStory } from './story.ts';
import { DIALOG_CAN_CLOSE_STORY, DIALOG_CONFIRMATION_STORY, DIALOG_MULTIPLE_NO_POPOVER_STORY, DIALOG_MULTIPLE_STORY, DIALOG_STORY, DIALOG_WITH_FORM_STORY, DIALOG_WITH_TABS_STORY } from './stories.ts';

const BASIC_TITLE = 'Template driven header';

/** Opens the stack of the Multiple story up to `count` dialogs, through each dialog's own trigger. */
async function openStack(page: Page, count: number): Promise<void> {
	await page.getByRole('button', { name: 'Open Dialog' }).click();
	for (let level = 1; level < count; level++) {
		const dialog = LuDialogHarness.byTitle(page, `Dialog ${level}`);
		await dialog.waitForOpen();
		await dialog.scope.getByRole('button', { name: 'Open Dialog' }).click();
	}
	await LuDialogHarness.byTitle(page, `Dialog ${count}`).waitForOpen();
}

test.describe('LuDialogHarness', () => {
	test.describe('a single dialog', () => {
		test('finds a dialog by its title once the trigger opens it, and reads that title', async ({ page }) => {
			await openStory(page, DIALOG_STORY);
			const dialog = LuDialogHarness.byTitle(page, BASIC_TITLE);
			expect(await dialog.isOpen()).toBe(false);

			await page.getByRole('button', { name: 'Open Template-driven Dialog' }).click();
			await dialog.waitForOpen();

			expect(await dialog.isOpen()).toBe(true);
			expect(await dialog.title()).toBe(BASIC_TITLE);
			expect(await dialog.isAlert()).toBe(false);
			expect(await dialog.hasCloseButton()).toBe(true);
			expect(await dialog.isTopmost()).toBe(true);
		});

		test('matches the whole title, unless given a RegExp', async ({ page }) => {
			await openStory(page, DIALOG_STORY);
			await page.getByRole('button', { name: 'Open Template-driven Dialog' }).click();
			await LuDialogHarness.byTitle(page, BASIC_TITLE).waitForOpen();

			expect(await LuDialogHarness.byTitle(page, 'Template driven').isOpen()).toBe(false);
			expect(await LuDialogHarness.byTitle(page, 'template driven header').isOpen()).toBe(false);
			expect(await LuDialogHarness.byTitle(page, /driven header/).isOpen()).toBe(true);
		});

		test('reads the title of the topmost dialog once its header has rendered', async ({ page }) => {
			await openStory(page, DIALOG_STORY);
			await page.getByRole('button', { name: 'Open Template-driven Dialog' }).click();

			const dialog = await LuDialogHarness.topmost(page);

			await expect.poll(() => dialog.title()).toBe(BASIC_TITLE);
		});

		test('lists the footer actions in display order', async ({ page }) => {
			await openStory(page, DIALOG_STORY);
			await page.getByRole('button', { name: 'Open Template-driven Dialog' }).click();
			const dialog = LuDialogHarness.byTitle(page, BASIC_TITLE);
			await dialog.waitForOpen();

			expect(await dialog.footerActionLabels()).toEqual(['Confirm', 'Cancel']);
		});

		test('closes through a footer action', async ({ page }) => {
			await openStory(page, DIALOG_STORY);
			await page.getByRole('button', { name: 'Open Template-driven Dialog' }).click();
			const dialog = LuDialogHarness.byTitle(page, BASIC_TITLE);
			await dialog.waitForOpen();

			await dialog.clickFooterAction('Confirm');
			await dialog.waitForClosed();

			expect(await dialog.isOpen()).toBe(false);
		});

		test('finds the dialog again once it is opened a second time', async ({ page }) => {
			await openStory(page, DIALOG_STORY);
			const trigger = page.getByRole('button', { name: 'Open Template-driven Dialog' });
			const dialog = LuDialogHarness.byTitle(page, BASIC_TITLE);

			await trigger.click();
			await dialog.waitForOpen();
			await dialog.clickFooterAction('Cancel');
			await dialog.waitForClosed();

			await trigger.click();
			await dialog.waitForOpen();
			expect(await dialog.isOpen()).toBe(true);
		});

		test('reads the content text', async ({ page }) => {
			await openStory(page, DIALOG_STORY);
			await page.getByRole('button', { name: 'Open Template-driven Dialog' }).click();
			const dialog = LuDialogHarness.byTitle(page, BASIC_TITLE);
			await dialog.waitForOpen();

			expect(await dialog.contentText()).toBe('Template-driven content');
		});

		test('reads only the content of the visible tab', async ({ page }) => {
			await openStory(page, DIALOG_WITH_TABS_STORY);
			await page.getByRole('button', { name: 'Open Template-driven Dialog with tabs' }).click();
			const dialog = LuDialogHarness.byTitle(page, 'Title');
			await dialog.waitForOpen();

			await expect.poll(() => dialog.contentText()).toBe('Content 1');
		});

		test('dismisses through the header close button', async ({ page }) => {
			await openStory(page, DIALOG_STORY);
			await page.getByRole('button', { name: 'Open Template-driven Dialog' }).click();
			const dialog = LuDialogHarness.byTitle(page, BASIC_TITLE);
			await dialog.waitForOpen();

			await dialog.dismiss();

			expect(await dialog.isOpen()).toBe(false);
		});

		test('waits for the dialog to open before dismissing it, through either gesture', async ({ page }) => {
			await openStory(page, DIALOG_STORY);
			const trigger = page.getByRole('button', { name: 'Open Template-driven Dialog' });
			const dialog = LuDialogHarness.byTitle(page, BASIC_TITLE);

			// No `waitForOpen`: the dialog, and the header that names it, render after the click returns.
			await trigger.click();
			await dialog.dismiss();
			expect(await dialog.isOpen()).toBe(false);

			await trigger.click();
			expect(await dialog.tryDismiss()).toBe(true);
		});

		test('reads no title and no alert once the dialog is closed, without waiting', async ({ page }) => {
			await openStory(page, DIALOG_STORY);
			await page.getByRole('button', { name: 'Open Template-driven Dialog' }).click();
			const dialog = await LuDialogHarness.topmost(page);
			await expect.poll(() => dialog.title()).toBe(BASIC_TITLE);

			await dialog.dismiss();

			expect(await dialog.title()).toBeNull();
			expect(await dialog.isAlert()).toBe(false);
		});

		test('dismisses through Escape', async ({ page }) => {
			await openStory(page, DIALOG_STORY);
			await page.getByRole('button', { name: 'Open Template-driven Dialog' }).click();
			const dialog = LuDialogHarness.byTitle(page, BASIC_TITLE);
			await dialog.waitForOpen();

			await dialog.dismiss({ via: 'escape' });

			expect(await dialog.isOpen()).toBe(false);
		});

		for (const mode of ['drawer', 'drawer-from-bottom', 'sheet']) {
			test(`works the same in ${mode} mode`, async ({ page }) => {
				await openStory(page, DIALOG_STORY, { mode });
				await page.getByRole('button', { name: 'Open Template-driven Dialog' }).click();
				const dialog = LuDialogHarness.byTitle(page, BASIC_TITLE);
				await dialog.waitForOpen();

				expect(await dialog.title()).toBe(BASIC_TITLE);
				expect(await dialog.footerActionLabels()).toEqual(['Confirm', 'Cancel']);

				await dialog.dismiss();
				expect(await dialog.isOpen()).toBe(false);
			});
		}

		test('finds a dialog by the aria-label it was opened with', async ({ page }) => {
			await openStory(page, DIALOG_STORY, { ariaLabel: 'Settings' });
			await page.getByRole('button', { name: 'Open Template-driven Dialog' }).click();
			const dialog = LuDialogHarness.byTitle(page, 'Settings');
			await dialog.waitForOpen();

			expect(await dialog.title()).toBe('Settings');
			expect(await LuDialogHarness.byTitle(page, BASIC_TITLE).isOpen()).toBe(false);
		});

		test('reports an alert dialog, which refuses every dismissal', async ({ page }) => {
			await openStory(page, DIALOG_STORY, { alert: true });
			await page.getByRole('button', { name: 'Open Template-driven Dialog' }).click();
			const dialog = LuDialogHarness.byTitle(page, BASIC_TITLE);
			await dialog.waitForOpen();

			expect(await dialog.isAlert()).toBe(true);
			expect(await dialog.hasCloseButton()).toBe(false);
			expect(await dialog.tryDismiss({ via: 'escape', settleTimeout: 300 })).toBe(false);
			expect(await dialog.isOpen()).toBe(true);
			await expect(dialog.dismiss()).rejects.toThrow(/close button/);

			await dialog.clickFooterAction('Confirm');
			await dialog.waitForClosed();
		});

		test('exposes the dialog as a scope for what it holds', async ({ page }) => {
			await openStory(page, DIALOG_WITH_FORM_STORY);
			await page.getByRole('button', { name: 'Open Template-driven Dialog with Form inside' }).click();
			const dialog = LuDialogHarness.byTitle(page, BASIC_TITLE);
			await dialog.waitForOpen();

			const field = dialog.scope.getByLabel('Example input');
			await field.fill('Hello');

			await expect(field).toHaveValue('Hello');
			expect(await dialog.footerActionLabels()).toEqual(['Submit', 'Cancel']);
		});
	});

	test.describe('stacked dialogs', () => {
		test('returns the last opened dialog as the topmost, and lists them all bottom to top', async ({ page }) => {
			await openStory(page, DIALOG_MULTIPLE_STORY);
			await openStack(page, 3);

			const top = await LuDialogHarness.topmost(page);
			expect(await top.title()).toBe('Dialog 3');
			expect(await top.isTopmost()).toBe(true);

			const dialogs = await LuDialogHarness.all(page);
			expect(await Promise.all(dialogs.map((dialog) => dialog.title()))).toEqual(['Dialog 1', 'Dialog 2', 'Dialog 3']);
		});

		test('matches the whole title among stacked dialogs sharing a prefix', async ({ page }) => {
			await openStory(page, DIALOG_MULTIPLE_STORY);
			await openStack(page, 3);

			expect(await LuDialogHarness.byTitle(page, 'Dialog').isOpen()).toBe(false);
			expect(await LuDialogHarness.byTitle(page, 'Dialog 2').title()).toBe('Dialog 2');
			expect(await LuDialogHarness.byTitle(page, /^Dialog \d$/).locator.count()).toBe(3);
		});

		test('dismisses the topmost dialog only', async ({ page }) => {
			await openStory(page, DIALOG_MULTIPLE_STORY);
			await openStack(page, 3);

			await LuDialogHarness.byTitle(page, 'Dialog 3').dismiss({ via: 'escape' });

			expect(await LuDialogHarness.all(page)).toHaveLength(2);
			expect(await LuDialogHarness.byTitle(page, 'Dialog 2').isTopmost()).toBe(true);
			expect(await (await LuDialogHarness.topmost(page)).title()).toBe('Dialog 2');
		});

		test('keeps a topmost harness on its own dialog once it closes', async ({ page }) => {
			await openStory(page, DIALOG_MULTIPLE_STORY);
			await openStack(page, 3);
			const top = await LuDialogHarness.topmost(page);

			await top.dismiss();

			expect(await top.isOpen()).toBe(false);
			expect(await top.isTopmost()).toBe(false);
			expect(await LuDialogHarness.all(page)).toHaveLength(2);
		});

		test('refuses to press Escape for a dialog that another one covers', async ({ page }) => {
			await openStory(page, DIALOG_MULTIPLE_STORY);
			await openStack(page, 3);
			const bottom = LuDialogHarness.byTitle(page, 'Dialog 1');

			expect(await bottom.isTopmost()).toBe(false);
			await expect(bottom.dismiss({ via: 'escape' })).rejects.toThrow(/above/);
			// The backdrop of the dialogs above covers its close button as well: it fails as fast.
			await expect(bottom.dismiss()).rejects.toThrow(/above/);
			await expect(bottom.tryDismiss()).rejects.toThrow(/above/);

			expect(await LuDialogHarness.all(page)).toHaveLength(3);
			expect(await bottom.isOpen()).toBe(true);
		});

		test('waits for a dialog opened above a known one', async ({ page }) => {
			await openStory(page, DIALOG_MULTIPLE_STORY);
			await openStack(page, 1);
			const first = await LuDialogHarness.topmost(page);

			await first.scope.getByRole('button', { name: 'Open Dialog' }).click();
			const second = await LuDialogHarness.topmost(page, { above: first });

			await expect.poll(() => second.title()).toBe('Dialog 2');
		});

		test('wraps a dialog located by other means, from the dialog itself or from inside it', async ({ page }) => {
			await openStory(page, DIALOG_MULTIPLE_STORY);
			await openStack(page, 2);

			const byRole = LuDialogHarness.from(page.getByRole('dialog', { name: 'Dialog 1' }));
			expect(await byRole.title()).toBe('Dialog 1');

			const byContent = LuDialogHarness.from(page.getByRole('heading', { name: 'Dialog 2' }));
			expect(await byContent.title()).toBe('Dialog 2');
			expect(await byContent.isTopmost()).toBe(true);
		});

		test('stacks in default mode as well', async ({ page }) => {
			await openStory(page, DIALOG_MULTIPLE_STORY, { mode: 'default' });
			await openStack(page, 2);

			expect(await (await LuDialogHarness.topmost(page)).title()).toBe('Dialog 2');

			await LuDialogHarness.byTitle(page, 'Dialog 2').dismiss({ via: 'escape' });
			expect(await LuDialogHarness.byTitle(page, 'Dialog 1').isTopmost()).toBe(true);
		});

		test('stacks the same without the popover top layer', async ({ page }) => {
			await openStory(page, DIALOG_MULTIPLE_NO_POPOVER_STORY);
			await openStack(page, 3);

			expect(await (await LuDialogHarness.topmost(page)).title()).toBe('Dialog 3');

			await LuDialogHarness.byTitle(page, 'Dialog 3').dismiss({ via: 'escape' });
			expect(await (await LuDialogHarness.topmost(page)).title()).toBe('Dialog 2');
			expect(await LuDialogHarness.all(page)).toHaveLength(2);
		});
	});

	test.describe('a confirmation on top of a dialog', () => {
		test('becomes the topmost, and confirming it closes it only', async ({ page }) => {
			await openStory(page, DIALOG_CONFIRMATION_STORY);
			await page.getByRole('button', { name: 'Open Dialog with confirmation on dismiss' }).click();
			const dialog = LuDialogHarness.byTitle(page, 'Dialog');
			await dialog.waitForOpen();
			expect(await dialog.contentText()).toBe('');

			await dialog.clickFooterAction('Cancel with confirmation');
			const confirmation = await LuDialogHarness.topmost(page, { above: dialog });

			expect(await confirmation.title()).toBe('Confirmation');
			expect(await confirmation.contentText()).toBe('Lorem ipsum dolor');
			// `Dialog` never reaches `Confirmation`, nor does it resolve to both.
			expect(await dialog.title()).toBe('Dialog');
			expect(await dialog.isTopmost()).toBe(false);

			await confirmation.clickFooterAction('Confirm');
			await confirmation.waitForClosed();

			expect(await dialog.isOpen()).toBe(true);
			expect(await dialog.isTopmost()).toBe(true);
		});

		test.describe('with a short action timeout', () => {
			// A click on a footer action that does not exist only ends with the action timeout.
			test.use({ actionTimeout: 1_000 });

			test('clicks a footer action by its whole label only', async ({ page }) => {
				await openStory(page, DIALOG_CONFIRMATION_STORY);
				await page.getByRole('button', { name: 'Open Dialog with confirmation on dismiss' }).click();
				const dialog = LuDialogHarness.byTitle(page, 'Dialog');
				await dialog.waitForOpen();

				// The footer offers `Cancel with confirmation`, and no `Cancel`.
				await expect(dialog.clickFooterAction('Cancel')).rejects.toThrow();

				expect(await LuDialogHarness.all(page)).toHaveLength(1);
				expect(await dialog.isOpen()).toBe(true);
			});
		});
	});

	test.describe('guards', () => {
		test('reports a refused dismissal when canClose refuses it', async ({ page }) => {
			await openStory(page, DIALOG_CAN_CLOSE_STORY, { canClose: false });
			await page.getByRole('button', { name: 'Open dialog' }).click();
			const dialog = await LuDialogHarness.topmost(page);

			expect(await dialog.tryDismiss({ settleTimeout: 300 })).toBe(false);
			expect(await dialog.tryDismiss({ via: 'escape', settleTimeout: 300 })).toBe(false);
			expect(await dialog.isOpen()).toBe(true);
		});

		test('still closes through an action closing with a result, which no guard applies to', async ({ page }) => {
			await openStory(page, DIALOG_CAN_CLOSE_STORY, { canClose: false });
			await page.getByRole('button', { name: 'Open dialog' }).click();
			const dialog = await LuDialogHarness.topmost(page);

			await dialog.clickFooterAction('Confirm');
			await dialog.waitForClosed();

			expect(await dialog.isOpen()).toBe(false);
		});

		test('reports an accepted dismissal when canClose accepts it', async ({ page }) => {
			await openStory(page, DIALOG_CAN_CLOSE_STORY, { canClose: true });
			await page.getByRole('button', { name: 'Open dialog' }).click();
			const dialog = await LuDialogHarness.topmost(page);

			expect(await dialog.tryDismiss({ via: 'escape' })).toBe(true);
			expect(await dialog.isOpen()).toBe(false);
		});

		test('refuses Escape but not the close button when canCloseWithBackdrop is off', async ({ page }) => {
			await openStory(page, DIALOG_CAN_CLOSE_STORY, { canCloseWithBackdrop: false });
			await page.getByRole('button', { name: 'Open dialog' }).click();
			const dialog = await LuDialogHarness.topmost(page);

			expect(await dialog.tryDismiss({ via: 'escape', settleTimeout: 300 })).toBe(false);
			expect(await dialog.tryDismiss({ via: 'closeButton' })).toBe(true);
		});

		test('reads no title on a dialog whose header holds no heading', async ({ page }) => {
			await openStory(page, DIALOG_CAN_CLOSE_STORY);
			await page.getByRole('button', { name: 'Open dialog' }).click();
			const dialog = await LuDialogHarness.topmost(page);
			// Waits for the whole dialog to have rendered, so that `null` is not a header not there yet.
			await expect.poll(() => dialog.footerActionLabels()).toEqual(['Confirm', 'Cancel']);

			expect(await dialog.title()).toBeNull();
		});
	});
});
