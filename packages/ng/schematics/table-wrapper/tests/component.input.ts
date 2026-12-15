import { Component } from '@angular/core';
import { DataTableBodyComponent, DataTableComponent } from '@lucca-front/ng/data-table';
import { IndexTableComponent as LuIndexTable } from '@lucca-front/ng/index-table';

@Component({
	selector: 'app-tables',
	imports: [DataTableComponent, DataTableBodyComponent, LuIndexTable],
	styles: [`lu-data-table { max-block-size: 10rem; }`],
	template: `<lu-data-table>
		<tbody luDataTableBody></tbody>
	</lu-data-table>`,
})
export class TablesComponent {
	readonly table = viewChild(DataTableComponent);
	readonly element = document.querySelector('lu-index-table');
}
