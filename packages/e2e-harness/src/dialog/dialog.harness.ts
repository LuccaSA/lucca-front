import type { Locator, Page } from '@playwright/test';
import { LuHarness } from '../core/harness.ts';
import { exactText, type LuHarnessScope, type LuHarnessText } from '../core/scope.ts';

/**
 * The root of an open dialog: the CDK container, which carries the dialog's ARIA — its role
 * (`alertdialog` for an alert), `aria-modal`, and its accessible name.
 *
 * The `:has(lu-dialog)` part is the one thing that is not ARIA, and it is the component's own tag:
 * `role="dialog"` alone also matches the calendars of the date inputs, legacy `lu-modal` panels and
 * the static HTML stories, which can all share the same overlay container. Dialogs are never nested
 * in one another — each is its own overlay — so the filter cannot reach the wrong one.
 */
const DIALOG_SELECTOR = '[role="dialog"]:has(lu-dialog), [role="alertdialog"]:has(lu-dialog)';

/**
 * The header's close button. Its only accessible hook is its name, which is translated (`Close`,
 * `Fermer`, `Schließen`…): the class is the documented BEM element of the Prisme dialog, the one its
 * HTML stories ship as well.
 */
const CLOSE_BUTTON_SELECTOR = '.dialog-inside-header-button';

/** The footer, which has no role nor landmark: its own tag is its most stable anchor. */
const FOOTER_SELECTOR = 'lu-dialog-footer';

/** The content, which has no role and no ARIA link to the dialog: its own tag is its only hook. */
const CONTENT_SELECTOR = 'lu-dialog-content';

/** How long `tryDismiss` waits for an asynchronous guard to answer, unless told otherwise. */
const DEFAULT_SETTLE_TIMEOUT = 1_000;

/** How often `tryDismiss` looks at the dialog while a guard is answering. */
const SETTLE_POLL_INTERVAL = 50;

/**
 * The gesture a dismissal goes through: the header's close button, or the Escape key. Both are
 * dismissals — the ones `canClose` and `canDismiss` guard — and differ only by their channel.
 */
export type LuDialogDismissVia = 'closeButton' | 'escape';

/** Options of {@link LuDialogHarness.dismiss}. */
export interface LuDialogDismissOptions {
	/** The gesture to dismiss the dialog with. Defaults to `'closeButton'`. */
	via?: LuDialogDismissVia;
}

/** Options of {@link LuDialogHarness.tryDismiss}. */
export interface LuDialogTryDismissOptions extends LuDialogDismissOptions {
	/**
	 * How long to give an asynchronous guard to answer, in milliseconds, before reporting the dialog
	 * as still open. Defaults to 1000.
	 */
	settleTimeout?: number;
}

/** Options of {@link LuDialogHarness.topmost}. */
export interface LuDialogTopmostOptions {
	/**
	 * A dialog already open: waits for another one to be stacked above it, and returns the topmost of
	 * those. Without it, any open dialog will do.
	 */
	above?: LuDialogHarness;
}

/**
 * A `lu-dialog`, opened through `LuDialogService` or the `luDialogOpen` directive, in any of its
 * modes: dialog, drawer, drawer from the bottom, sheet.
 *
 * Opening one is the product's business — a click on its own trigger — so a harness is found once
 * the dialog is there, and waits for it with {@link waitForOpen}.
 *
 * The dialog renders at the end of the document, outside of the component that opened it, and
 * hides everything else from assistive technologies while it is open: every factory therefore
 * searches the whole `Page`.
 *
 * Mind the vocabulary of `LuDialogRef`: closing a dialog hands a result back (`luDialogClose`,
 * `ref.close()`) and no guard applies to it, while dismissing it cancels (`luDialogDismiss`, the
 * header's close button, Escape) and goes through `canClose`/`canDismiss`. This harness only ever
 * dismisses on its own; closing is what a footer action does, through {@link clickFooterAction}.
 */
export class LuDialogHarness extends LuHarness {
	protected constructor(host: Locator) {
		super(host);
	}

	/**
	 * Finds an open dialog by its accessible name: the text of the `<h1>` its header holds, or the
	 * `ariaLabel` it was opened with. A string is matched on the whole name, case-sensitive, the
	 * surrounding whitespace ignored — `Edit` never reaches `Edit address` — and a `RegExp` is tested
	 * as it is.
	 *
	 * This is the way in to prefer. The harness keeps resolving the dialog with that name: it finds
	 * it as soon as it opens, and again when it is closed and opened anew. Two dialogs open under the
	 * same name at once make every call fail on the ambiguity: reach them through {@link all} or
	 * {@link topmost} instead.
	 */
	static byTitle(page: Page, title: LuHarnessText): LuDialogHarness {
		const name = exactText(title);
		return new LuDialogHarness(page.getByRole('dialog', { name }).or(page.getByRole('alertdialog', { name })).and(page.locator(DIALOG_SELECTOR)));
	}

	/**
	 * Waits for a dialog to be open, and returns the one on top of the stack: the last one opened,
	 * whatever its mode, with or without the popover top layer.
	 *
	 * Without `above`, it returns at once when any dialog is already open — the one already there,
	 * if the dialog just triggered opens a moment later, after a request for instance. To reach a
	 * dialog opened over another one, a confirmation over a drawer, pass the one below as `above`,
	 * or find the new one by its title.
	 *
	 * The harness is pinned on that dialog through the id CDK gives its container, so it stays on it
	 * when another one opens above or once it closes. A dialog opened with a fixed id
	 * (`cdkConfigOverride.id`) gets that id back when opened again: find it by its title instead.
	 */
	static async topmost(page: Page, options: LuDialogTopmostOptions = {}): Promise<LuDialogHarness> {
		const aboveId = options.above ? await options.above.#id() : null;
		const handle = await page.waitForFunction(
			({ selector, belowId }) => {
				const ids = Array.from(document.querySelectorAll(selector), (dialog) => dialog.id);
				if (belowId !== null) {
					const index = ids.indexOf(belowId);
					return index >= 0 && index < ids.length - 1 ? ids[ids.length - 1] : null;
				}
				return ids.at(-1) ?? null;
			},
			{ selector: DIALOG_SELECTOR, belowId: aboveId },
		);
		return LuDialogHarness.#pinned(page, (await handle.jsonValue()) as string);
	}

	/**
	 * Every dialog open right now, bottom to top, each pinned on its own dialog the way
	 * {@link topmost} is. Does not wait, and may be empty.
	 */
	static async all(page: Page): Promise<LuDialogHarness[]> {
		const ids = await page.locator(DIALOG_SELECTOR).evaluateAll((dialogs) => dialogs.map((dialog) => dialog.id));
		return ids.map((id) => LuDialogHarness.#pinned(page, id));
	}

	/**
	 * Wraps a dialog located by other means: the dialog itself (`page.getByRole('dialog', …)`), or
	 * anything inside it (`page.getByTestId('edit-user')`, set on the `lu-dialog` or any of its
	 * content). Build the locator from the page.
	 */
	static from(locator: Locator): LuDialogHarness {
		const dialogs = locator.page().locator(DIALOG_SELECTOR);
		return new LuDialogHarness(dialogs.and(locator).or(dialogs.filter({ has: locator })));
	}

	static #pinned(page: Page, id: string): LuDialogHarness {
		return new LuDialogHarness(page.locator(`[id=${JSON.stringify(id)}]`));
	}

	/**
	 * The dialog, to search inside it: hand it to another harness's factory, or to Playwright's
	 * `getByRole`, `getByLabel` and `getByTestId`.
	 *
	 * It covers the header, the content and the footer alike. A component of the dialog that opens an
	 * overlay of its own — a select, a date input — still finds its panel, which a harness looks for
	 * in the page.
	 */
	get scope(): LuHarnessScope {
		return this.host;
	}

	/**
	 * The dialog's accessible name, as assistive technologies announce it: the `ariaLabel` it was
	 * opened with, or the text of its header's `<h1>`. `null` when it has none, which a header
	 * holding no `<h1>` gives.
	 *
	 * The header names the dialog once it has rendered, a moment after the dialog opens: read it
	 * through `expect.poll` on a dialog that was not found by its title. Does not wait, and gives
	 * `null` as well while the dialog is closed.
	 */
	async title(): Promise<string | null> {
		const titles = await this.host.evaluateAll((dialogs) =>
			dialogs.map((dialog) => {
				const label = dialog.getAttribute('aria-label')?.trim();
				if (label) {
					return label;
				}
				const ids = (dialog.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean);
				const name = ids
					.map((id) => document.getElementById(id)?.innerText ?? '')
					.join(' ')
					.replace(/\s+/g, ' ')
					.trim();
				return name.length > 0 ? name : null;
			}),
		);
		if (titles.length > 1) {
			throw new Error(`${titles.length} dialogs match: narrow the harness down to one of them.`);
		}
		return titles[0] ?? null;
	}

	/** Whether the dialog is open. */
	async isOpen(): Promise<boolean> {
		return this.host.isVisible();
	}

	/**
	 * Whether no other dialog is stacked above this one, which is the one Escape reaches. `false` once
	 * the dialog is closed.
	 */
	async isTopmost(): Promise<boolean> {
		return (await this.#dialogsAbove()) === 0;
	}

	/**
	 * Whether the dialog was opened as an alert (`alert: true`), announced as an `alertdialog`. An
	 * alert offers no close button and ignores Escape: only its own actions close it. Does not wait,
	 * and gives `false` while the dialog is closed.
	 */
	async isAlert(): Promise<boolean> {
		const roles = await this.host.evaluateAll((dialogs) => dialogs.map((dialog) => dialog.getAttribute('role')));
		if (roles.length > 1) {
			throw new Error(`${roles.length} dialogs match: narrow the harness down to one of them.`);
		}
		return roles[0] === 'alertdialog';
	}

	/** Whether the header offers its close button, which an alert and a dialog without header lack. */
	async hasCloseButton(): Promise<boolean> {
		return this.#closeButton().isVisible();
	}

	/** Waits for the dialog to be open, once the product's own trigger has been clicked. */
	async waitForOpen(): Promise<void> {
		await this.host.waitFor({ state: 'visible' });
	}

	/** Waits for the dialog to be closed: CDK takes it out of the page as soon as it is. */
	async waitForClosed(): Promise<void> {
		await this.host.waitFor({ state: 'detached' });
	}

	/**
	 * Dismisses the dialog, as a user cancelling it does, and waits for it to be closed: through the
	 * header's close button by default, or through Escape with `{ via: 'escape' }`.
	 *
	 * Both go through `canClose`/`canDismiss`: a guard refusing it makes this time out, and
	 * {@link tryDismiss} is what tests a refusal. Escape is also ignored by an alert and by a dialog
	 * opened with `canCloseWithBackdrop: false`, whose close button still works.
	 *
	 * Waits for the dialog to be open first. Throws when the dialog has no close button, or when
	 * another dialog is stacked above it: through the close button, a modal one, whose backdrop covers
	 * it; through Escape, any one, since Escape always goes to the topmost overlay, whatever has the
	 * focus. An overlay opened
	 * from inside the dialog — a select's panel, a date input's calendar — takes the Escape as well:
	 * close it first.
	 */
	async dismiss(options: LuDialogDismissOptions = {}): Promise<void> {
		await this.#dismissGesture(options.via ?? 'closeButton');
		await this.waitForClosed();
	}

	/**
	 * Makes the same gesture as {@link dismiss}, then reports whether the dialog closed, for a test
	 * about a `canClose` or `canDismiss` guard.
	 *
	 * A guard answering synchronously has closed the dialog, or not, by the time the gesture returns.
	 * One answering asynchronously gets `settleTimeout` to do so, unless it opens a dialog above this
	 * one first — a confirmation — which is reported as `false` at once. `false` therefore means
	 * "still open after that delay, or covered by a new dialog", not a proven refusal: assert on the
	 * page for a guard slower than that. Like {@link dismiss}, it waits for the dialog to be open first,
	 * and throws on a dialog it cannot reach.
	 */
	async tryDismiss(options: LuDialogTryDismissOptions = {}): Promise<boolean> {
		await this.waitForOpen();
		const dialogsAbove = await this.#dialogsAbove();
		await this.#dismissGesture(options.via ?? 'closeButton');

		const deadline = Date.now() + (options.settleTimeout ?? DEFAULT_SETTLE_TIMEOUT);
		for (;;) {
			if ((await this.host.count()) === 0) {
				return true;
			}
			if ((await this.#dialogsAbove()) > dialogsAbove || Date.now() >= deadline) {
				return false;
			}
			await this.page.waitForTimeout(SETTLE_POLL_INTERVAL);
		}
	}

	/** The accessible name of every button and link of the footer, in display order. */
	async footerActionLabels(): Promise<string[]> {
		return this.#footerActions().evaluateAll((actions) => actions.map((action) => (action.getAttribute('aria-label') ?? (action as HTMLElement).innerText).replace(/\s+/g, ' ').trim()));
	}

	/**
	 * Clicks a button or link of the footer, by its whole label.
	 *
	 * Does not wait for anything: whether the action closes the dialog, opens a confirmation above it
	 * or submits a form is the product's business. Follow it with {@link waitForClosed}, or with the
	 * harness of whatever it opens.
	 */
	async clickFooterAction(label: LuHarnessText): Promise<void> {
		await this.#footerActions(label).click();
	}

	/**
	 * The text of the dialog's content, its whitespace collapsed the way Playwright reads text: line
	 * breaks and non-breaking spaces become plain spaces. With tabs, only the visible tab's content
	 * counts. An empty string when the content is empty or the dialog has none.
	 */
	async contentText(): Promise<string> {
		// Visibility is read in the page, the way Playwright defines it — a box, and not
		// `visibility: hidden` — rather than through `locator.filter({ visible })`, which the oldest
		// Playwright versions this package supports ignore silently.
		const texts = await this.host
			.locator(CONTENT_SELECTOR)
			.evaluateAll((contents) =>
				contents.filter((content) => content.getClientRects().length > 0 && getComputedStyle(content).visibility !== 'hidden').map((content) => (content as HTMLElement).innerText),
			);
		return texts.join(' ').replace(/\s+/g, ' ').trim();
	}

	#closeButton(): Locator {
		return this.host.locator(CLOSE_BUTTON_SELECTOR);
	}

	#footerActions(label?: LuHarnessText): Locator {
		const footer = this.host.locator(FOOTER_SELECTOR);
		const name = label === undefined ? undefined : exactText(label);
		return footer.getByRole('button', { name }).or(footer.getByRole('link', { name }));
	}

	/** The id CDK gives the dialog's container, `cdk-dialog-N` unless the product set one. */
	async #id(): Promise<string> {
		const id = await this.host.getAttribute('id');
		if (!id) {
			throw new Error('The dialog has no id to tell it from the others.');
		}
		return id;
	}

	/**
	 * How many dialogs are stacked above this one, read in document order: CDK appends each dialog to
	 * the overlay container as it opens. `-1` once the dialog is closed.
	 *
	 * With `modalOnly`, counts only the modal ones (`aria-modal="true"`): those lay a backdrop over the
	 * page, this dialog included, while a non-modal dialog leaves it clickable.
	 */
	async #dialogsAbove(modalOnly = false): Promise<number> {
		return this.host.evaluateAll(
			(matches, { selector, modalOnly }) => {
				if (matches.length > 1) {
					throw new Error(`${matches.length} dialogs match: narrow the harness down to one of them.`);
				}
				const dialog = matches[0];
				if (!dialog) {
					return -1;
				}
				const dialogs = Array.from(document.querySelectorAll(selector));
				const above = dialogs.slice(dialogs.indexOf(dialog) + 1);
				return modalOnly ? above.filter((other) => other.getAttribute('aria-modal') === 'true').length : above.length;
			},
			{ selector: DIALOG_SELECTOR, modalOnly },
		);
	}

	async #dismissGesture(via: LuDialogDismissVia): Promise<void> {
		await this.waitForOpen();
		if (via === 'closeButton') {
			if (!(await this.hasCloseButton())) {
				throw new Error('This dialog offers no close button: an alert, or a dialog without lu-dialog-header.');
			}
			// A modal dialog above lays its backdrop over this one: the click could never land, and a user
			// could not reach the button either.
			const modalsAbove = await this.#dialogsAbove(true);
			if (modalsAbove > 0) {
				throw new Error(`${modalsAbove} modal dialog(s) are open above this one, and cover its close button: dismiss those first.`);
			}
			await this.#closeButton().click();
			return;
		}
		const dialogsAbove = await this.#dialogsAbove();
		if (dialogsAbove > 0) {
			throw new Error(`${dialogsAbove} other dialog(s) are open above this one, and Escape would reach the topmost: dismiss those first.`);
		}
		// Pressed on the dialog itself, which CDK makes focusable, so that no control inside it that
		// handles Escape on its own (and prevents its default) swallows the key.
		await this.host.press('Escape');
	}
}
