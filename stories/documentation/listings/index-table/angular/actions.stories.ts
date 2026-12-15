import { provideHttpClient } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { ButtonComponent } from '@lucca-front/ng/button';
import { DropdownActionComponent, DropdownGroupComponent, DropdownItemComponent, DropdownMenuComponent, LuDropdownTriggerDirective } from '@lucca-front/ng/dropdown';
import { IconComponent } from '@lucca-front/ng/icon';
import {
	IndexTableActionComponent,
	IndexTableBodyComponent,
	IndexTableWrapperComponent,
	IndexTableDirective,
	IndexTableFootComponent,
	IndexTableHeadComponent,
	IndexTableRowCellComponent,
	IndexTableRowCellHeaderComponent,
	IndexTableRowComponent,
} from '@lucca-front/ng/index-table';
import { PaginationComponent } from '@lucca-front/ng/pagination';
import { LuTooltipModule } from '@lucca-front/ng/tooltip';
import { LuUserDisplayModule } from '@lucca-front/ng/user';
import { LuUserPopoverComponent, LuUserPopoverDirective } from '@lucca-front/ng/user-popover';
import { applicationConfig, Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';
import { HiddenArgType } from '@/helpers/common-arg-types';

interface BasicStory {
	layoutFixed: boolean;
	dropdown: boolean;
}

export default {
	title: 'Documentation/Listings/Index Table/Angular/Actions',
	argTypes: {
		bob: HiddenArgType,
		layoutFixed: {
			description: 'Applique une largeur fixe aux colonnes.',
			table: { category: 'inputs' },
		},
		dropdown: {
			description: 'Remplace les boutons d’action par un menu déroulant.',
			table: { category: 'inputs' },
		},
	},
	decorators: [
		moduleMetadata({
			imports: [
				IndexTableWrapperComponent,
				IndexTableDirective,
				IndexTableBodyComponent,
				IndexTableRowComponent,
				IndexTableRowCellComponent,
				IndexTableRowCellHeaderComponent,
				IndexTableHeadComponent,
				IndexTableFootComponent,
				IndexTableActionComponent,
				PaginationComponent,
				ButtonComponent,
				LuUserDisplayModule,
				LuUserPopoverComponent,
				LuUserPopoverDirective,
				IconComponent,
				LuDropdownTriggerDirective,
				DropdownMenuComponent,
				DropdownItemComponent,
				DropdownActionComponent,
				DropdownGroupComponent,
				LuTooltipModule,
			],
		}),
		applicationConfig({
			providers: [provideAnimations(), provideHttpClient()],
		}),
	],
} as Meta;

function getTemplate(args: BasicStory): string {
	const layoutFixedAttr = args.layoutFixed ? ` layoutFixed` : ``;
	const value = args.dropdown ? `2.5` : `4.5`;
	const sizeAttr = args.layoutFixed ? ` inlineSize="${value}"` : ``;
	const dropdownTpl = args.dropdown
		? `

<ng-template #dropdownSample>
	<lu-dropdown-menu>
		<lu-dropdown-item>
			<button type="button" lu-dropdown-action>
			<lu-icon icon="trash" />
			Supprimer
		</button>
		</lu-dropdown-item>
		<lu-dropdown-item>
			<button type="button" lu-dropdown-action>
			<lu-icon icon="officePen" />
			Modifier
		</button>
		</lu-dropdown-item>
	</lu-dropdown-menu>
</ng-template>`
		: ``;
	const actionsTpl = args.dropdown
		? `<button type="button" luButton [luDropdown]="dropdownSample">
					<lu-icon icon="ellipsis" alt="Plus d’options" />
				</button>`
		: `<button type="button" luButton luTooltip="Supprimer" luTooltipOnlyForDisplay>
					<lu-icon icon="trash" alt="Supprimer" />
				</button>
				<button type="button" luButton luTooltip="Modifier" luTooltipOnlyForDisplay>
					<lu-icon icon="officePen" alt="Modifier" />
				</button>`;
	return `<lu-index-table-wrapper${layoutFixedAttr}>
	<table luIndexTable>
		<thead luIndexTableHead>
			<tr luIndexTableRow>
				<th luIndexTableCell>Label</th>
				<th luIndexTableCell>Label</th>
				<th luIndexTableCell actions${sizeAttr}>Label</th>
			</tr>
		</thead>
		<tbody luIndexTableBody>
			<tr luIndexTableRow>
				<th luIndexTableCell><a href="#" luIndexTableAction>Content</a></th>
				<td luIndexTableCell>Content Content Content</td>
				<td luIndexTableCell align="end">
					${actionsTpl}
				</td>
			</tr>
		</tbody>
	</table>
</lu-index-table-wrapper>${dropdownTpl}
`;
}

const Template = (args: BasicStory) => ({
	props: args,
	template: getTemplate(args),
});

export const Basic: StoryObj<BasicStory> = {
	args: {
		layoutFixed: false,
		dropdown: false,
	},
	render: Template,
};
