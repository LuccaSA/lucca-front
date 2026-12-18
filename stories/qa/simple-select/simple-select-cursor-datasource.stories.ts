import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectDataSource, SelectDataSourcePage, SelectDataSourceParams } from '@lucca-front/ng/core-select';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { LuSimpleSelectInputComponent } from '@lucca-front/ng/simple-select';
import { Meta, StoryObj } from '@storybook/angular-vite';
import { delay, Observable, of } from 'rxjs';
import { allLegumes, ILegume } from '../../documentation/forms/select/select.utils';

const PAGE_SIZE = 20;
const LOAD_DELAY_MS = 1000;

/**
 * Emulates an API that only speaks cursors: the cursor names the last option sent, and the API answers
 * an empty page after the first one, as a filter applied after the pagination would.
 */
function buildDataSource(): SelectDataSource<ILegume> {
	return {
		getOptions({ clue, cursor }: SelectDataSourceParams): Observable<SelectDataSourcePage<ILegume>> {
			console.log({ clue, cursor });
			const filtered = allLegumes.filter((l) => !clue || l.name.toLowerCase().includes(clue.toLowerCase()));
			const [lastName, isAfterEmptyPage] = cursor?.split('|') ?? [];
			const start = filtered.findIndex((l) => l.name === lastName) + 1;

			if (start === PAGE_SIZE && !isAfterEmptyPage) {
				return of({ items: [], nextCursor: `${lastName}|afterEmptyPage` }).pipe(delay(LOAD_DELAY_MS));
			}

			const items = filtered.slice(start, start + PAGE_SIZE);
			const isLastPage = start + PAGE_SIZE >= filtered.length;
			return of({ items, nextCursor: isLastPage ? null : items[items.length - 1].name }).pipe(delay(LOAD_DELAY_MS));
		},
	};
}

@Component({
	selector: 'simple-select-cursor-datasource-story',
	imports: [JsonPipe, FormsModule, LuSimpleSelectInputComponent, FormFieldComponent],
	template: `
		<lu-form-field label="Légume">
			<lu-simple-select placeholder="Choisir un légume" clearable [(ngModel)]="selectedLegume" [dataSource]="dataSource" (clueChange)="(0)" />
		</lu-form-field>

		<p style="margin-top: 1rem; font-size: 0.875rem; color: var(--colors-neutral-700)">
			Options paginées par curseur, {{ pageSize }} par page, avec un délai de {{ delayMs }}ms.<br />
			La deuxième page est vide : la suivante se charge sans défilement.
		</p>

		<pre>{{ selectedLegume | json }}</pre>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class SimpleSelectCursorDataSourceStory {
	readonly pageSize = PAGE_SIZE;
	readonly delayMs = LOAD_DELAY_MS;

	selectedLegume: ILegume | null = null;

	readonly dataSource = buildDataSource();
}

export default {
	title: 'QA/SimpleSelect/CursorDataSource',
	component: SimpleSelectCursorDataSourceStory,
} as Meta;

export const CursorDataSource: StoryObj<SimpleSelectCursorDataSourceStory> = {
	args: {},
	render: (args) => ({ props: args }),
	parameters: {
		controls: { include: [] },
	},
};
