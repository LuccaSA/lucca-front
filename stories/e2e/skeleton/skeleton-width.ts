// Shared by the skeleton e2e tests. Not a `.stories` file: every named export of a CSF file becomes a story.

/// <reference types="vite/client" />
// vite/client declares the `?inline` style imports.
import { StoryContext } from '@storybook/angular-vite';
import skeletonStyles from './skeleton.scss?inline';

/**
 * Runs a test with the tokens and the skeleton CSS, which the test runner does not load.
 * The style sheet is removed afterwards: story files share one browser page.
 */
export function withSkeletonStyles(play: (context: StoryContext) => Promise<void>) {
	return async (context: StoryContext) => {
		const style = document.createElement('style');
		style.textContent = skeletonStyles;
		document.head.append(style);
		try {
			await play(context);
		} finally {
			style.remove();
		}
	};
}

/** Whether the browser draws widths with CSS `random()`; otherwise lines show the middle of their range. */
export const supportsCssRandom = CSS.supports('inline-size', 'random(1%, 2%)');

export interface SkeletonLineClip {
	/** Visible width of the line, in % of its box. */
	visible: number;
	/** Clipped space before the line, in % of its box. */
	start: number;
	/** Clipped space after the line, in % of its box. */
	end: number;
}

// Splits the arguments of `inset()` on top-level spaces, keeping `calc(…)` groups whole.
function splitInset(value: string): string[] {
	const parts: string[] = [];
	let depth = 0;
	let current = '';
	for (const char of value.trim()) {
		if (char === '(') depth++;
		if (char === ')') depth--;
		if (char === ' ' && depth === 0) {
			if (current) parts.push(current);
			current = '';
		} else {
			current += char;
		}
	}
	if (current) parts.push(current);
	return parts;
}

/**
 * Reads the visible part of a skeleton text line from its computed `clip-path`.
 * The computed value keeps the draw as `random(fixed <n>, <min>, <max>)`: it is replaced by the value drawn,
 * then a probe as wide as the line resolves the `calc()`. Resolving it on the probe would draw again.
 */
export function measureLine(item: HTMLElement): SkeletonLineClip {
	const width = item.getBoundingClientRect().width;
	const clipPath = getComputedStyle(item).clipPath;
	const inset = clipPath.slice(clipPath.indexOf('(') + 1, clipPath.lastIndexOf(')')).split(' round ')[0];
	const drawn = inset.replace(/random\(fixed ([\d.e-]+), ([\d.]+)%, ([\d.]+)%\)/g, (_, key, min, max) => `${+min + +key * (+max - +min)}%`);
	const [top, right = top, , left = right] = splitInset(drawn);

	const probe = document.createElement('div');
	probe.style.cssText = `position: absolute; inline-size: ${width}px`;
	const inner = document.createElement('div');
	probe.append(inner);
	document.body.append(probe);
	const toPercent = (length: string) => {
		inner.style.marginInlineStart = length;
		return (parseFloat(getComputedStyle(inner).marginInlineStart) / width) * 100;
	};
	const end = toPercent(right);
	const start = toPercent(left);
	probe.remove();

	return { visible: 100 - start - end, start, end };
}

/** Text lines of the story, without shapes. */
export function getLines(canvasElement: HTMLElement): HTMLElement[] {
	return Array.from(canvasElement.querySelectorAll<HTMLElement>('.skeleton-item:not(.mod-square, .mod-circle)'));
}
