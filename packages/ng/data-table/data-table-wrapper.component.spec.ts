import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DataTableBodyComponent } from './data-table-body/data-table-body.component';
import { DataTableRowCellComponent } from './data-table-cell/data-table-cell.component';
import { DataTableRowCellHeaderComponent } from './data-table-cell-header/data-table-cell-header.component';
import { DataTableHeadComponent } from './data-table-head/data-table-head.component';
import { DataTableRowComponent } from './data-table-row/data-table-row.component';
import { DataTableWrapperComponent } from './data-table-wrapper.component';
import { DataTableDirective } from './data-table.directive';

@Component({
	imports: [DataTableWrapperComponent, DataTableDirective, DataTableHeadComponent, DataTableBodyComponent, DataTableRowComponent, DataTableRowCellComponent, DataTableRowCellHeaderComponent],
	template: `
		<h2 id="title">Title</h2>
		<lu-data-table-wrapper [selectable]="selectable()" [empty]="empty()" [layoutFixed]="true">
			<table luDataTable class="custom" aria-labelledby="title">
				<caption>
					Caption
				</caption>
				<thead luDataTableHead>
					<tr luDataTableRow>
						<th luDataTableCell>Header</th>
					</tr>
				</thead>
				<tbody luDataTableBody>
					<tr luDataTableRow>
						<td luDataTableCell>Cell</td>
					</tr>
				</tbody>
			</table>
			<div class="pagination" dataTablePagination>Pagination</div>
		</lu-data-table-wrapper>
	`,
})
class DataTableHostComponent {
	readonly selectable = signal(false);
	readonly empty = signal(false);
}

@Component({
	imports: [DataTableWrapperComponent],
	template: `<lu-data-table-wrapper />`,
})
class DataTableWithoutTableHostComponent {}

@Component({
	imports: [DataTableWrapperComponent, DataTableDirective],
	template: `
		<lu-data-table-wrapper [empty]="empty()">
			<table luDataTable role="grid"></table>
		</lu-data-table-wrapper>
	`,
})
class DataTableWithRoleHostComponent {
	readonly empty = signal(false);
}

describe(DataTableWrapperComponent.name, () => {
	function render() {
		const fixture = TestBed.createComponent(DataTableHostComponent);
		fixture.detectChanges();
		const element = fixture.nativeElement as HTMLElement;
		return { fixture, element, table: element.querySelector('table')! };
	}

	it('should render the projected table inside the shadows wrapper', () => {
		const { element, table } = render();

		expect(table.parentElement?.classList).toContain('dataTableShadows');
		expect(element.querySelectorAll('table')).toHaveLength(1);
	});

	it('should keep the attributes and caption written on the table', () => {
		const { table } = render();

		expect(table.getAttribute('aria-labelledby')).toBe('title');
		expect(table.querySelector('caption')?.textContent?.trim()).toBe('Caption');
		expect(table.classList).toContain('custom');
	});

	it('should apply the options of lu-data-table-wrapper to the table', () => {
		const { table } = render();

		expect(table.classList).toContain('dataTable');
		expect(table.classList).toContain('mod-layoutFixed');
	});

	it('should mark the table as presentational when empty', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		const { fixture, table } = render();
		expect(table.hasAttribute('role')).toBe(false);

		fixture.componentInstance.empty.set(true);
		fixture.detectChanges();

		expect(table.getAttribute('role')).toBe('presentation');
		warn.mockRestore();
	});

	it('should give back the role written on the table once it is no longer empty', () => {
		const fixture = TestBed.createComponent(DataTableWithRoleHostComponent);
		fixture.detectChanges();
		const table = (fixture.nativeElement as HTMLElement).querySelector('table')!;
		expect(table.getAttribute('role')).toBe('grid');

		fixture.componentInstance.empty.set(true);
		fixture.detectChanges();
		expect(table.getAttribute('role')).toBe('presentation');

		fixture.componentInstance.empty.set(false);
		fixture.detectChanges();
		expect(table.getAttribute('role')).toBe('grid');
	});

	it('should warn when an empty table keeps its accessible name', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		const { fixture } = render();
		TestBed.tick();
		expect(warn).not.toHaveBeenCalled();

		fixture.componentInstance.empty.set(true);
		fixture.detectChanges();
		TestBed.tick();

		expect(warn).toHaveBeenCalledWith(expect.stringContaining('role="presentation"'));
		warn.mockRestore();
	});

	it('should still reach the rows inside the projected table', () => {
		const { fixture, element } = render();

		fixture.componentInstance.selectable.set(true);
		fixture.detectChanges();

		expect(element.querySelectorAll('tr.mod-selectable')).toHaveLength(2);
	});

	it('should render the pagination outside the table', () => {
		const { element } = render();

		expect(element.querySelector('.pagination')?.parentElement?.classList).toContain('dataTableWrapper-pagination');
	});

	it('should warn when no table is projected', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

		TestBed.createComponent(DataTableWithoutTableHostComponent).detectChanges();
		TestBed.tick();

		expect(warn).toHaveBeenCalledWith(expect.stringContaining('<table luDataTable>'));
		warn.mockRestore();
	});
});
