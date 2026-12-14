import { CdkDrag, CdkDragDrop, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import {
	DataTableBodyComponent,
	DataTableWrapperComponent,
	DataTableDirective,
	DataTableFootComponent,
	DataTableHeadComponent,
	DataTableRowCellComponent,
	DataTableRowCellHeaderComponent,
	DataTableRowComponent,
} from '@lucca-front/ng/data-table';
import { Meta, StoryObj } from '@storybook/angular-vite';
import { HiddenArgType } from '@/helpers/common-arg-types';

@Component({
	selector: 'data-table-draggable-stories',
	imports: [
		DataTableWrapperComponent,
		DataTableDirective,
		DataTableHeadComponent,
		DataTableBodyComponent,
		DataTableFootComponent,
		DataTableRowComponent,
		DataTableRowCellComponent,
		DataTableRowCellHeaderComponent,
		CdkDropList,
		CdkDrag,
	],
	templateUrl: './draggable.stories.html',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class DataTableDraggableStory {
	selectable = input<boolean>(false);

	listItem: Array<{ id: number; header: string; cell: string }> = [
		{ id: 1, header: 'Header 1', cell: 'cell 1' },
		{ id: 2, header: 'Header 2', cell: 'cell 2' },
		{ id: 3, header: 'Header 3', cell: 'cell 3' },
	];

	// Remplacé par l'action Storybook déclarée dans `argTypes`, d'où le typage en fonction optionnelle.
	drop?: (event: CdkDragDrop<string[]>) => void;

	onDrop(event: CdkDragDrop<string[]>) {
		moveItemInArray(this.listItem, event.previousIndex, event.currentIndex);
		this.drop?.(event);
	}
}

export default {
	title: 'Documentation/Listings/Data table/Angular/Draggable',
	component: DataTableDraggableStory,
	argTypes: {
		selectable: {
			control: 'boolean',
			description: 'Rend les lignes du tableau sélectionnables via des checkbox.',
			table: { category: 'inputs' },
		},
		drop: {
			description: 'Evénement déclenché au drop.',
			action: 'drop',
			control: false,
			table: { category: 'outputs', type: { summary: 'CdkDragDrop<string[]>' } },
		},
		listItem: HiddenArgType,
	},
} as Meta;

export const Basic: StoryObj<DataTableDraggableStory> = {
	args: {
		selectable: false,
	},
};

const code = `<lu-data-table-wrapper drag>
	<table luDataTable>
		<thead luDataTableHead>
			<tr luDataTableRow>
				<th luDataTableCell>Header</th>
				<th luDataTableCell>Cell</th>
			</tr>
		</thead>
		<tbody luDataTableBody cdkDropList (cdkDropListDropped)="drop($event)">
			<tr luDataTableRow selectedLabel="selectable" draggable cdkDrag>
				<th luDataTableCell>Header 1</th>
				<td luDataTableCell>cell 1</td>
			</tr>
			<tr luDataTableRow selectedLabel="selectable" draggable cdkDrag>
				<th luDataTableCell>Header 2</th>
				<td luDataTableCell>cell 2</td>
			</tr>
		</tbody>
	</table>
</lu-data-table-wrapper>
`;

Basic.parameters = {
	docs: {
		source: {
			language: 'html',
			type: 'code',
			code,
		},
	},
};
