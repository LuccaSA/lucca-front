import { createTestStory } from '@/helpers/stories';
import { sleep, waitForAngular } from '@/helpers/test';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import meta, { Basic } from '@/stories/overlays/tooltip/tooltip.stories';

export default {
	...meta,
	title: 'E2E/Tooltip/Ellipsis',
	tags: ['!autodocs'],
};

// The truncation is measured on the real layout: these cases only run in a browser.
// Delays of 1 ms, as 0 falls back on the default delays.
const Ellipsis = {
	...Basic,
	render: () => ({
		props: { harvest: 'Leeks', narrow: false },
		// the ellipsis utility classes are not loaded by the test runner
		styles: ['.ellipsis { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }'],
		template: `
			<div data-testid="truncated" class="ellipsis" style="inline-size: 10rem" luTooltip luTooltipWhenEllipsis luTooltipEnterDelay="1" luTooltipLeaveDelay="1">Water the leeks, then the carrots, then the beans before the evening</div>
			<div data-testid="fitting" class="ellipsis" style="inline-size: 30rem" luTooltip luTooltipWhenEllipsis luTooltipEnterDelay="1" luTooltipLeaveDelay="1">Water the leeks</div>

			<div data-testid="growing" class="ellipsis" style="inline-size: 10rem" luTooltip luTooltipWhenEllipsis luTooltipEnterDelay="1" luTooltipLeaveDelay="1">{{ harvest }}</div>
			<button type="button" (click)="harvest = 'Leeks, carrots, beans, peas, onions and pumpkins'">Grow the harvest</button>

			<div data-testid="resized" class="ellipsis" [style.inline-size.rem]="narrow ? 5 : 30" luTooltip luTooltipWhenEllipsis luTooltipEnterDelay="1" luTooltipLeaveDelay="1">Water the leeks and the carrots</div>
			<button type="button" (click)="narrow = true">Narrow the bed</button>

			<!-- Halved by a transform, as in the middle of a scale-in animation: the text fits the trigger, not its halved box -->
			<div style="transform: scale(0.5); transform-origin: 0 0">
				<div data-testid="scaled" class="ellipsis" style="inline-size: 20rem" luTooltip luTooltipWhenEllipsis luTooltipEnterDelay="1" luTooltipLeaveDelay="1">Water the leeks and the carrots</div>
			</div>
		`,
	}),
};

const tooltip = (text: string) => screen.queryByText(text, { selector: '.tooltip' });

// The trigger becomes focusable once measured as truncated
const expectTruncated = (trigger: HTMLElement) => waitFor(() => expect(trigger).toHaveAttribute('tabindex', '0'));

/** No tooltip shows up, leaving it the time to fail to appear */
async function expectNoTooltipOnHover(trigger: HTMLElement): Promise<void> {
	await userEvent.hover(trigger);
	await sleep(300);
	await expect(screen.queryByRole('tooltip')).toBeNull();
	await userEvent.unhover(trigger);
}

export const EllipsisTEST = createTestStory(Ellipsis, async ({ canvasElement, step }) => {
	await waitForAngular();
	const canvas = within(canvasElement);
	const truncated = canvas.getByTestId('truncated');
	const text = 'Water the leeks, then the carrots, then the beans before the evening';

	await step('Shows the text of a truncated trigger on hover and on focus, without describing it twice', async () => {
		await expectTruncated(truncated);
		await expect(truncated).not.toHaveAttribute('role');
		await expect(truncated).not.toHaveAttribute('aria-describedby');

		await userEvent.hover(truncated);
		await waitFor(() => expect(tooltip(text)).toBeVisible());
		await userEvent.unhover(truncated);
		await waitFor(() => expect(tooltip(text)).toBeNull());

		truncated.focus();
		await waitFor(() => expect(tooltip(text)).toBeVisible());
		truncated.blur();
		await waitFor(() => expect(tooltip(text)).toBeNull());
	});

	await step('Leaves a trigger whose text fits out of the tab order and closed', async () => {
		const fitting = canvas.getByTestId('fitting');

		await expect(fitting).not.toHaveAttribute('tabindex');
		await expectNoTooltipOnHover(fitting);
	});

	await step('Measures again when the text of the trigger changes', async () => {
		const growing = canvas.getByTestId('growing');
		await expect(growing).not.toHaveAttribute('tabindex');

		await userEvent.click(canvas.getByRole('button', { name: 'Grow the harvest' }));

		await expectTruncated(growing);
		await userEvent.hover(growing);
		await waitFor(() => expect(tooltip('Leeks, carrots, beans, peas, onions and pumpkins')).toBeVisible());
		await userEvent.unhover(growing);
	});

	await step('Measures again when the trigger is resized', async () => {
		const resized = canvas.getByTestId('resized');
		await expect(resized).not.toHaveAttribute('tabindex');

		await userEvent.click(canvas.getByRole('button', { name: 'Narrow the bed' }));

		await expectTruncated(resized);
	});

	await step('Measures the trigger without its transforms', async () => {
		const scaled = canvas.getByTestId('scaled');
		// the transform halves the box the trigger takes on screen
		await expect(scaled.getBoundingClientRect().width).toBeCloseTo(parseFloat(getComputedStyle(scaled).width) / 2);

		await expect(scaled).not.toHaveAttribute('tabindex');
		await expectNoTooltipOnHover(scaled);
	});
});
