import type { Locator } from '@playwright/test';
import { LuHarness } from '../core/harness.ts';
import {
	describeToastFilter,
	type LuToastFilter,
	type LuToastType,
	parseAnimationDuration,
	runToastQuery,
	TOAST_CLOSE_SELECTOR,
	TOAST_SELECTOR,
	TOAST_STAMP_ATTRIBUTE,
	toToastQuery,
	type ToastSnapshot,
	type ToastTimerAction,
} from './toast-query.ts';

/** Who a toast harness stands for: a toast it has already met, or the filter it will meet one by. */
type ToastIdentity = { uid: string } | { filter: LuToastFilter };

/** Builds a toast harness; set by the class itself, whose constructor is private. */
let create: (outlet: Locator, identity: ToastIdentity) => LuToastHarness;

/**
 * A toast harness, for `LuToastsHarness` only. Kept out of the package's entrypoint: how a harness
 * finds its toast again is an implementation detail, bound to change once toasts get an id or a role.
 */
export function createToastHarness(outlet: Locator, identity: ToastIdentity): LuToastHarness {
	return create(outlet, identity);
}

/**
 * One toast of a `lu-toasts` stack. Obtained from `LuToastsHarness` — `toast()`, `waitForToast()`,
 * `waitForNewToast()` or `toasts()` — never built by hand.
 *
 * A harness stands for one toast, for as long as that toast lives: once it has met its toast, it
 * keeps reaching that very element even when the toasts before it leave and the stack shifts, or
 * when another toast shows the same message. `toast(filter)` meets its toast on the first call
 * made on it; every other way of obtaining one returns a harness that has already met it.
 *
 * Reading a toast that has left the page fails at once rather than waiting for it to come back.
 */
export class LuToastHarness extends LuHarness {
	readonly #outlet: Locator;
	readonly #filter: LuToastFilter;
	#uid: string | null;

	static {
		create = (outlet, identity) => new LuToastHarness(outlet, identity);
	}

	private constructor(outlet: Locator, identity: ToastIdentity) {
		super(outlet);
		this.#outlet = outlet;
		this.#filter = 'uid' in identity ? {} : identity.filter;
		this.#uid = 'uid' in identity ? identity.uid : null;
	}

	/**
	 * The toast element, as a plain Playwright locator — to reach a button inside a template
	 * message, say. It points at the very toast the harness has met.
	 *
	 * Throws on a harness from `toast(filter)` that has not met its toast yet: a locator is built
	 * synchronously, before any toast could be looked for. Call `isShown()` or a read first, or
	 * obtain the harness from `waitForToast()`, `waitForNewToast()` or `toasts()`, which have
	 * already met it.
	 *
	 * ```ts
	 * const toast = await toasts.waitForToast('Saved');
	 * await toast.locator.getByRole('button', { name: 'Undo' }).click();
	 * ```
	 */
	override get locator(): Locator {
		if (this.#uid === null) {
			throw new Error(
				`LuToastHarness: the toast matching ${describeToastFilter(this.#filter)} has not been met yet, so it has no locator. ` +
					'Call isShown() or a read first, or obtain the harness from waitForToast().',
			);
		}
		return pinnedLocator(this.#outlet, this.#uid);
	}

	/**
	 * The message, title excluded, trimmed. An HTML message is read as its text, links and
	 * emphasis included; a template message as the text it renders.
	 */
	async message(): Promise<string> {
		return (await this.#snapshot()).message;
	}

	/**
	 * The bold title shown above the message, `null` without one.
	 *
	 * The title is told from the message by its shape — a `<div>` holding a single `<strong>`, first
	 * in the toast — so an untitled toast whose template message starts with that very shape would
	 * have it read as a title.
	 */
	async title(): Promise<string | null> {
		return (await this.#snapshot()).title;
	}

	/**
	 * The type of the toast — the value given to `addToast`, `'Info'`, `'Success'`, `'Warning'` or
	 * `'Error'` — or `null` for an untyped one.
	 */
	async type(): Promise<LuToastType | null> {
		return (await this.#snapshot()).type;
	}

	/**
	 * How long the toast stays before closing by itself, in milliseconds — 5000 unless the
	 * application asked for another duration — or `null` when only a user can close it.
	 *
	 * Asserting on it tests that "an error stays until dismissed" without waiting for anything.
	 */
	async autoDismissDelay(): Promise<number | null> {
		return parseAnimationDuration((await this.#snapshot()).animationDuration);
	}

	/**
	 * Whether the toast is on the page right now. Never waits: on a harness from `toast(filter)`
	 * that has not met its toast yet, it answers `false` until one matches.
	 *
	 * Throws when that filter matches several toasts.
	 */
	async isShown(): Promise<boolean> {
		if (this.#uid !== null) {
			return (await this.locator.count()) > 0;
		}
		const found = await runToastQuery(this.#outlet, { ...toToastQuery(this.#filter), stamp: 'single' });
		if (found.length === 0) {
			return false;
		}
		this.#pin(found);
		return true;
	}

	/**
	 * Closes the toast through its close button, then waits for it to leave the page. Does nothing
	 * when it has already left, closed by itself or by something else.
	 *
	 * The pointer is left where the close button was: the toast sliding under it is then hovered,
	 * which pauses its timer. Move the mouse away before waiting for another toast to expire.
	 *
	 * Throws at once when the close button is out of reach: on a `position: fixed` stack longer
	 * than the screen, the oldest toasts are pushed off it, where no scroll can bring them and no
	 * user can click them either. Close the newer toasts first, or use `dismissAll()`, which
	 * closes the reachable ones until the others come into view.
	 */
	async dismiss(): Promise<void> {
		await this.#meet();
		const toast = this.locator;
		const [snapshot] = await runToastQuery(this.#outlet, { uid: this.#uid!, stamp: 'none', reveal: true });
		if (!snapshot) {
			return;
		}
		if (!snapshot.closeInViewport) {
			throw new Error(
				`LuToastHarness: the close button of the toast ${JSON.stringify(snapshot.message)} is outside the viewport and cannot be scrolled into it. ` +
					'Close the newer toasts of the stack first, or use dismissAll().',
			);
		}
		const gone = toast.waitFor({ state: 'detached' });
		const click = toast.locator(TOAST_CLOSE_SELECTOR).click();
		// The toast can expire before the click lands, and leaving is all a dismiss asks for: a click
		// that never finds its button again is not a failure, as long as the toast is gone.
		click.catch(() => undefined);
		await Promise.race([click, gone]);
		await gone;
	}

	/**
	 * Waits for the toast to leave the page: on its own once its delay has run out, or because
	 * something else closed it. Returns at once when it has already left.
	 *
	 * A toast under the pointer or holding the focus never expires — the component pauses it — so
	 * move the mouse away first (`page.mouse.move(0, 0)`); this does not move it for you. The delay
	 * is a CSS animation on the close button, not a timer: `page.clock` does not speed it up, and a
	 * screenshot taken with `animations: 'disabled'` finishes it, closing every toast that would
	 * expire. To test what follows an expiry without waiting for it, use `expire()`.
	 */
	async waitForDismissed(options: { timeout?: number } = {}): Promise<void> {
		await this.#meet(options.timeout);
		await this.locator.waitFor({ state: 'detached', timeout: options.timeout });
	}

	/**
	 * Stops the toast from closing by itself: its delay stands still until `resumeAutoDismiss()`.
	 * Does nothing on a toast only a user can close.
	 *
	 * The delay is a CSS animation, which runs on the machine's own clock and not on `page.clock`:
	 * on a loaded runner, a few reads can outlast it. Pausing it is what makes a test reading a toast
	 * that expires deterministic. To leave no gap at all between a toast being shown and its pause,
	 * pass `{ pauseAutoDismiss: true }` to `waitForToast()` or `waitForNewToast()` instead.
	 *
	 * Once paused or resumed by the harness, the toast no longer follows the pointer: hovering it
	 * stops pausing it.
	 *
	 * Throws when the toast is no longer shown.
	 */
	async pauseAutoDismiss(): Promise<void> {
		await this.#driveTimer('pause');
	}

	/**
	 * Lets the delay of a toast paused by `pauseAutoDismiss()` run again, from where it stood.
	 *
	 * Throws when the toast is no longer shown.
	 */
	async resumeAutoDismiss(): Promise<void> {
		await this.#driveTimer('resume');
	}

	/**
	 * Runs the toast's delay out at once, so that the component closes it as it does once the delay
	 * has passed, then waits for it to leave the page. Tests what follows an expiry without waiting
	 * for it. Does nothing when the toast has already left.
	 *
	 * Throws on a toast only a user can close, which never expires.
	 */
	async expire(): Promise<void> {
		await this.#meet();
		const [snapshot] = await runToastQuery(this.#outlet, { uid: this.#uid!, stamp: 'none' });
		if (!snapshot) {
			return;
		}
		if (parseAnimationDuration(snapshot.animationDuration) === null) {
			throw new Error(`LuToastHarness: the toast ${JSON.stringify(snapshot.message)} never expires: only a user can close it. Use dismiss().`);
		}
		const gone = this.locator.waitFor({ state: 'detached' });
		await runToastQuery(this.#outlet, { uid: this.#uid!, stamp: 'none', timer: 'finish' });
		await gone;
	}

	/** Pauses or resumes the toast's delay, failing on a toast that has left. */
	async #driveTimer(action: ToastTimerAction): Promise<void> {
		await this.#meet();
		const [snapshot] = await runToastQuery(this.#outlet, { uid: this.#uid!, stamp: 'none', timer: action });
		if (!snapshot) {
			throw new Error('LuToastHarness: the toast is no longer shown. It expired or was dismissed; a harness never moves on to another toast.');
		}
	}

	/** Waits for the toast to be met, if it has not been yet, by the filter it was asked for. */
	async #meet(timeout?: number): Promise<void> {
		if (this.#uid === null) {
			this.#pin(await runToastQuery(this.#outlet, { ...toToastQuery(this.#filter), stamp: 'single' }, { timeout }));
		}
	}

	/** Everything a read needs, in one go, failing at once on a toast that has left. */
	async #snapshot(): Promise<ToastSnapshot> {
		if (this.#uid === null) {
			const found = await runToastQuery(this.#outlet, { ...toToastQuery(this.#filter), stamp: 'single' }, {});
			return this.#pin(found);
		}
		const [snapshot] = await runToastQuery(this.#outlet, { uid: this.#uid, stamp: 'none' });
		if (!snapshot) {
			throw new Error('LuToastHarness: the toast is no longer shown. It expired or was dismissed; a harness never moves on to another toast.');
		}
		return snapshot;
	}

	/** Keeps the only toast found, and fails the way Playwright's strict mode does on several. */
	#pin(found: ToastSnapshot[]): ToastSnapshot {
		const [snapshot] = found;
		if (found.length !== 1 || !snapshot?.uid) {
			throw new Error(
				`LuToastHarness: ${describeToastFilter(this.#filter)} matches ${found.length} toasts (${found.map((toast) => JSON.stringify(toast.message)).join(', ')}). ` +
					'Narrow it down with a type or a title, or tell them apart with waitForNewToast() or toasts().',
			);
		}
		this.#uid = snapshot.uid;
		return snapshot;
	}
}

/** The toast a harness has stamped, which no other toast can ever match. */
function pinnedLocator(outlet: Locator, uid: string): Locator {
	return outlet.locator(`${TOAST_SELECTOR}[${TOAST_STAMP_ATTRIBUTE}="${uid}"]`);
}
