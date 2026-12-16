import type { ElementHandle, Locator } from '@playwright/test';
import type { LuHarnessText } from '../core/scope.ts';

/** The type of a toast: the value a product gives `LuToastsService.addToast`. */
export type LuToastType = 'Info' | 'Success' | 'Warning' | 'Error';

/**
 * What a toast is looked for by. Every given field must match, the others are ignored.
 *
 * The message and the title are matched on their whole text, case-sensitive, surrounding
 * whitespace ignored, as options are; a `RegExp` is tested as it is.
 */
export interface LuToastFilter {
	/** The message, title excluded, an HTML message read as its text. */
	message?: LuHarnessText;
	/** The bold title shown above the message. */
	title?: LuHarnessText;
	/** The type, which a toast without one never matches. */
	type?: LuToastType;
}

/**
 * The attribute a harness stamps on a toast it has met, to keep reaching that very toast.
 *
 * Toasts come and go, shift up the stack and often repeat their message: a locator built on a
 * position or a text would slide onto another toast as soon as an earlier one leaves. The
 * component renders no id of its own, so the harness gives the element one. Angular tracks each
 * toast by its id, so the element — and the stamp — lives exactly as long as that toast. It is an
 * identity marker only, which the component never reads.
 */
export const TOAST_STAMP_ATTRIBUTE = 'data-lu-harness-toast';

/**
 * One toast. Its class is the only hook: a toast has no role, no accessible name and no rendered
 * id.
 */
export const TOAST_SELECTOR = '.toasts-item';

/**
 * The close button of a toast. Its accessible name is translated (`Fermer`, `Close`…), and a
 * template message can hold buttons of its own, so a role inside the toast would be ambiguous.
 */
export const TOAST_CLOSE_SELECTOR = ':scope > .toasts-item-kill';

/**
 * The content of a toast, which holds its title and its message. A class only: it has no role and
 * no accessible name, and nothing else tells it from the icon and the close button around it.
 */
export const TOAST_CONTENT_SELECTOR = ':scope > .toast-item-content';

/**
 * The paragraph a string message is rendered in. A class only: a plain `<p>` with no role and no
 * accessible name, which a template message has no equivalent of.
 */
export const TOAST_DESCRIPTION_SELECTOR = ':scope > .toast-item-content-description';

/**
 * The icon of a typed toast, whose `icon-sign<Type>` class names the type. The type is exposed to
 * no assistive technology: the icon is `aria-hidden`, and the palette class of the toast cannot
 * tell an Info toast, which has none, from an untyped one.
 */
export const TOAST_ICON_SELECTOR = ':scope > .toast-item-icon';

/**
 * Every in-page anchor, handed to {@link queryToasts} through its argument: the function runs in
 * the browser and cannot reach these constants, so each anchor keeps a single definition.
 */
export const TOAST_ANCHORS = {
	stamp: TOAST_STAMP_ATTRIBUTE,
	toast: TOAST_SELECTOR,
	close: TOAST_CLOSE_SELECTOR,
	content: TOAST_CONTENT_SELECTOR,
	description: TOAST_DESCRIPTION_SELECTOR,
	icon: TOAST_ICON_SELECTOR,
} as const;

/** The anchors {@link queryToasts} reads the page by. */
export type ToastAnchors = { readonly [key in keyof typeof TOAST_ANCHORS]: string };

/** A text matcher in a form that crosses into the page, which a `RegExp` does not. */
export type ToastTextQuery = { exact: string } | { source: string; flags: string };

/** What {@link queryToasts} looks for, and what it does to what it finds. */
export interface ToastQuery {
	message?: ToastTextQuery;
	title?: ToastTextQuery;
	type?: LuToastType;
	/** Only the toast stamped with this identity. */
	uid?: string;
	/** Leaves out the toasts stamped with one of these identities. */
	exclude?: string[];
	/** Which of the matching toasts to stamp: all of them, the newest, or the only one if alone. */
	stamp: 'none' | 'all' | 'last' | 'single';
	/** Answers `null` rather than an empty list, so that `waitForFunction` keeps waiting. */
	nullWhenNone?: boolean;
	/**
	 * Scrolls the close button of each matching toast into view before measuring it, as a click
	 * would, so that `closeInViewport` tells whether a click can reach it at all.
	 */
	reveal?: boolean;
	/**
	 * What to do with the auto-dismiss delay of the toasts this query stamps, or of the one it is
	 * pinned to by `uid`: done in the same evaluation that finds them, so that none can expire in
	 * between.
	 */
	timer?: ToastTimerAction;
}

/**
 * Pauses, resumes or runs out the auto-dismiss delay of a toast: the CSS animation of its close
 * button, whose end the component takes as the toast expiring.
 */
export type ToastTimerAction = 'pause' | 'resume' | 'finish';

/** A toast as read in one go off the page. */
export interface ToastSnapshot {
	/** Its stamp, `null` when no harness has met it yet. */
	uid: string | null;
	message: string;
	title: string | null;
	type: LuToastType | null;
	/** The inline `animation-duration` of its close button, empty without one. */
	animationDuration: string;
	/**
	 * Whether the center of its close button lies within the viewport, which a click needs: Playwright cannot
	 * scroll a `position: fixed` stack, so a button pushed off screen there is out of reach.
	 */
	closeInViewport: boolean;
}

/** A harness text in the form {@link queryToasts} takes. */
export function toTextQuery(text: LuHarnessText): ToastTextQuery {
	return text instanceof RegExp ? { source: text.source, flags: text.flags } : { exact: text };
}

/** A filter in the form {@link queryToasts} takes. */
export function toToastQuery(filter: LuToastFilter): Omit<ToastQuery, 'stamp'> {
	return {
		...(filter.message === undefined ? {} : { message: toTextQuery(filter.message) }),
		...(filter.title === undefined ? {} : { title: toTextQuery(filter.title) }),
		...(filter.type === undefined ? {} : { type: filter.type }),
	};
}

/** A filter as written in an error message. */
export function describeToastFilter(filter: LuToastFilter): string {
	const parts = [
		filter.message === undefined ? null : `message ${String(filter.message instanceof RegExp ? filter.message : JSON.stringify(filter.message))}`,
		filter.title === undefined ? null : `title ${String(filter.title instanceof RegExp ? filter.title : JSON.stringify(filter.title))}`,
		filter.type === undefined ? null : `type ${filter.type}`,
	].filter((part) => part !== null);
	return parts.length > 0 ? parts.join(', ') : 'any toast';
}

/**
 * The delay an inline `animation-duration` stands for, in milliseconds, `null` without one.
 *
 * The browser may give the value back in `ms` or in `s`, whichever unit it was set in. Only the
 * first value of a list is read: the close button carries a single animation.
 */
export function parseAnimationDuration(duration: string): number | null {
	const first = duration.split(',')[0]?.trim() ?? '';
	const match = /^(\d+(?:\.\d+)?|\.\d+)(ms|s)$/.exec(first);
	if (!match) {
		return null;
	}
	const value = Number(match[1]) * (match[2] === 's' ? 1_000 : 1);
	return value > 0 ? Math.round(value) : null;
}

/**
 * Reads, filters and stamps the toasts of one outlet, all at once in the page, so that the stack
 * cannot shift between finding a toast and stamping it.
 *
 * Runs in the browser: it must not reference anything outside its own body, so every anchor comes
 * in `anchors` — {@link TOAST_ANCHORS}, where each one is justified.
 */
export function queryToasts({ root, query, anchors }: { root: Element; query: ToastQuery; anchors: ToastAnchors }): ToastSnapshot[] | null {
	const types = ['Info', 'Success', 'Warning', 'Error'] as const;
	const normalize = (text: string): string => text.replace(/\s+/g, ' ').trim();
	// `innerText` is what the user reads: a `<br>` breaks a line, where `textContent` glues both sides.
	const textOf = (node: Node): string => (node instanceof HTMLElement ? node.innerText : (node.textContent ?? ''));
	const matches = (text: string | null, matcher: ToastTextQuery | undefined): boolean => {
		if (matcher === undefined) {
			return true;
		}
		if (text === null) {
			return false;
		}
		return 'exact' in matcher ? text === normalize(matcher.exact) : new RegExp(matcher.source, matcher.flags).test(text);
	};
	const isInViewport = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < window.innerWidth && y < window.innerHeight;
	const read = (item: Element, reveal: boolean): ToastSnapshot => {
		const content = item.querySelector(anchors.content);
		// The title wrapper has neither a class nor a role: it is the leading <div> holding nothing
		// but a <strong>. Only a direct child counts, so a <strong> inside an HTML message is not it.
		const first = content?.firstElementChild ?? null;
		const titleElement = first?.tagName === 'DIV' && first.children.length === 1 && first.firstElementChild?.tagName === 'STRONG' ? first : null;
		// A string message is rendered in this paragraph; a template one is projected with no
		// wrapper of its own, so it is whatever the content holds besides the title.
		const description = content?.querySelector(anchors.description) ?? null;
		const message = description
			? textOf(description)
			: Array.from(content?.childNodes ?? [])
					.filter((node) => node !== titleElement && (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.TEXT_NODE))
					.map(textOf)
					.join(' ');
		const icon = item.querySelector(anchors.icon);
		const type = types.find((candidate) => icon?.classList.contains(`icon-sign${candidate}`)) ?? null;
		const close = item.querySelector<HTMLElement>(anchors.close);
		if (reveal) {
			close?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
		}
		const rect = close?.getBoundingClientRect();
		return {
			uid: item.getAttribute(anchors.stamp),
			message: normalize(message),
			title: titleElement ? normalize(textOf(titleElement)) : null,
			type,
			// Inline only: the computed value is never empty, every close button running the animation.
			animationDuration: close?.style.animationDuration ?? '',
			// Its center, which is where Playwright clicks.
			closeInViewport: !!rect && rect.width > 0 && isInViewport(rect.left + rect.width / 2, rect.top + rect.height / 2),
		};
	};

	const found = Array.from(root.querySelectorAll(anchors.toast))
		.map((item) => ({ item, snapshot: read(item, false) }))
		.filter(
			({ snapshot }) =>
				(query.uid === undefined || snapshot.uid === query.uid) &&
				!(snapshot.uid !== null && query.exclude?.includes(snapshot.uid)) &&
				matches(snapshot.message, query.message) &&
				matches(snapshot.title, query.title) &&
				(query.type === undefined || snapshot.type === query.type),
		);

	const toStamp = query.stamp === 'all' ? found : query.stamp === 'last' || (query.stamp === 'single' && found.length === 1) ? found.slice(-1) : [];
	for (const entry of toStamp) {
		if (entry.snapshot.uid === null) {
			entry.snapshot.uid = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
			entry.item.setAttribute(anchors.stamp, entry.snapshot.uid);
		}
	}

	if (query.timer) {
		const targets = query.uid === undefined ? toStamp : found;
		for (const { item } of targets) {
			// The close button's own animations, transitions left out: the delay is the only CSS
			// animation it runs. Once driven from a script, an animation no longer follows
			// `animation-play-state`, so hovering the toast stops pausing it.
			const animations = item.querySelector(anchors.close)?.getAnimations() ?? [];
			for (const animation of animations.filter((candidate) => 'animationName' in candidate)) {
				if (query.timer === 'pause') {
					animation.pause();
				} else if (query.timer === 'resume') {
					animation.play();
				} else {
					animation.finish();
				}
			}
		}
	}

	if (query.reveal) {
		for (const entry of found) {
			entry.snapshot.closeInViewport = read(entry.item, true).closeInViewport;
		}
	}

	if (query.nullWhenNone && found.length === 0) {
		return null;
	}
	return found.map(({ snapshot }) => snapshot);
}

/**
 * Runs {@link queryToasts} against an outlet: once, or until something matches when given a wait.
 *
 * Goes through the outlet's own frame, which a `Locator` alone cannot evaluate a function with a
 * second argument in.
 */
export async function runToastQuery(outlet: Locator, query: ToastQuery, wait?: { timeout?: number }): Promise<ToastSnapshot[]> {
	const root = (await outlet.elementHandle()) as ElementHandle<Element>;
	try {
		const frame = (await root.ownerFrame()) ?? outlet.page().mainFrame();
		if (!wait) {
			return (await frame.evaluate(queryToasts, { root, query, anchors: TOAST_ANCHORS })) ?? [];
		}
		const result = await frame.waitForFunction(queryToasts, { root, query: { ...query, nullWhenNone: true }, anchors: TOAST_ANCHORS }, { timeout: wait.timeout });
		try {
			return (await result.jsonValue()) ?? [];
		} finally {
			await result.dispose();
		}
	} finally {
		await root.dispose();
	}
}
