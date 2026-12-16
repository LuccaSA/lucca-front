import { expect, type Page, test } from '@playwright/test';
import { LuToastsHarness } from '../src/toast/index.ts';
import { openStory } from './story.ts';
import { TOASTS_QA_STORY, TOASTS_STORY } from './stories.ts';

/** The message shared by the first four toasts of the QA story. */
const LONG_LOREM = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.';

/** The message of the titled toast of the QA story, and the text of its HTML one. */
const SHORT_LOREM = 'Lorem ipsum dolor sit amet.';

const FLATUS =
	'Flatus obsequiorum potest inanes pomerium obsequiorum credi homines vero caelibes orbos potest vile diversitate flatus, obsequiorum potest inanes pomerium obsequiorum credi homines vero caelibes orbos.';

const UNTYPED = 'Toast sans type, sans icône.';

/** Every message the documentation story draws from, read as text. */
const DOC_MESSAGES = ['Lorem ipsum', 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt.', 'Lorem ipsum dolor'];

/** Every title the documentation story draws from, `null` standing for none. */
const DOC_TITLES = ['Titre du toast', 'Titre du toast long, très très très très très très long', null];

/** One of the documentation story's buttons. Exact, since `Toast` is part of every other name. */
function trigger(page: Page, name: string) {
	return page.getByRole('button', { name, exact: true });
}

test.describe('LuToastsHarness', () => {
	test.describe('reading a stack', () => {
		test.beforeEach(async ({ page }) => {
			await openStory(page, TOASTS_QA_STORY);
		});

		test('lists every message in display order, title excluded and HTML read as text', async ({ page }) => {
			const toasts = LuToastsHarness.on(page);

			await expect.poll(() => toasts.messages()).toEqual([LONG_LOREM, LONG_LOREM, LONG_LOREM, LONG_LOREM, SHORT_LOREM, SHORT_LOREM, FLATUS, UNTYPED]);
		});

		test('reads the type of each toast, null for an untyped one', async ({ page }) => {
			const toasts = await LuToastsHarness.on(page).toasts();

			const types = await Promise.all(toasts.map((toast) => toast.type()));

			expect(types).toEqual(['Info', 'Success', 'Warning', 'Error', 'Info', 'Info', 'Info', null]);
		});

		test('reads the title of a toast, never taking a <strong> of an HTML message for one', async ({ page }) => {
			const toasts = LuToastsHarness.on(page);
			const all = await toasts.toasts();

			expect(await Promise.all(all.map((toast) => toast.title()))).toEqual([null, null, null, null, 'Titre du toast', null, 'Message long', null]);
			expect(await toasts.toast({ title: 'Titre du toast' }).message()).toBe(SHORT_LOREM);
			expect(await toasts.toast(UNTYPED).title()).toBeNull();
		});

		test('reads the line break of an HTML message as a space', async ({ page }) => {
			await page
				.locator('.toast-item-content-description')
				.last()
				.evaluate((message) => (message.innerHTML = 'Saved<br>Successfully'));
			const toast = LuToastsHarness.on(page).toast('Saved Successfully');

			expect(await toast.message()).toBe('Saved Successfully');
		});

		test('matches a message on its whole text, and a RegExp as it is', async ({ page }) => {
			const toasts = LuToastsHarness.on(page);

			expect(await toasts.toast(UNTYPED).type()).toBeNull();
			expect(await toasts.toast('Toast sans type').isShown()).toBe(false);
			expect(await toasts.toast(/^Toast sans type/).message()).toBe(UNTYPED);
			expect(await toasts.toast(/^Flatus/).title()).toBe('Message long');
		});

		test('fails loudly when a message is shared by several toasts, until narrowed by type or title', async ({ page }) => {
			const toasts = LuToastsHarness.on(page);

			await expect(toasts.toast(SHORT_LOREM).message()).rejects.toThrow(/2 toasts/);
			await expect(toasts.toast(LONG_LOREM).type()).rejects.toThrow(/4 toasts/);

			expect(await toasts.toast({ message: SHORT_LOREM, title: 'Titre du toast' }).type()).toBe('Info');
			expect(await toasts.toast({ message: LONG_LOREM, type: 'Error' }).type()).toBe('Error');
			expect(await toasts.toast({ type: 'Warning' }).message()).toBe(LONG_LOREM);
		});

		test('reads no auto-dismiss delay on a toast only a user can close', async ({ page }) => {
			const toasts = await LuToastsHarness.on(page).toasts();

			const delays = await Promise.all(toasts.map((toast) => toast.autoDismissDelay()));

			expect(delays).toEqual(Array(8).fill(null));
		});

		test('dismisses one toast and only that one', async ({ page }) => {
			const toasts = LuToastsHarness.on(page);
			const untyped = toasts.toast(UNTYPED);

			await untyped.dismiss();

			expect(await untyped.isShown()).toBe(false);
			await expect.poll(() => toasts.messages()).toEqual([LONG_LOREM, LONG_LOREM, LONG_LOREM, LONG_LOREM, SHORT_LOREM, SHORT_LOREM, FLATUS]);
		});

		test('keeps each harness on its own toast while the stack shifts', async ({ page }) => {
			const toasts = LuToastsHarness.on(page);
			const all = await toasts.toasts();
			const titled = all[4]!;
			const long = all[6]!;

			await titled.dismiss();
			// A second listing must not take the earlier harnesses off their toasts.
			const again = await toasts.toasts();

			expect(again).toHaveLength(7);
			expect(await long.title()).toBe('Message long');
			expect(await again[5]!.title()).toBe('Message long');
			expect(await titled.isShown()).toBe(false);
			await titled.waitForDismissed({ timeout: 1_000 });
			await expect(titled.message()).rejects.toThrow(/no longer shown/);
		});

		test('gives the locator of a toast once it has met it, never before', async ({ page }) => {
			const untyped = LuToastsHarness.on(page).toast(UNTYPED);

			expect(() => untyped.locator).toThrow(/has not been met yet/);
			expect(await untyped.isShown()).toBe(true);

			await expect(untyped.locator).toHaveCount(1);
			await expect(untyped.locator).toContainText(UNTYPED);
		});

		test('dismisses a toast that is already gone without failing', async ({ page }) => {
			const toast = LuToastsHarness.on(page).toast(UNTYPED);

			await toast.dismiss();
			await toast.dismiss();

			expect(await toast.isShown()).toBe(false);
		});

		test('dismisses every toast', async ({ page }) => {
			const toasts = LuToastsHarness.on(page);

			await toasts.dismissAll();

			expect(await toasts.messages()).toEqual([]);
		});

		test('finds the outlet by a test id carried by lu-toasts itself, or from a locator', async ({ page }) => {
			await page.locator('lu-toasts').evaluate((outlet) => outlet.setAttribute('data-testid', 'app-toasts'));

			expect(await LuToastsHarness.byTestId(page, 'app-toasts').messages()).toHaveLength(8);
			expect(await LuToastsHarness.from(page.locator('lu-toasts')).toast(UNTYPED).isShown()).toBe(true);
		});
	});

	test.describe('toasts raised by the application', () => {
		test.beforeEach(async ({ page }) => {
			await openStory(page, TOASTS_STORY);
		});

		// Every toast that expires is paused as it is met: its delay runs on the machine's clock, which a
		// loaded runner lets the reads below outlast.

		test('returns the toast an action raises, with its type and its delay', async ({ page }) => {
			const toasts = LuToastsHarness.on(page);

			const toast = await toasts.waitForNewToast(() => trigger(page, 'Toast success').click(), {}, { pauseAutoDismiss: true });

			expect(await toast.type()).toBe('Success');
			expect(await toast.autoDismissDelay()).toBe(5_000);
			expect(DOC_MESSAGES).toContain(await toast.message());
			expect(DOC_TITLES).toContain(await toast.title());
		});

		test('waits for a toast raised through the sources of the outlet', async ({ page }) => {
			const toasts = LuToastsHarness.on(page);

			await trigger(page, 'Toast error').click();
			const toast = await toasts.waitForToast({ type: 'Error' }, { pauseAutoDismiss: true });

			expect(await toast.type()).toBe('Error');
			expect(DOC_MESSAGES).toContain(await toast.message());
		});

		test('tells a new toast apart from an identical one already shown', async ({ page }) => {
			const toasts = LuToastsHarness.on(page);

			const first = await toasts.waitForNewToast(() => trigger(page, 'Toast warning').click(), { type: 'Warning' }, { pauseAutoDismiss: true });
			const second = await toasts.waitForNewToast(() => trigger(page, 'Toast warning').click(), { type: 'Warning' }, { pauseAutoDismiss: true });
			await second.dismiss();

			expect(await second.isShown()).toBe(false);
			expect(await first.isShown()).toBe(true);
			expect(await toasts.messages()).toEqual([await first.message()]);
		});

		test('lets a toast only a user can close outlive one that expires on its own', async ({ page }) => {
			const toasts = LuToastsHarness.on(page);

			const manual = await toasts.waitForNewToast(() => trigger(page, 'Toast sans auto kill').click());
			const short = await toasts.waitForNewToast(() => trigger(page, 'Toast 2000ms').click(), {}, { pauseAutoDismiss: true });
			expect(await manual.autoDismissDelay()).toBeNull();
			expect(await short.autoDismissDelay()).toBe(2_000);

			// Resumed by the harness, the delay no longer follows the pointer: no need to move it away.
			await short.resumeAutoDismiss();
			await short.waitForDismissed({ timeout: 10_000 });

			expect(await short.isShown()).toBe(false);
			expect(await manual.isShown()).toBe(true);
		});

		test('keeps a paused toast past its delay, until it is resumed', async ({ page }) => {
			const toasts = LuToastsHarness.on(page);
			const short = await toasts.waitForNewToast(() => trigger(page, 'Toast 2000ms').click(), {}, { pauseAutoDismiss: true });

			// Waiting is the point here: well past the 2 seconds the toast would have lasted.
			await page.waitForTimeout(3_000);
			expect(await short.isShown()).toBe(true);

			await short.resumeAutoDismiss();
			await short.waitForDismissed({ timeout: 10_000 });
			expect(await short.isShown()).toBe(false);
		});

		test('pauses a toast it has already met', async ({ page }) => {
			const toasts = LuToastsHarness.on(page);
			const short = await toasts.waitForNewToast(() => trigger(page, 'Toast 2000ms').click());

			await short.pauseAutoDismiss();
			await page.waitForTimeout(3_000);

			expect(await short.isShown()).toBe(true);
		});

		test('expires a toast at once, as the component does once its delay has passed', async ({ page }) => {
			const toasts = LuToastsHarness.on(page);
			// Paused: left alone, it would never leave, so leaving can only come from expire().
			const toast = await toasts.waitForNewToast(() => trigger(page, 'Toast success').click(), {}, { pauseAutoDismiss: true });

			await toast.expire();

			expect(await toast.isShown()).toBe(false);
			await toast.expire();
		});

		test('refuses to expire a toast only a user can close', async ({ page }) => {
			const toasts = LuToastsHarness.on(page);
			const manual = await toasts.waitForNewToast(() => trigger(page, 'Toast sans auto kill').click());

			await expect(manual.expire()).rejects.toThrow(/never expires/);
			expect(await manual.isShown()).toBe(true);
		});

		test('reads a template message and closes its toast through its own close button', async ({ page }) => {
			const toasts = LuToastsHarness.on(page);
			await toasts.waitForNewToast(() => trigger(page, 'Toast sans auto kill').click());

			const templated = await toasts.waitForNewToast(() => trigger(page, 'Toast avec template').click(), 'Toast avec button', { pauseAutoDismiss: true });
			expect(await templated.message()).toBe('Toast avec button');
			expect(await templated.title()).toBeNull();
			const messages = await toasts.messages();
			expect(messages).toHaveLength(2);
			expect(messages[1]).toBe('Toast avec button');
			// The escape hatch reaches the template, and only this toast's.
			await expect(templated.locator.getByRole('button', { name: 'Toast avec button', exact: true })).toHaveCount(1);

			await templated.dismiss();

			// The button inside the template raises a toast: none must have been added.
			await expect.poll(() => toasts.messages()).toHaveLength(1);
		});

		test('dismisses every toast of a fixed stack, at the bottom of the page too, but not one off screen alone', async ({ page }) => {
			const toasts = LuToastsHarness.on(page);
			// The switch's own label covers its input, so the label is what a user clicks.
			await page.getByText('Positionnement bas', { exact: true }).click();
			await expect(page.locator('lu-toasts .toasts')).toHaveClass(/mod-bottom/);
			const oldest = await toasts.waitForNewToast(() => trigger(page, 'Toast sans auto kill').click());
			// Enough toasts for the oldest one to be pushed above the top of the viewport, close button
			// included: wholly, since that button sits at the top of a toast whose height varies with its
			// message, drawn at random. How many it takes varies too: raise them until it is out.
			const isAboveViewport = async () => {
				const box = await oldest.locator.boundingBox();
				return !!box && box.y + box.height < 0;
			};
			for (let index = 0; index < 40 && !(await isAboveViewport()); index++) {
				await toasts.waitForNewToast(() => trigger(page, 'Toast sans auto kill').click());
			}
			await expect.poll(isAboveViewport).toBe(true);

			// No scroll brings a fixed stack's oldest toast back: closing it alone fails at once.
			await expect(oldest.dismiss()).rejects.toThrow(/outside the viewport/);
			expect(await oldest.isShown()).toBe(true);

			await toasts.dismissAll();

			expect(await toasts.messages()).toEqual([]);
		});
	});
});
