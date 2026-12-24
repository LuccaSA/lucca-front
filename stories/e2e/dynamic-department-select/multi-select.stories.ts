import { createTestStory } from '@/helpers/stories';
import { waitForAngular } from '@/helpers/test';
import meta, { DynamicDepartment } from '@/stories/forms/select/multi-select.stories';
import { expect, screen, userEvent, within } from 'storybook/test';

export default {
	...meta,
	title: 'E2E/DynamicDepartmentSelect',
	tags: ['!autodocs'],
};

function chipLabels(canvasElement: HTMLElement): (string | undefined)[] {
	return [...canvasElement.querySelectorAll('.multipleSelect-displayer-chip lu-dynamic-department-displayer')].map((chip) => chip.textContent?.trim());
}

export const DynamicDepartmentTEST = createTestStory(DynamicDepartment, async ({ canvasElement, step }) => {
	const input = within(canvasElement).getByRole('combobox');
	await userEvent.click(input);
	await waitForAngular();
	const tree = await screen.findByRole('tree');
	const row = async (name: string) => (await within(tree).findByText(name)).closest<HTMLElement>('[role="treeitem"]')!;

	await step('A rule covers its sub-departments', async () => {
		await expect(chipLabels(canvasElement)).toEqual(['Lucca UK et sous-départements']);
		await expect(await row('Lucca UK')).toHaveAttribute('aria-selected', 'true');
		await expect(await row('Support')).toHaveAttribute('aria-selected', 'true');
	});

	await step('Unchecking a sub-department leaves a fixed list', async () => {
		await userEvent.click(within(tree).getByText('Support'));
		await waitForAngular();
		await expect(chipLabels(canvasElement)).toEqual(['Lucca UK uniquement', 'Commercial']);
		await expect(await row('Support')).toHaveAttribute('aria-selected', 'false');
	});

	await step('The keyboard selects a department alone, then only its sub-departments', async () => {
		await userEvent.hover(within(tree).getByText('Lucca UK'));
		await userEvent.keyboard('{Control>}{Enter}{/Control}');
		await waitForAngular();
		await expect(chipLabels(canvasElement)).toEqual(['Lucca UK uniquement']);
		await expect(await row('Commercial')).toHaveAttribute('aria-selected', 'false');

		await userEvent.keyboard('{Shift>}{Enter}{/Shift}');
		await waitForAngular();
		await expect(chipLabels(canvasElement)).toEqual(['Commercial', 'Support']);
		await expect(await row('Lucca UK')).toHaveAttribute('aria-selected', 'false');
	});
});
