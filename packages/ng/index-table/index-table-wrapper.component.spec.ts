import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { IndexTableBodyComponent } from './index-table-body/index-table-body.component';
import { IndexTableRowCellComponent } from './index-table-cell/index-table-cell.component';
import { IndexTableRowCellHeaderComponent } from './index-table-cell-header/index-table-cell-header.component';
import { IndexTableHeadComponent } from './index-table-head/index-table-head.component';
import { IndexTableRowComponent } from './index-table-row/index-table-row.component';
import { IndexTableWrapperComponent } from './index-table-wrapper.component';
import { IndexTableDirective } from './index-table.directive';

@Component({
	imports: [IndexTableWrapperComponent, IndexTableDirective, IndexTableHeadComponent, IndexTableBodyComponent, IndexTableRowComponent, IndexTableRowCellComponent, IndexTableRowCellHeaderComponent],
	template: `
		<h2 id="title">Title</h2>
		<lu-index-table-wrapper [selectable]="selectable()" [empty]="empty()" [layoutFixed]="true">
			<table luIndexTable class="custom" aria-labelledby="title">
				<caption>
					Caption
				</caption>
				<thead luIndexTableHead>
					<tr luIndexTableRow>
						<th luIndexTableCell>Header</th>
					</tr>
				</thead>
				<tbody luIndexTableBody>
					<tr luIndexTableRow>
						<td luIndexTableCell>Cell</td>
					</tr>
				</tbody>
			</table>
			<div class="pagination" indexTablePagination>Pagination</div>
		</lu-index-table-wrapper>
	`,
})
class IndexTableHostComponent {
	readonly selectable = signal(false);
	readonly empty = signal(false);
}

@Component({
	imports: [IndexTableWrapperComponent],
	template: `<lu-index-table-wrapper />`,
})
class IndexTableWithoutTableHostComponent {}

describe(IndexTableWrapperComponent.name, () => {
	function render() {
		const fixture = TestBed.createComponent(IndexTableHostComponent);
		fixture.detectChanges();
		const element = fixture.nativeElement as HTMLElement;
		return { fixture, element, table: element.querySelector('table')! };
	}

	it('should render the projected table inside the wrapper', () => {
		const { element, table } = render();

		expect(table.parentElement?.classList).toContain('indexTableWrapper');
		expect(element.querySelectorAll('table')).toHaveLength(1);
	});

	it('should keep the attributes and caption written on the table', () => {
		const { table } = render();

		expect(table.getAttribute('aria-labelledby')).toBe('title');
		expect(table.querySelector('caption')?.textContent?.trim()).toBe('Caption');
		expect(table.classList).toContain('custom');
	});

	it('should apply the options of lu-index-table-wrapper to the table', () => {
		const { table } = render();

		expect(table.classList).toContain('indexTable');
		expect(table.classList).toContain('mod-layoutFixed');
	});

	it('should mark the table as presentational when empty', () => {
		const { fixture, table } = render();
		expect(table.hasAttribute('role')).toBe(false);

		fixture.componentInstance.empty.set(true);
		fixture.detectChanges();

		expect(table.getAttribute('role')).toBe('presentation');
	});

	it('should still reach the rows inside the projected table', () => {
		const { fixture, element } = render();

		fixture.componentInstance.selectable.set(true);
		fixture.detectChanges();

		expect(element.querySelectorAll('tr.mod-selectable')).toHaveLength(2);
	});

	it('should render the pagination outside the table', () => {
		const { element } = render();

		expect(element.querySelector('.pagination')?.parentElement?.classList).toContain('indexTableWrapper-pagination');
	});

	it('should warn when no table is projected', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

		TestBed.createComponent(IndexTableWithoutTableHostComponent).detectChanges();
		TestBed.tick();

		expect(warn).toHaveBeenCalledWith(expect.stringContaining('<table luIndexTable>'));
		warn.mockRestore();
	});
});
