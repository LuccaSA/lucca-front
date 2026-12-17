import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { createTestStory } from '@/helpers/stories';
import { pressArrowKey, waitForAngular } from '@/helpers/test';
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

/** The row itself, without the establishments nested in the same treeitem. */
function rowContentOf(row: HTMLElement): HTMLElement {
	return row.querySelector<HTMLElement>(':scope > .listboxOption-content')!;
}

function loadingRowOf(row: HTMLElement): Element | null {
	return row.querySelector(':scope > .listboxOptionWrapper > .skeleton.is-loading');
}

/** The label of the row the combobox points at. */
function activeRowName(): string {
	const combobox = screen.getAllByRole('combobox').find((element) => element.hasAttribute('aria-activedescendant'));
	const active = document.getElementById(combobox?.getAttribute('aria-activedescendant') ?? '');
	return active?.querySelector(':scope > .listboxOption-content .listboxOption-content-value')?.textContent?.trim() ?? '';
}

/**
 * Rows as tall as in production (~2.75rem), so a legal entity and its establishments overflow the
 * panel the way they do for real: the test fonts leave them too short for the panel to scroll.
 */
function ensureRealisticTreeRows(): void {
	if (document.getElementById('test-tree-row-styles')) {
		return;
	}
	const style = document.createElement('style');
	style.id = 'test-tree-row-styles';
	style.textContent = `.lu-select-panel-layout-content [role='treeitem'] > .listboxOption-content { min-block-size: 2.75rem; }`;
	document.head.appendChild(style);
}

function isVisibleInPanel(element: HTMLElement): boolean {
	let container = element.parentElement;
	while (container && container.scrollHeight <= container.clientHeight + 1) {
		container = container.parentElement;
	}
	const bounds = container!.getBoundingClientRect();
	const rect = element.getBoundingClientRect();
	return rect.height > 0 && rect.top >= bounds.top - 2 && rect.bottom <= bounds.bottom + 2;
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
		// The handler is delayed: the loading row of the listbox stands where the establishments will be
		await expect(loadingRowOf(rowOf(tree, 'Lucca FR'))).not.toBeNull();
		await expect(await panel.findByText('Lucca Paris')).toBeVisible();
		await expect(loadingRowOf(rowOf(tree, 'Lucca FR'))).toBeNull();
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

	await step('Climbing back to a legal entity with ArrowLeft scrolls its row into view', async () => {
		ensureRealisticTreeRows();
		// The last establishment of Lucca FR sits far below it, past the bottom of the panel
		for (let i = 0; i < 20 && activeRowName() !== 'Lucca Lille'; i++) {
			await pressArrowKey('ArrowDown');
		}
		await expect(activeRowName()).toBe('Lucca Lille');

		await pressArrowKey('ArrowLeft');
		await expect(activeRowName()).toBe('Lucca FR');
		// The row holds its establishments: the row itself has to come into view, not just its block
		await waitFor(() => expect(isVisibleInPanel(rowContentOf(rowOf(tree, 'Lucca FR')))).toBe(true));
	});

	await step('A folded legal entity counts the establishments selected under it', async () => {
		await userEvent.click(disclosureOf(rowOf(tree, 'Lucca FR')));
		await waitForAngular();

		// Every establishment of Lucca FR but Lucca Paris, picked one by one in the step above
		// A visual dot, with the count read out by the masked text next to it
		const folded = rowContentOf(rowOf(tree, 'Lucca FR'));
		await expect(folded.querySelector('.listboxOption-content-value-selectionDot')).not.toBeNull();
		await expect(folded.querySelector('.listboxOption-content-value-selectionDot + .pr-u-mask')?.textContent?.trim()).toMatch(/^9 /);

		await userEvent.click(disclosureOf(rowOf(tree, 'Lucca FR')));
		await waitForAngular();
		await expect(rowContentOf(rowOf(tree, 'Lucca FR')).querySelector('.listboxOption-content-value-selectionDot')).toBeNull();
	});

	await step('A search reaching an establishment highlights it, not the legal entity holding it', async () => {
		screen
			.getAllByRole('combobox')
			.find((element) => element.hasAttribute('aria-activedescendant'))
			?.focus();
		await userEvent.keyboard('Chicago');
		await expect(await panel.findByText('Lucca Chicago')).toBeVisible();
		// Lucca US comes first, but only to hold the match: Enter has to pick what was searched for
		await waitFor(() => expect(activeRowName()).toBe('Lucca Chicago'));

		await userEvent.keyboard('{Enter}');
		await waitForAngular();
		const model = canvas.getByTestId('pr-ng-model');
		await expect(model.textContent).toContain('"name": "Lucca Chicago"');
		await expect(model.textContent).not.toContain('"legalName": "Lucca US"');
	});
});
