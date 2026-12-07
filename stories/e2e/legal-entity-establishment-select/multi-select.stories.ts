import { expect, screen, userEvent, within } from 'storybook/test';
import { createTestStory } from '@/helpers/stories';
import { waitForAngular } from '@/helpers/test';
import meta, { LegalEntitiesEstablishments } from '@/stories/forms/select/multi-select.stories';

export default {
	...meta,
	title: 'E2E/LegalEntityEstablishmentSelect',
	tags: ['!autodocs'],
};

// Scoped to the tree: a selected option also shows up as a chip in the input.
// The chip of a legal entity carries a leading icon; the masked a11y copy is left out of the query.
function chipIcons(canvasElement: HTMLElement): Element[] {
	return [...canvasElement.querySelectorAll('.multipleSelect-displayer-chip .icon-buildingCompany')];
}

function disclosureOf(row: HTMLElement): HTMLElement {
	return row.querySelector<HTMLElement>('.listboxOption-content-disclosure')!;
}

function rowOf(tree: HTMLElement, name: string): HTMLElement {
	return within(tree).getByText(name).closest('[role="treeitem"]') as HTMLElement;
}

export const LegalEntitiesEstablishmentsTEST = createTestStory(LegalEntitiesEstablishments, async ({ canvasElement, step }) => {
	const canvas = within(canvasElement);

	await userEvent.click(canvas.getByRole('combobox'));
	await waitForAngular();
	const tree = screen.getByRole('tree');
	const panel = within(tree);

	await step('Lists the legal entities, and them alone', async () => {
		// The handler is delayed, so wait for the data before counting the rows
		await expect(await panel.findByText('Lucca FR')).toBeVisible();
		await expect(panel.getAllByRole('treeitem')).toHaveLength(3);
		// The establishments are not loaded until a legal entity is unfolded
		await expect(panel.queryByText('Lucca Paris')).toBeNull();
	});

	await step('Unfolds a legal entity and loads its establishments', async () => {
		const legalEntity = rowOf(tree, 'Lucca FR');
		await expect(legalEntity.getAttribute('aria-expanded')).toBe('false');

		await userEvent.click(disclosureOf(legalEntity));
		await waitForAngular();

		await expect(rowOf(tree, 'Lucca FR').getAttribute('aria-expanded')).toBe('true');
		await expect(await panel.findByText('Lucca Paris')).toBeVisible();
	});

	await step('Selecting one establishment leaves its legal entity unchecked', async () => {
		await userEvent.click(await panel.findByText('Lucca Paris'));
		await waitForAngular();

		// A rule was not chosen, so the legal entity box stays empty — never a partial state
		await expect(rowOf(tree, 'Lucca FR').getAttribute('aria-selected')).toBe('false');
		await expect(rowOf(tree, 'Lucca FR').hasAttribute('aria-checked')).toBe(false);
		await expect(rowOf(tree, 'Lucca Paris').getAttribute('aria-selected')).toBe('true');
		const model = canvas.getByTestId('pr-ng-model');
		await expect(model.textContent).toContain('"name": "Lucca Paris"');
		// Published under establishments, and no rule was chosen
		await expect(model.textContent).toContain('"legalEntities": []');
		// An establishment is an element, not a rule: its chip stays plain
		await expect(chipIcons(canvasElement)).toHaveLength(0);
	});

	await step('Selecting the legal entity absorbs the establishment picked under it', async () => {
		// Lucca Paris is still selected from the step above: the rule takes it in rather than sit next to it
		await userEvent.click(panel.getByText('Lucca FR'));
		await waitForAngular();

		const legalEntity = rowOf(tree, 'Lucca FR');
		await expect(legalEntity.hasAttribute('aria-checked')).toBe(false);
		await expect(legalEntity.getAttribute('aria-selected')).toBe('true');

		const model = canvas.getByTestId('pr-ng-model');
		// Published as the API returned it, under its own `legalName`
		await expect(model.textContent).toContain('"legalName": "Lucca FR"');
		// The rule covers the establishments it holds, so none of them is published next to it
		await expect(model.textContent).toContain('"establishments": []');
		await expect(chipIcons(canvasElement)).toHaveLength(1);

		// Covered by the rule: checked without being in the value, and still actionable
		const covered = rowOf(tree, 'Lucca Paris');
		await expect(covered.getAttribute('aria-selected')).toBe('true');
		await expect(covered.getAttribute('aria-disabled')).toBe('false');
	});

	await step('Unchecking a covered establishment breaks the rule into the list it stood for', async () => {
		await userEvent.click(panel.getByText('Lucca Paris'));
		await waitForAngular();

		const model = canvas.getByTestId('pr-ng-model');
		// The rule is gone and the establishments it covered take its place, minus the one unchecked
		await expect(model.textContent).toContain('"legalEntities": []');
		await expect(model.textContent).toContain('"name": "Lucca Marseille"');
		await expect(model.textContent).not.toContain('"name": "Lucca Paris"');
		await expect(chipIcons(canvasElement)).toHaveLength(0);
	});
});
