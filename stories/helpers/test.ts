import { UPDATE_STORY_ARGS } from 'storybook/internal/core-events';
import { addons } from 'storybook/preview-api';
import { expect, fireEvent, screen, userEvent, waitFor, within } from 'storybook/test';

export async function sleep(ms: number) {
	await new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Changes a story arg from a play function, the same way the Controls panel does, and waits for the rerender.
 * Use it to assert on what a configuration change does to an already interacted-with story.
 */
export async function updateStoryArgs(storyId: string, updatedArgs: Record<string, unknown>) {
	addons.getChannel().emit(UPDATE_STORY_ARGS, { storyId, updatedArgs });
	await waitForAngular();
}

/**
 * You might be wondering what the hell this is.
 * This is due to Storybook's play function not waiting for zone to be stable, effectively
 * running it before the component is fully initialized (ngOnInit and a couple of change detection cycles done).
 *
 * Eventually, we'll find a better global version for this to make sure zone is stable etc, but as it's a standalone function,
 * implementing it here will eb easy once we know how to do it and it'll be propagated to all stories using this function.
 */
export async function waitForAngular() {
	await sleep(10);
}

/**
 * Resizes the story frame below the XS breakpoint, where a select opens as a sheet, through Vitest's browser mode.
 * Returns `null` anywhere else (the Storybook UI, most notably), where the frame cannot be resized.
 */
export async function resizeBelowExtraSmallBreakpoint(): Promise<(() => Promise<void>) | null> {
	let page: typeof import('vitest/browser').page;
	try {
		({ page } = await import('vitest/browser'));
	} catch {
		return null;
	}
	const { innerWidth, innerHeight } = window;
	await page.viewport(390, 844);
	return () => page.viewport(innerWidth, innerHeight);
}

// Vitest does not load the global styles that turn these classes into levels: only the classes are checked.
export function isStacked(dialog: HTMLElement): boolean {
	return dialog.closest('.cdk-global-overlay-wrapper')?.classList.contains('mod-stacked') ?? false;
}

export async function expectNgModelDisplay(canvas: HTMLElement, expectedValue: string) {
	const canvasElement = within(canvas);
	const modelDisplay = canvasElement.getByTestId('pr-ng-model');
	await expect(modelDisplay).toHaveTextContent(expectedValue);
}

/**
 * The vitest browser environment doesn't load the global component styles (packages/ng/styles),
 * so options have no row height there, and the panel's opening animation (from
 * packages/ng/core-select/panel/panel-layout/panel-layout.component.scss) is too short to be relied on.
 * This stretches the animation and restores a realistic option height so scroll-related assertions
 * are meaningful.
 */
export function ensurePickerPanelStyles(): void {
	if (document.getElementById('test-picker-panel-styles')) {
		return;
	}
	const style = document.createElement('style');
	style.id = 'test-picker-panel-styles';
	style.textContent = `
		/* Hold at scale(0) for the first half: production's scaleIn starts at scale(0) for a frame,
		   widening that window makes the "scroll during opening animation" regression deterministic */
		@keyframes testScaleIn { 0% { transform: scale(0); } 50% { transform: scale(0); } 100% { transform: scale(1); } }
		.lu-select-panel-layout-content {
			animation: testScaleIn 300ms cubic-bezier(0.25, 0.8, 0.25, 1);
		}
		/* Realistic option row height (production ~2.75rem), so long lists actually overflow */
		.lu-select-panel-layout-content [role='option'] {
			display: block;
			min-block-size: 2.75rem;
		}
	`;
	document.head.appendChild(style);
}

/**
 * Returns the scrollable container of the currently open select panel
 * (walks up from the listbox element to the first scrollable ancestor).
 */
export function getPanelScrollContainer(): HTMLElement {
	let element: HTMLElement | null = screen.getByRole('listbox');
	while (element && element.scrollHeight <= element.clientHeight + 1) {
		element = element.parentElement;
	}
	return element ?? screen.getByRole('listbox');
}

/**
 * Whether the given option is fully visible inside the open select panel's scroll container.
 */
export function isFullyVisibleInPanel(option: HTMLElement): boolean {
	const containerRect = getPanelScrollContainer().getBoundingClientRect();
	const rect = option.getBoundingClientRect();
	// While the opening animation runs (scale(0)), rects are degenerate: not visible yet
	return rect.height > 0 && rect.top >= containerRect.top - 2 && rect.bottom <= containerRect.bottom + 2;
}

/**
 * Options of the currently open select panel, once its content has settled.
 *
 * `role="option"` alone is not enough: while the panel loads, the listbox renders an `inert`
 * skeleton row that keeps the option role, and `inert` is ignored by testing-library's
 * accessibility filter (it only knows `display: none`, `visibility: hidden`, `hidden` and
 * `aria-hidden`). A plain `findAllByRole('option')` would therefore resolve on that placeholder
 * before the real options arrive. Waiting for the listbox to drop `aria-busy` and skipping the
 * inert rows keeps the queries on actual options.
 */
export async function findPanelOptions(): Promise<HTMLElement[]> {
	return waitFor(() => {
		const listbox = screen.getByRole('listbox');
		expect(listbox).toHaveAttribute('aria-busy', 'false');
		const options = within(listbox)
			.getAllByRole('option')
			.filter((option) => !option.closest('[inert]'));
		expect(options.length).toBeGreaterThan(0);
		return options;
	});
}

/**
 * Whether the given panel option is the multi-select "select all" row. It is rendered as a
 * checkbox row in the listbox header instead of a regular option, so it carries neither the
 * option id of the panel element nor a selected state.
 */
export function isSelectAllOption(option: HTMLElement): boolean {
	return option.id.includes('select-all') || option.classList.contains('multiSelectAllDisplayer');
}

const arrowKeyCodes = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 } as const;

/**
 * Presses an arrow key on the focused element with the `keyCode` a browser sends. user-event leaves
 * it to 0, and the CDK key managers that move the highlight in select panels or menus only read `keyCode`.
 */
export async function pressArrowKey(key: keyof typeof arrowKeyCodes): Promise<void> {
	const target = document.activeElement ?? document.body;
	const init = { key, code: key, keyCode: arrowKeyCodes[key], bubbles: true, cancelable: true };
	await fireEvent.keyDown(target, init);
	await fireEvent.keyUp(target, init);
	await waitForAngular();
}

export async function clearInputs(inputs: HTMLElement[]) {
	for (const input of inputs) {
		await userEvent.clear(input);
	}
}

export async function repeatKeyboardUserEvent(key: string, count: number) {
	for (let i = 0; i < count; i++) {
		await userEvent.keyboard(key);
	}
}

export function mapInputs<T extends Record<string, number>>(inputs: HTMLElement[], mapping: T): Record<keyof T, HTMLElement> {
	const result: Record<string, HTMLElement> = {};
	for (const [key, index] of Object.entries(mapping)) {
		result[key] = inputs[index];
	}
	return result as Record<keyof T, HTMLElement>;
}

export async function pickDay(input: HTMLElement, targetDay: number, multipleGrid = false) {
	await userEvent.click(input);
	await waitForAngular();
	const table = multipleGrid ? screen.getAllByRole('grid')[0] : screen.getByRole('grid');
	const calendarComponent = table.parentElement?.parentElement;
	const calendar = within(calendarComponent);
	await userEvent.click(calendar.getByText(targetDay.toString()));
	await waitForAngular();
}
