import { Component } from '@angular/core';
import { IndexTableDirective, IndexTableBodyComponent, IndexTableWrapperComponent } from '@lucca-front/ng/index-table';

@Component({
	selector: 'app-list',
	imports: [IndexTableWrapperComponent, IndexTableBodyComponent, IndexTableDirective],
	templateUrl: './list.component.html',
})
export class ListComponent {}
