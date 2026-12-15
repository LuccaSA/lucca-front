import { Component } from '@angular/core';
import { DataTableDirective, DataTableBodyComponent, DataTableWrapperComponent } from '@lucca-front/ng/data-table';
import { IndexTableWrapperComponent as LuIndexTable } from '@lucca-front/ng/index-table';

@Component({
	selector: 'app-tables',
	imports: [DataTableWrapperComponent, DataTableBodyComponent, LuIndexTable, DataTableDirective],
	styles: [`lu-data-table-wrapper { max-block-size: 10rem; }`],
	template: `<lu-data-table-wrapper>
		<table luDataTable>
			<tbody luDataTableBody></tbody>
		</table>
	</lu-data-table-wrapper>`,
})
export class TablesComponent {
	readonly table = viewChild(DataTableWrapperComponent);
	readonly element = document.querySelector('lu-index-table-wrapper');
}
