import type { Locator } from '@playwright/test';
import { LuHarness } from '../core/harness.ts';
import type { LuHarnessScope, LuHarnessText } from '../core/scope.ts';
import { locateByTestId } from '../select/locate.ts';
import { createToastHarness, type LuToastHarness } from './toast.harness.ts';
import { describeToastFilter, type LuToastFilter, runToastQuery, toToastQuery, type ToastSnapshot } from './toast-query.ts';

/**
 * The outlet every toast is rendered in. Its tag, not an ARIA hook: the stack's only accessible
 * trait is an unnamed `aria-live` region, which other components render too. `lu-toasts` is the
 * selector products write in their own template, as stable as anything the component publishes.
 */
const HOST_SELECTOR = 'lu-toasts';

/**
 * The `lu-toasts` outlet: the stack of toasts an application raises through `LuToastsService` or
 * the outlet's `sources`.
 *
 * Toasts are looked for by their message, their title or their type — the message on its whole
 * text, a `RegExp` as it is:
 *
 * ```ts
 * const toasts = LuToastsHarness.on(page);
 * const saved = await toasts.waitForNewToast(() => save.click(), { type: 'Success' });
 * expect(await saved.message()).toBe('Saved');
 * ```
 *
 * Unlike the other harnesses, this one marks the page: to keep reaching a toast while the stack
 * shifts, it stamps a `data-lu-harness-toast` attribute on each toast it meets. The component never
 * reads it.
 */
export class LuToastsHarness extends LuHarness {
	protected constructor(host: Locator) {
		super(host);
	}

	/**
	 * The toasts of the page, or of a subtree: the one `lu-toasts` outlet an application renders,
	 * usually next to its layout. There is no `byLabel`: the outlet has no label, and there is only
	 * one of it — several would render the same toasts, and finding them fails loudly.
	 */
	static on(scope: LuHarnessScope): LuToastsHarness {
		return new LuToastsHarness(scope.locator(HOST_SELECTOR));
	}

	/** Finds the outlet by a `data-testid` carried by the `lu-toasts` element itself. */
	static byTestId(scope: LuHarnessScope, testId: string): LuToastsHarness {
		return new LuToastsHarness(locateByTestId(scope, HOST_SELECTOR, testId));
	}

	/** Wraps an outlet that was located by other means. */
	static from(host: Locator): LuToastsHarness {
		return new LuToastsHarness(host);
	}

	/**
	 * One toast, by its message or by a filter on its message, title and type. The harness meets
	 * its toast on the first call made on it, waiting for one to be shown, and keeps that one from
	 * then on.
	 *
	 * Strict, as a Playwright locator is: when several toasts match, the first call fails. Narrow
	 * the filter, or use `waitForNewToast()` or `toasts()`, which tell identical toasts apart.
	 */
	toast(filter: LuHarnessText | LuToastFilter): LuToastHarness {
		return createToastHarness(this.host, { filter: toFilter(filter) });
	}

	/**
	 * Waits for a toast matching the filter to be shown — any toast without one — and returns the
	 * newest of those, last in display order.
	 *
	 * That toast may have been shown before the call: when the action under test can raise a toast
	 * identical to one already there, use `waitForNewToast()`, which only takes a toast raised by
	 * the action.
	 *
	 * With `pauseAutoDismiss`, the toast's delay is paused as it is found, so that it cannot expire
	 * while the test reads it: see `LuToastHarness.pauseAutoDismiss()`.
	 */
	async waitForToast(filter: LuHarnessText | LuToastFilter = {}, options: LuToastWaitOptions = {}): Promise<LuToastHarness> {
		const found = await this.#wait(toFilter(filter), [], options);
		return this.#harness(found);
	}

	/**
	 * Runs an action, then waits for a toast it raised — one matching the filter, any without one —
	 * and returns it, the newest when it raised several. The toasts shown before the action are
	 * never taken, even when they match: this is how a test tells "saved again" from "saved once".
	 *
	 * ```ts
	 * const error = await toasts.waitForNewToast(() => submit.click(), { type: 'Error' }, { pauseAutoDismiss: true });
	 * ```
	 *
	 * With `pauseAutoDismiss`, the toast's delay is paused as it is found, so that it cannot expire
	 * while the test reads it: see `LuToastHarness.pauseAutoDismiss()`.
	 */
	async waitForNewToast(action: () => Promise<unknown>, filter: LuHarnessText | LuToastFilter = {}, options: LuToastWaitOptions = {}): Promise<LuToastHarness> {
		const before = await runToastQuery(this.host, { stamp: 'all' });
		await action();
		const found = await this.#wait(
			toFilter(filter),
			before.map((toast) => toast.uid).filter((uid): uid is string => uid !== null),
			options,
		);
		return this.#harness(found);
	}

	/**
	 * Every toast shown right now, in display order, each harness bound to its own toast: closing
	 * the first one does not change what the second one reads.
	 */
	async toasts(): Promise<LuToastHarness[]> {
		const found = await runToastQuery(this.host, { stamp: 'all' });
		return found.map((toast) => createToastHarness(this.host, { uid: toast.uid! }));
	}

	/**
	 * The message of every toast shown right now, in display order, titles excluded and HTML
	 * messages read as their text. What a test polls on:
	 *
	 * ```ts
	 * await expect.poll(() => toasts.messages()).toContain('Saved');
	 * ```
	 */
	async messages(): Promise<string[]> {
		return (await runToastQuery(this.host, { stamp: 'none' })).map((toast) => toast.message);
	}

	/**
	 * Closes every toast through its own close button, one at a time, and returns once none is
	 * left. Each round closes a toast whose button lies within the viewport, which a stack fixed to
	 * the bottom of the page needs once it outgrows the screen.
	 *
	 * Like `dismiss()`, it leaves the pointer over the stack.
	 */
	async dismissAll(): Promise<void> {
		for (;;) {
			const found = await runToastQuery(this.host, { stamp: 'all' });
			const next = found.find((toast) => toast.closeInViewport) ?? found[0];
			if (!next) {
				return;
			}
			await createToastHarness(this.host, { uid: next.uid! }).dismiss();
		}
	}

	/** Waits for a toast matching the filter, outside the excluded ones, stamping the newest. */
	async #wait(filter: LuToastFilter, exclude: string[], { timeout, pauseAutoDismiss }: LuToastWaitOptions): Promise<ToastSnapshot> {
		try {
			const timer = pauseAutoDismiss ? { timer: 'pause' as const } : {};
			const found = await runToastQuery(this.host, { ...toToastQuery(filter), exclude, stamp: 'last', ...timer }, { timeout });
			return found[found.length - 1]!;
		} catch (error) {
			if (error instanceof Error && error.name === 'TimeoutError') {
				error.message = `LuToastsHarness: no ${exclude.length > 0 ? 'new ' : ''}toast matching ${describeToastFilter(filter)} was shown.\n${error.message}`;
			}
			throw error;
		}
	}

	#harness(toast: ToastSnapshot): LuToastHarness {
		return createToastHarness(this.host, { uid: toast.uid! });
	}
}

/** How `waitForToast()` and `waitForNewToast()` wait, and what they do with the toast they find. */
export interface LuToastWaitOptions {
	/** How long to wait for the toast, in milliseconds. Playwright's default timeout otherwise. */
	timeout?: number;
	/** Pauses the toast's auto-dismiss delay as it is found, so that it cannot expire while read. */
	pauseAutoDismiss?: boolean;
}

/** A message alone stands for a filter on it. */
function toFilter(filter: LuHarnessText | LuToastFilter): LuToastFilter {
	return typeof filter === 'string' || filter instanceof RegExp ? { message: filter } : filter;
}
