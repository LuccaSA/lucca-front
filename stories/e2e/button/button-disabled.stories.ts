import { createTestStory } from '@/helpers/stories';
import { waitForAngular } from '@/helpers/test';
import meta, { Basic } from '@/stories/actions/button/angular/button-basic.stories';
import { LuTooltipTriggerDirective } from '@lucca/prisme/tooltip';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';

export default {
	...meta,
	title: 'E2E/Button/Disabled',
	tags: ['!autodocs'],
	decorators: [moduleMetadata({ imports: [LuTooltipTriggerDirective] })],
};

// Delays of 1 ms, as 0 falls back on the default delays.
const DisabledWithTooltip = {
	...Basic,
	render: () => ({
		props: { submitted: 0 },
		template: `
			<form (submit)="submitted = submitted + 1; $event.preventDefault()">
				<input aria-label="Name" />
				<button luButton type="submit" disabled luTooltip="Fill in the name first" luTooltipEnterDelay="1" luTooltipLeaveDelay="1">Save</button>
			</form>
			<p data-testid="submitted">{{ submitted }}</p>
		`,
	}),
};

const Loading = {
	...Basic,
	render: () => ({
		props: { state: 'default' },
		template: `<button luButton type="button" [state]="state" (click)="state = 'loading'">Save</button>`,
	}),
};

const Success = {
	...Basic,
	render: () => ({
		props: { state: 'default', submitted: 0 },
		template: `
			<form (submit)="submitted = submitted + 1; state = 'success'; $event.preventDefault()">
				<input aria-label="Name" />
				<button luButton type="submit" [state]="state">Save</button>
			</form>
			<p data-testid="submitted">{{ submitted }}</p>
		`,
	}),
};

export const DisabledWithTooltipTEST = createTestStory(DisabledWithTooltip, async ({ canvasElement, step }) => {
	await waitForAngular();
	const canvas = within(canvasElement);
	const button = canvas.getByRole('button', { name: 'Save' });
	const submitted = canvas.getByTestId('submitted');

	await step('Is disabled with aria-disabled', async () => {
		await expect(button).toHaveAttribute('aria-disabled', 'true');
		await expect(button).not.toHaveAttribute('disabled');
	});

	await step('Shows its tooltip on hover', async () => {
		await userEvent.hover(button);
		await waitFor(() => expect(screen.getByRole('tooltip')).toHaveTextContent('Fill in the name first'));
		await userEvent.unhover(button);
		await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
	});

	await step('Takes the focus and shows its tooltip', async () => {
		await userEvent.click(canvas.getByRole('textbox'));
		await userEvent.tab();
		await expect(button).toHaveFocus();
		await waitFor(() => expect(button).toHaveAccessibleDescription('Fill in the name first'));
	});

	await step('Does not submit the form on click, Enter or Space', async () => {
		await userEvent.click(button);
		await userEvent.keyboard('{Enter}');
		await userEvent.keyboard(' ');
		await waitForAngular();
		await expect(submitted).toHaveTextContent('0');
	});

	await step('Does not submit the form with Enter in a field', async () => {
		await userEvent.click(canvas.getByRole('textbox'));
		await userEvent.keyboard('{Enter}');
		await waitForAngular();
		await expect(submitted).toHaveTextContent('0');
	});
});

export const LoadingTEST = createTestStory(Loading, async ({ canvasElement, step }) => {
	await waitForAngular();
	const button = within(canvasElement).getByRole('button', { name: 'Save' });

	await step('Keeps the focus when it starts loading', async () => {
		button.focus();
		await userEvent.keyboard('{Enter}');
		await waitFor(() => expect(button).toHaveClass('is-loading'));
		await expect(button).toHaveFocus();
		await expect(button).toHaveAttribute('aria-disabled', 'true');
		await expect(button).not.toHaveAttribute('disabled');
	});
});

export const SuccessTEST = createTestStory(Success, async ({ canvasElement, step }) => {
	await waitForAngular();
	const canvas = within(canvasElement);
	const button = canvas.getByRole('button', { name: 'Save' });
	const submitted = canvas.getByTestId('submitted');

	await step('Keeps the focus when it shows the success', async () => {
		button.focus();
		await userEvent.keyboard('{Enter}');
		await waitFor(() => expect(button).toHaveClass('is-success'));
		await expect(submitted).toHaveTextContent('1');
		await expect(button).toHaveFocus();
		await expect(button).toHaveAttribute('aria-disabled', 'true');
		await expect(button).not.toHaveAttribute('disabled');
	});

	await step('Does not submit the form again with Enter or Space', async () => {
		await userEvent.keyboard('{Enter}');
		await userEvent.keyboard(' ');
		await waitForAngular();
		await expect(submitted).toHaveTextContent('1');
	});

	await step('Does not submit the form again with Enter in a field', async () => {
		await userEvent.click(canvas.getByRole('textbox'));
		await userEvent.keyboard('{Enter}');
		await waitForAngular();
		await expect(submitted).toHaveTextContent('1');
	});
});
