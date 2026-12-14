import { IndexTableWrapperComponent, IndexTableDirective, IndexTableHeadComponent, IndexTableRowCellHeaderComponent, IndexTableRowComponent } from '@lucca-front/ng/index-table';
import { SkeletonIndexTableComponent } from '@lucca-front/ng/skeleton';
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';

interface SkeletonIndexTableStory {}

export default {
	title: 'Documentation/Loaders/Skeleton/Skeleton IndexTable',
	decorators: [
		moduleMetadata({
			imports: [SkeletonIndexTableComponent, IndexTableWrapperComponent, IndexTableDirective, IndexTableHeadComponent, IndexTableRowComponent, IndexTableRowCellHeaderComponent],
		}),
	],
	argTypes: {},
} as Meta;

function getTemplate(args: SkeletonIndexTableStory): string {
	return `<lu-index-table-wrapper inert="inert">
	<table luIndexTable>
		<thead luIndexTableHead>
			<tr luIndexTableRow>
				<th luIndexTableCell>Label</th>
				<th luIndexTableCell align="center">Label</th>
				<th luIndexTableCell align="end">Label</th>
			</tr>
		</thead>
		<lu-skeleton-index-table tableBodyOnly [cols]="3" [rows]="8" [colsAlign]="{ '2': 'center', '3': 'end' }" />
	</table>
</lu-index-table-wrapper>`;
}

const Template = (args: SkeletonIndexTableStory) => ({
	props: args,
	template: getTemplate(args),
	styles: [
		`
		th:first-child {
			inline-size: 15rem;
		}
	`,
	],
});

export const TableBodyOnly: StoryObj<SkeletonIndexTableStory> = {
	args: {},
	render: Template,
};
