import { Component } from '@angular/core';
import { IndexTableBodyComponent, IndexTableComponent } from '@lucca-front/ng/index-table';

@Component({
	selector: 'app-list',
	imports: [IndexTableComponent, IndexTableBodyComponent],
	templateUrl: './list.component.html',
})
export class ListComponent {}
