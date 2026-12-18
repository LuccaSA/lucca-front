import { createTestStory } from '@/helpers/stories';
import { pickDay, waitForAngular } from '@/helpers/test';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import meta, { Basic } from '@/stories/forms/filter-pills/angular/date-filter-pill.stories';
import { DateRange } from '@lucca-front/ng/date2';
import { FilterPillComponent } from '@lucca-front/ng/filter-pills';
import { StoryObj } from '@storybook/angular-vite';

export default {
	...meta,
	title: 'E2E/FilterPill/Date',
	tags: ['!autodocs'],
};

// Variant kept for the tests only: the documentation shows the default value through the `defaultValue` control of the FilterPills story
const DefaultValue: StoryObj<FilterPillComponent> = {
	render: () => {
		return {
			props: {
				defaultDate: new Date(2025, 0, 1),
				example: new Date(2025, 0, 1),
				defaultPeriod: { start: new Date(2025, 0, 1), end: new Date(2025, 0, 31) },
				examplePeriod: { start: new Date(2025, 0, 1), end: new Date(2025, 0, 31) },
			},
			template: `<lu-filter-pill label="Date de début" name="startDate">
<lu-date-input [(ngModel)]="example" [defaultValue]="defaultDate" /></lu-filter-pill>

<pr-story-model-display>{{ example }}</pr-story-model-display>

<hr class="divider pr-u-marginBlock400" />

<lu-filter-pill label="Période" name="periode"><lu-date-range-input [(ngModel)]="examplePeriod" [defaultValue]="defaultPeriod" /></lu-filter-pill>

<pr-story-model-display>{{ examplePeriod | json }}</pr-story-model-display>
`,
		};
	},
};

export const BasicTEST = createTestStory(Basic, async ({ canvasElement, step }) => {
	await waitForAngular();

	const canvas = within(canvasElement);
	const getModelDisplay = (index: number) => canvas.getAllByTestId('pr-ng-model')[index];
	const getClearer = (pill: HTMLElement) => within(pill.closest('.filterPillWrapper') as HTMLElement).getByRole('button', { name: /Vider ce champ/ });
	const queryClearer = (pill: HTMLElement) => within(pill.closest('.filterPillWrapper') as HTMLElement).queryByRole('button', { name: /Vider ce champ/ });

	await step('Picking a date fills the pill and the model', async () => {
		const pill = canvas.getByRole('button', { name: /Date de début/ });
		await expect(pill).toHaveTextContent('Aucune valeur sélectionnée');
		await expect(queryClearer(pill)).not.toBeInTheDocument();

		await userEvent.click(pill);
		await waitForAngular();
		await pickDay(screen.getByTestId('lu-date-input'), 15);
		await userEvent.keyboard('{Escape}');
		await waitForAngular();
		await waitFor(() => expect(pill).toHaveAttribute('aria-expanded', 'false'));

		await expect(pill).not.toHaveTextContent('Aucune valeur sélectionnée');
		await expect(pill).toHaveTextContent(/15/);
		// The model holds a Date whose serialization depends on the time zone: only check it is set
		await expect(getModelDisplay(0).textContent?.trim()).not.toBe('');
	});

	await step('Clearing the date empties the pill and the model', async () => {
		const pill = canvas.getByRole('button', { name: /Date de début/ });
		await userEvent.click(getClearer(pill));
		await waitForAngular();
		await expect(pill).toHaveTextContent('Aucune valeur sélectionnée');
		await expect(getModelDisplay(0).textContent?.trim()).toBe('');
		await expect(queryClearer(pill)).not.toBeInTheDocument();
		await expect(pill).toHaveFocus();
	});

	await step('Picking a period fills the pill and the model', async () => {
		const pill = canvas.getByRole('button', { name: /Période/ });
		await userEvent.click(pill);
		await waitForAngular();
		await pickDay(screen.getByLabelText('Date de début', { selector: 'input' }), 10, true);
		await pickDay(screen.getByLabelText('Date de fin', { selector: 'input' }), 20, true);
		await userEvent.keyboard('{Escape}');
		await waitForAngular();
		await waitFor(() => expect(pill).toHaveAttribute('aria-expanded', 'false'));

		await expect(pill).toHaveTextContent(/10/);
		await expect(pill).toHaveTextContent(/20/);
		// Dates are serialized in UTC, so the days depend on the time zone: only check both bounds are set
		await expect(getModelDisplay(1)).toHaveTextContent(/"start": "[^"]+"/);
		await expect(getModelDisplay(1)).toHaveTextContent(/"end": "[^"]+"/);
	});

	await step('Clearing the period empties the pill and the model', async () => {
		const pill = canvas.getByRole('button', { name: /Période/ });
		await userEvent.click(getClearer(pill));
		await waitForAngular();
		await expect(pill).toHaveTextContent('Aucune valeur sélectionnée');
		await expect(getModelDisplay(1)).toHaveTextContent('null');
	});
});

// Single date selection tests use a fixed month (June 2025), so they don't depend on the current date
function periodWithSelection(examplePeriod: DateRange): StoryObj<FilterPillComponent> {
	return {
		render: () => ({
			props: { examplePeriod },
			template: `<lu-filter-pill label="Période" name="periode"><lu-date-range-input [(ngModel)]="examplePeriod" clearable /></lu-filter-pill>`,
		}),
	};
}

function getDayButton(day: number): HTMLElement {
	// The first grid displays June 2025, the second one (if any) displays July 2025
	return within(screen.getAllByRole('grid')[0]).getByRole('button', { name: day.toString() });
}

function getPillValue(canvasElement: HTMLElement): string {
	return canvasElement.querySelector('.filterPill-value')?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

export const PeriodStartDateOnlyTEST = createTestStory(periodWithSelection({ start: new Date(2025, 5, 10), end: null, scope: 'day' }), async ({ canvasElement, step }) => {
	await waitForAngular();
	const canvas = within(canvasElement);
	const pill = canvas.getByRole('button', { name: /Période/ });

	await step('Opening the pill focuses the empty end field', async () => {
		await userEvent.click(pill);
		await waitForAngular();
		await expect(screen.getByLabelText('Date de fin', { selector: 'input' })).toHaveFocus();
	});

	await step('The start date and every following date are highlighted', async () => {
		await expect(getDayButton(10).closest('td')).toHaveAttribute('aria-selected', 'true');
		await expect(getDayButton(20).closest('td')).toHaveClass('is-selectionInProgress');
		await expect(getDayButton(5).closest('td')).not.toHaveClass('is-selectionInProgress');
	});

	await step('Picking a date completes the range with it as end date', async () => {
		await userEvent.click(getDayButton(20));
		await waitForAngular();
		await expect(screen.queryAllByRole('grid')).toHaveLength(0);
		await expect(getPillValue(canvasElement)).toContain('10/06/2025');
		await expect(getPillValue(canvasElement)).toContain('20/06/2025');
	});
});

export const PeriodEndDateOnlyTEST = createTestStory(periodWithSelection({ start: null, end: new Date(2025, 5, 20), scope: 'day' }), async ({ canvasElement, step }) => {
	await waitForAngular();
	const canvas = within(canvasElement);
	const pill = canvas.getByRole('button', { name: /Période/ });

	await step('Keyboard: ArrowDown opens the pill and focuses the empty start field', async () => {
		pill.focus();
		await userEvent.keyboard('{ArrowDown}');
		await waitForAngular();
		await expect(screen.getAllByRole('grid')[0]).toBeVisible();
		await expect(screen.getByLabelText('Date de début', { selector: 'input' })).toHaveFocus();
		await expect(getDayButton(20).closest('td')).toHaveAttribute('aria-selected', 'true');
	});

	await step('Picking a date after the end date inverts the bounds', async () => {
		await userEvent.click(getDayButton(25));
		await waitForAngular();
		await expect(screen.queryAllByRole('grid')).toHaveLength(0);
		await expect(getPillValue(canvasElement)).toMatch(/20\/06\/2025.*25\/06\/2025/);
	});
});

export const DefaultValueTEST = createTestStory(DefaultValue, async ({ canvasElement, step }) => {
	await waitForAngular();

	const canvas = within(canvasElement);
	const datePill = canvas.getByRole('button', { name: /Date de début/ });
	const periodPill = canvas.getByRole('button', { name: /Période/ });
	const getModelDisplay = (index: number) => canvas.getAllByTestId('pr-ng-model')[index];
	const queryClearer = (pill: HTMLElement) => within(pill.closest('.filterPillWrapper') as HTMLElement).queryByRole('button', { name: /Vider ce champ/ });
	// Dates are serialized in the time zone of the browser: compare the model with its initial display
	const defaultDateModel = getModelDisplay(0).textContent?.trim();
	const defaultPeriodModel = getModelDisplay(1).textContent?.trim();

	await step('Pills holding their default value display it as neutral, without clear button', async () => {
		await expect(datePill).toHaveTextContent('01/01/2025');
		await expect(datePill).toHaveClass('is-default');
		await expect(queryClearer(datePill)).not.toBeInTheDocument();

		await expect(periodPill).toHaveTextContent(/01\/01\/2025.*31\/01\/2025/);
		await expect(periodPill).toHaveClass('is-default');
		await expect(queryClearer(periodPill)).not.toBeInTheDocument();
	});

	await step('Picking another date makes the pill active', async () => {
		await userEvent.click(datePill);
		await waitForAngular();
		await pickDay(screen.getByTestId('lu-date-input'), 15);
		await userEvent.keyboard('{Escape}');
		await waitForAngular();
		await waitFor(() => expect(datePill).toHaveAttribute('aria-expanded', 'false'));

		await expect(datePill).toHaveTextContent('15/01/2025');
		await expect(datePill).not.toHaveClass('is-default');
		await expect(getModelDisplay(0).textContent?.trim()).not.toBe(defaultDateModel);
		await expect(queryClearer(datePill)).toBeInTheDocument();
	});

	await step('Clearing the date restores its default value', async () => {
		await userEvent.click(queryClearer(datePill) as HTMLElement);
		await waitForAngular();

		await expect(datePill).toHaveTextContent('01/01/2025');
		await expect(datePill).toHaveClass('is-default');
		await expect(getModelDisplay(0).textContent?.trim()).toBe(defaultDateModel);
		await expect(queryClearer(datePill)).not.toBeInTheDocument();
		await expect(datePill).toHaveFocus();
	});

	await step('Picking another period makes the pill active', async () => {
		await userEvent.click(periodPill);
		await waitForAngular();
		await pickDay(screen.getByLabelText('Date de début', { selector: 'input' }), 10, true);
		await pickDay(screen.getByLabelText('Date de fin', { selector: 'input' }), 20, true);
		await userEvent.keyboard('{Escape}');
		await waitForAngular();
		await waitFor(() => expect(periodPill).toHaveAttribute('aria-expanded', 'false'));

		await expect(periodPill).toHaveTextContent(/10\/01\/2025.*20\/01\/2025/);
		await expect(periodPill).not.toHaveClass('is-default');
		await expect(getModelDisplay(1).textContent?.trim()).not.toBe(defaultPeriodModel);
		await expect(queryClearer(periodPill)).toBeInTheDocument();
	});

	await step('Clearing the period restores its default value', async () => {
		await userEvent.click(queryClearer(periodPill) as HTMLElement);
		await waitForAngular();

		await expect(periodPill).toHaveTextContent(/01\/01\/2025.*31\/01\/2025/);
		await expect(periodPill).toHaveClass('is-default');
		await expect(getModelDisplay(1).textContent?.trim()).toBe(defaultPeriodModel);
		await expect(queryClearer(periodPill)).not.toBeInTheDocument();
	});
});
