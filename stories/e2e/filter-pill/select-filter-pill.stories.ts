import { createTestStory } from '@/helpers/stories';
import { findPanelOptions, waitForAngular } from '@/helpers/test';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import meta, { Basic } from '@/stories/forms/filter-pills/angular/select-filter-pill.stories';
import { StoryObj } from '@storybook/angular-vite';
import { FilterPillComponent } from '@lucca-front/ng/filter-pills';
import { allLegumes } from '@/stories/forms/select/select.utils';

export default {
	...meta,
	title: 'E2E/FilterPill/Select',
	tags: ['!autodocs'],
};

// Variant kept for the tests only: the documentation shows the default value through the `defaultValue` control of the FilterPills story
const defaultUser = { id: 1, firstName: 'Chloe', lastName: 'Alibert', picture: null, department: { id: 1, name: 'Direction' } };

const DefaultValue: StoryObj<FilterPillComponent> = {
	render: () => {
		return {
			props: {
				legumes: allLegumes,
				defaultLegume: allLegumes[0],
				example: allLegumes[0],
				defaultLegumes: allLegumes.slice(0, 2),
				examples: allLegumes.slice(0, 2),
				legumesPluralFn: (count: number) => ({ one: `${count} légume`, other: `${count} légumes` }),
				// With an API select, use the whole option returned by the API for both the form and the default value, not only its id
				defaultUser,
				user: defaultUser,
			},
			template: `<lu-filter-pill label="Légume" name="legume">
	<lu-simple-select [(ngModel)]="example" [defaultValue]="defaultLegume" [options]="legumes | filterLegumes:clue" (clueChange)="clue = $event" />
</lu-filter-pill>

<pr-story-model-display>{{ example | json }}</pr-story-model-display>

<hr class="divider pr-u-marginBlock400" />

<lu-filter-pill label="Légumes" name="legumes">
	<lu-multi-select [(ngModel)]="examples" [defaultValue]="defaultLegumes" [options]="legumes | filterLegumes:clue" (clueChange)="clue = $event" [filterPillLabelPluralFn]="legumesPluralFn" />
</lu-filter-pill>

<pr-story-model-display>{{ examples | json }}</pr-story-model-display>

<hr class="divider pr-u-marginBlock400" />

<lu-filter-pill label="Utilisateur" name="user">
	<lu-simple-select [(ngModel)]="user" [defaultValue]="defaultUser" users />
</lu-filter-pill>

<pr-story-model-display>{{ user | json }}</pr-story-model-display>
`,
		};
	},
};

export const BasicTEST = createTestStory(Basic, async ({ canvasElement, step }) => {
	await waitForAngular();

	const canvas = within(canvasElement);
	const [simplePill, multiPill] = canvas.getAllByRole('button', { name: /Légume/ });
	const getModelDisplay = (index: number) => canvas.getAllByTestId('pr-ng-model')[index];
	const getClearer = (pill: HTMLElement) => within(pill.closest('.filterPillWrapper') as HTMLElement).getByRole('button', { name: /Vider ce champ/ });

	await step('Selecting an option fills the simple select pill and the model', async () => {
		await userEvent.click(simplePill);
		await waitForAngular();
		// A searchable select keeps its search field
		const searchField = screen.getByRole('combobox').closest('.simpleSelect-field') as HTMLElement;
		await expect(searchField.getBoundingClientRect().width).toBeGreaterThan(1);
		const [option] = await findPanelOptions();
		const optionText = option.innerText;
		await userEvent.click(option);
		await waitForAngular();

		// Selecting a value closes the popover of a simple select
		await waitFor(() => expect(simplePill).toHaveAttribute('aria-expanded', 'false'));
		await expect(simplePill).toHaveTextContent(optionText);
		await expect(getModelDisplay(0)).toHaveTextContent(optionText);
	});

	await step('Clearing the simple select pill empties the model', async () => {
		await userEvent.click(getClearer(simplePill));
		await waitForAngular();
		await expect(simplePill).toHaveTextContent('Aucune valeur sélectionnée');
		await expect(getModelDisplay(0)).toHaveTextContent('null');
	});

	await step('Selecting several options displays the plural label', async () => {
		await userEvent.click(multiPill);
		await waitForAngular();
		const options = await findPanelOptions();
		const optionTexts = [options[0].innerText, options[1].innerText];
		await userEvent.click(options[0]);
		await waitForAngular();
		// The popover of a multi select stays open between selections
		await expect(multiPill).toHaveAttribute('aria-expanded', 'true');
		await expect(multiPill).toHaveTextContent(optionTexts[0]);
		await userEvent.click(options[1]);
		await waitForAngular();
		await userEvent.keyboard('{Escape}');
		await waitForAngular();
		await waitFor(() => expect(multiPill).toHaveAttribute('aria-expanded', 'false'));

		await expect(multiPill).toHaveTextContent('2 légumes');
		await expect(getModelDisplay(1)).toHaveTextContent(optionTexts[0]);
		await expect(getModelDisplay(1)).toHaveTextContent(optionTexts[1]);
	});

	await step('Clearing the multi select pill empties the model', async () => {
		await userEvent.click(getClearer(multiPill));
		await waitForAngular();
		await expect(multiPill).toHaveTextContent('Aucune valeur sélectionnée');
		await expect(getModelDisplay(1)).toHaveTextContent('[]');
	});
});

export const DefaultValueTEST = createTestStory(DefaultValue, async ({ canvasElement, step }) => {
	await waitForAngular();

	const canvas = within(canvasElement);
	const [simplePill, multiPill] = canvas.getAllByRole('button', { name: /légume/i });
	const getModelDisplay = (index: number) => canvas.getAllByTestId('pr-ng-model')[index];
	const queryClearer = (pill: HTMLElement) => within(pill.closest('.filterPillWrapper') as HTMLElement).queryByRole('button', { name: /Vider ce champ/ });

	await step('Pills holding their default value display it as neutral, without clear button', async () => {
		await expect(simplePill).toHaveTextContent('Artichaut');
		await expect(simplePill).toHaveClass('is-default');
		await expect(queryClearer(simplePill)).not.toBeInTheDocument();

		await expect(multiPill).toHaveTextContent('2 légumes');
		await expect(multiPill).toHaveClass('is-default');
		await expect(queryClearer(multiPill)).not.toBeInTheDocument();
	});

	await step('Selecting another option makes the simple select pill active', async () => {
		await userEvent.click(simplePill);
		await waitForAngular();
		const options = await findPanelOptions();
		await userEvent.click(options[1]);
		await waitForAngular();
		await waitFor(() => expect(simplePill).toHaveAttribute('aria-expanded', 'false'));

		await expect(simplePill).toHaveTextContent('Asperge');
		await expect(simplePill).not.toHaveClass('is-default');
		await expect(getModelDisplay(0)).toHaveTextContent('Asperge');
		await expect(queryClearer(simplePill)).toBeInTheDocument();
	});

	await step('Clearing the simple select pill restores its default value', async () => {
		await userEvent.click(queryClearer(simplePill) as HTMLElement);
		await waitForAngular();

		await expect(simplePill).toHaveTextContent('Artichaut');
		await expect(simplePill).toHaveClass('is-default');
		await expect(getModelDisplay(0)).toHaveTextContent('Artichaut');
		await expect(queryClearer(simplePill)).not.toBeInTheDocument();
	});

	await step('Unselecting a default option makes the multi select pill active', async () => {
		await userEvent.click(multiPill);
		await waitForAngular();
		const [firstOption] = await findPanelOptions();
		await userEvent.click(firstOption);
		await waitForAngular();
		await userEvent.keyboard('{Escape}');
		await waitForAngular();
		await waitFor(() => expect(multiPill).toHaveAttribute('aria-expanded', 'false'));

		await expect(multiPill).not.toHaveClass('is-default');
		await expect(getModelDisplay(1)).not.toHaveTextContent('Artichaut');
		await expect(queryClearer(multiPill)).toBeInTheDocument();
	});

	await step('Clearing the multi select pill restores its default value', async () => {
		await userEvent.click(queryClearer(multiPill) as HTMLElement);
		await waitForAngular();

		await expect(multiPill).toHaveTextContent('2 légumes');
		await expect(multiPill).toHaveClass('is-default');
		await expect(getModelDisplay(1)).toHaveTextContent('Artichaut');
		await expect(getModelDisplay(1)).toHaveTextContent('Asperge');
		await expect(queryClearer(multiPill)).not.toBeInTheDocument();
	});
});
