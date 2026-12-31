import { StoryObj } from '@storybook/angular-vite';
import { waitForAngular } from '@/helpers/test';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { createTestStory, generateInputs } from '@/helpers/stories';
import meta, { type PopoverStoryArgs, Basic } from '@/stories/overlays/popover2/popover2.stories';

export default {
	...meta,
	title: 'E2E/Popover2',
	tags: ['!autodocs'],
};

export const BasicTEST = createTestStory(Basic, async ({ canvasElement, step }) => {
	const canvas = within(canvasElement);
	const button = await canvas.findByRole('button');

	await step('Mouse interaction', async () => {
		await userEvent.click(button);
		await waitForAngular();
		await expect(screen.getByRole('list')).toBeVisible();
		await userEvent.click(button);
		await waitForAngular();
		await expect(screen.queryByRole('list')).toBeNull();
	});

	await step('Keyboard interactions', async () => {
		button.focus();
		await expect(button).toHaveFocus();
		await userEvent.keyboard('{Enter}');
		await waitForAngular();
		await expect(screen.getByRole('list')).toBeVisible();
		await userEvent.keyboard('{Escape}');
		await waitForAngular();
		await expect(screen.queryByRole('list')).toBeNull();
	});
});

// Regression guard for #5396: since Angular 22.1.4, a dynamically created host inherits the namespace of its view container,
// so a popover opened from an SVG trigger was created as an invisible SVG element.
const SvgTrigger: StoryObj<PopoverStoryArgs> = {
	name: 'SVG trigger',
	render: (args) => ({
		template: `<div class="demo">
	<svg class="gauge" width="80" height="80" viewBox="0 0 80 80" style="--components-gauge-value: 33; --components-gauge-circleR: 36px">
		<circle class="gauge-circleBackground" cx="40" cy="40" r="36" />
		<circle class="gauge-circleBar" cx="40" cy="40" r="36" tabindex="0" role="button" aria-label="SVG trigger" [luPopover2]="contentRef" ${generateInputs(args, meta.argTypes)} />
	</svg>
	<ng-template #contentRef>
		<div class="popover-contentOptional">Opened from an SVG element</div>
	</ng-template>
</div>
`,
		styles: [
			`
	.demo {
		display: flex;
		min-block-size: 20rem;
		align-items: center;
		justify-content: center;
	}`,
		],
	}),
	args: {
		luPopoverTrigger: 'click',
		luPopoverDisabled: false,
		luPopoverPosition: 'above',
	},
};

export const SvgTriggerTEST = createTestStory(SvgTrigger, async ({ canvasElement, step }) => {
	await waitForAngular();

	const canvas = within(canvasElement);
	const trigger = await canvas.findByRole('button', { name: 'SVG trigger' });

	await step('Mouse interaction opens a visible popover', async () => {
		await userEvent.click(trigger);
		await waitForAngular();

		const content = screen.getByText('Opened from an SVG element');
		await expect(content).toBeVisible();
		// toBeVisible() doesn't catch an element without layout: the regression rendered the popover as a 0×0 box
		const { width, height } = content.getBoundingClientRect();
		await expect(width).toBeGreaterThan(0);
		await expect(height).toBeGreaterThan(0);

		const popoverContent = content.closest('lu-popover-content');
		await expect(popoverContent?.namespaceURI).toBe('http://www.w3.org/1999/xhtml');
		await expect(trigger).toHaveAttribute('aria-expanded', 'true');
	});

	await step('Keyboard interaction closes the popover', async () => {
		await userEvent.keyboard('{Escape}');
		await waitForAngular();
		await expect(screen.queryByText('Opened from an SVG element')).toBeNull();
		await expect(trigger).toHaveAttribute('aria-expanded', 'false');
		await expect(trigger).toHaveFocus();
	});
});

// Regression guard for #5998: with nothing focusable in the panel, Tab was caught and the focus stayed on the trigger.
const TextOnly: StoryObj<PopoverStoryArgs> = {
	name: 'Text only',
	render: () => ({
		template: `<button type="button" [luPopover2]="contentRef" luPopoverTrigger="hover+focus" luPopoverNoCloseButton>Trigger</button>
<button type="button">Next</button>
<ng-template #contentRef>
	<div class="popover-contentOptional">Text only content</div>
</ng-template>
`,
	}),
};

export const TextOnlyTEST = createTestStory(TextOnly, async ({ canvasElement, step }) => {
	await waitForAngular();

	const canvas = within(canvasElement);
	const trigger = await canvas.findByRole('button', { name: 'Trigger' });

	await step('The panel opened on focus describes its trigger', async () => {
		trigger.focus();
		await expect(await screen.findByText('Text only content')).toBeVisible();
		await waitFor(() => expect(trigger).toHaveAccessibleDescription('Text only content'));
		await expect(trigger).toHaveAccessibleName('Trigger');
	});

	await step('Tab moves on to the next element and closes the panel', async () => {
		await userEvent.tab();
		await expect(canvas.getByRole('button', { name: 'Next' })).toHaveFocus();
		await waitFor(() => expect(screen.queryByText('Text only content')).toBeNull());
	});
});

const SingleAction: StoryObj<PopoverStoryArgs> = {
	name: 'Single action',
	render: () => ({
		template: `<button type="button" [luPopover2]="contentRef" luPopoverTrigger="hover+focus" luPopoverNoCloseButton>Trigger</button>
<ng-template #contentRef>
	<div class="popover-contentOptional">Panel content <button type="button">Action</button></div>
</ng-template>
`,
	}),
};

export const SingleActionTEST = createTestStory(SingleAction, async ({ canvasElement, step }) => {
	await waitForAngular();

	const trigger = await within(canvasElement).findByRole('button', { name: 'Trigger' });

	trigger.focus();
	const action = await screen.findByRole('button', { name: 'Action' });

	await step('The trigger tells how to enter the panel', async () => {
		await waitFor(() => expect(trigger).toHaveTextContent('Touche de tabulation pour entrer dans le panneau'));
		await expect(trigger).not.toHaveAttribute('aria-describedby');
	});

	await step('Once its only action is disabled, the panel describes the trigger', async () => {
		action.setAttribute('disabled', '');
		await waitFor(() => expect(trigger).toHaveAccessibleDescription(/Panel content/));
		await expect(trigger).not.toHaveTextContent('Touche de tabulation pour entrer dans le panneau');
	});

	await step('Once enabled again, the panel can be entered', async () => {
		action.removeAttribute('disabled');
		await waitFor(() => expect(trigger).toHaveTextContent('Touche de tabulation pour entrer dans le panneau'));
		await expect(trigger).not.toHaveAttribute('aria-describedby');
		await userEvent.tab();
		await expect(action).toHaveFocus();
	});
});
