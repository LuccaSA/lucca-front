import { FormsModule } from '@angular/forms';
import { ButtonComponent } from '@lucca-front/ng/button';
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
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { TextInputComponent } from '@lucca-front/ng/forms';
import { IconComponent } from '@lucca-front/ng/icon';

import { Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';

export default {
	title: 'Documentation/Listings/Data table/Angular/Responsive',
	argTypes: {
		inlineSize: {
			description: 'Modifie la largeur d’une colonne lorsque <code>layoutFixed</code> est activé. La valeur est définie par <code>inlineSizeValue</code> dans la story.',
			table: { category: 'inputs (th[luDataTableCell])' },
		},
		inlineSizeValue: {
			name: '↳ inlineSizeValue',
			if: { arg: 'inlineSize', truthy: true },
			description: 'Valeur passée à l’input <code>inlineSize</code> (longueur CSS).',
			table: { category: 'story' },
		},
		responsive: {
			description:
				'Déclaration <code>@let</code> insérée avant le tableau. Elle définit la configuration (<code>ResponsiveConfig&lt;\'layoutFixed\', true&gt;</code>, ex. <code>{ layoutFixedAtMediaMinS: true }</code>) liée à l’input <code>responsive</code> via <code>[responsive]="layoutfixed"</code>.',
			table: { category: 'story', type: { summary: 'string' } },
		},
	},
	decorators: [
		moduleMetadata({
			imports: [
				DataTableWrapperComponent,
				DataTableDirective,
				DataTableHeadComponent,
				DataTableBodyComponent,
				DataTableFootComponent,
				DataTableRowComponent,
				DataTableRowCellComponent,
				DataTableRowCellHeaderComponent,
				FormFieldComponent,
				TextInputComponent,
				FormsModule,
				ButtonComponent,
				IconComponent,
			],
		}),
	],

	render: (args, { argTypes }) => {
		const {
			cols,
			actions,
			editable,
			verticalAlign,
			align,
			stickyHeader,
			group,
			groupLabel,
			expanded,
			groupButtonAlt,
			tfoot,
			selected,
			disabled,
			layoutFixed,
			hover,
			sort,
			cellBorder,
			inlineSize,
			inlineSizeValue,
			selectable,
			lines,
			nested,
			responsive,
			...inputArgs
		} = args;

		const text = 'cell';
		const textHeader = 'header';
		const layoutFixedAttr = layoutFixed ? ` layoutFixed` : ``;
		const hoverAttr = hover ? ` hover` : ``;
		const cellBorderAttr = cellBorder ? ` cellBorder` : ``;
		const sortAttr = sort ? ` sort="${sort}"` : ``;
		const inlineSizeAttr = inlineSize && inlineSizeValue !== '' ? ` inlineSize="${inlineSizeValue}"` : ``;
		const selectableAttr = selectable ? ` selectable` : ``;
		const selectedAttr = selected ? ` [selected]="true"` : ``;
		const disabledAttr = disabled ? ` disabled` : ``;
		const stickyHeaderAttr = stickyHeader ? ` sticky` : ``;
		const groupAttr = group ? ` groupButtonAlt="${groupButtonAlt}" group="${groupLabel}"` : ``;
		const expandedAttr = expanded ? ` [expanded]="true"` : ``;
		const alignAttr = align ? ` align="${align}"` : ``;
		const verticalAlignAttr = verticalAlign ? ` verticalAlign="${verticalAlign}"` : ``;
		const editableAttr = editable ? ` editable` : ``;
		const actionsAttr = actions ? ` actions` : ``;
		const nestedAttr = nested ? ` nested` : ``;
		const verticalAlignContent = verticalAlign ? `<br />${textHeader}` : ``;
		let colsContent = ``;
		let colsHeaderContent = ``;
		let linesContent = ``;
		const col = `
			<td luDataTableCell>${text}</td>`;
		const header = `
			<th luDataTableCell>${textHeader} </th>`;
		for (let i = 1; i <= cols - 2; i++) {
			colsContent = colsContent + col;
		}
		for (let i = 1; i <= cols - 2; i++) {
			colsHeaderContent = colsHeaderContent + header;
		}
		const line = `
		<tr luDataTableRow>
			<th luDataTableCell>${textHeader}</th>${colsContent}
			<td luDataTableCell${alignAttr}>${text}</td>
		</tr>`;
		for (let i = 1; i <= lines - 2; i++) {
			linesContent = linesContent + line;
		}

		const actionsContent = actions
			? `
				<button type="button" luButton>
					<lu-icon icon="officePen" alt="Edit" />
				</button>
				<button type="button" luButton>
					<lu-icon icon="trashDelete" alt="Delete" />
				</button>
			`
			: text;
		const editableContent = editable
			? `
				<lu-form-field label="Label" hiddenLabel>
					<lu-text-input type="text" [(ngModel)]="example" />
				</lu-form-field>
			`
			: text;
		const tfootTpl = tfoot
			? `
	<tfoot luDataTableFoot>
		<tr luDataTableRow>
			<th luDataTableCell>${textHeader}</th>${colsContent}
			<td luDataTableCell${alignAttr}>${text}</td>
		</tr>
	</tfoot>`
			: ``;

		return {
			styles: stickyHeader ? [`lu-data-table-wrapper { max-block-size: 7.5rem }`] : [``],
			props: { example: text },
			template: `${responsive}
<lu-data-table-wrapper${layoutFixedAttr}${hoverAttr}${cellBorderAttr}${selectableAttr}${verticalAlignAttr}${nestedAttr} [responsive]="layoutfixed">
	<table luDataTable>
		<thead luDataTableHead${stickyHeaderAttr}>
			<tr luDataTableRow>
				<th luDataTableCell>${textHeader} ${textHeader} ${textHeader}</th>${colsHeaderContent}
				<th luDataTableCell${inlineSizeAttr}${sortAttr}${alignAttr}>${textHeader}</th>
			</tr>
		</thead>
		<tbody luDataTableBody${groupAttr}${expandedAttr}>${linesContent}
			<tr luDataTableRow>
				<th luDataTableCell>${textHeader}${verticalAlignContent}</th>${colsContent}
				<td luDataTableCell${alignAttr}${actionsAttr}>${actionsContent}</td>
			</tr>
			<tr luDataTableRow${selectedAttr}${disabledAttr}>
				<th luDataTableCell>${textHeader}</th>${colsContent}
				<td luDataTableCell${alignAttr}${editableAttr}>${editableContent}</td>
			</tr>
		</tbody>${tfootTpl}
	</table>
</lu-data-table-wrapper>`,
		};
	},
} as Meta;

export const Basic: StoryObj = {
	args: {
		inlineSize: false,
		inlineSizeValue: '6rem',
		responsive: `@let layoutfixed = {
	layoutFixedAtMediaMinS: true
};`,
	},
};
