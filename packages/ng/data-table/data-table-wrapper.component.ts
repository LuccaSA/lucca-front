import {
	afterNextRender,
	ChangeDetectionStrategy,
	Component,
	computed,
	contentChild,
	contentChildren,
	effect,
	ElementRef,
	forwardRef,
	inject,
	input,
	isDevMode,
	signal,
	ViewEncapsulation,
} from '@angular/core';
import { luBooleanAttribute, luNumberAttribute, ResponsiveConfig, ɵeffectWithDeps } from '@lucca-front/ng/core';
import { DataTableHeadComponent } from './data-table-head/data-table-head.component';
import { DataTableRowComponent } from './data-table-row/data-table-row.component';
import { DataTableDirective } from './data-table.directive';
import { LU_DATA_TABLE_INSTANCE } from './data-table.token';
import { DataTableVerticalAlign } from './data-table.type';

@Component({
	selector: 'lu-data-table-wrapper',
	templateUrl: './data-table-wrapper.component.html',
	styleUrl: './data-table-wrapper.component.scss',
	encapsulation: ViewEncapsulation.None,
	host: {
		class: 'dataTableWrapper',
		'[class.mod-nested]': 'this.nested()',
		'[class.mod-noOverflow]': 'this.noOverflow()',
		'(scroll)': 'scroll()',
	},
	providers: [
		{
			provide: LU_DATA_TABLE_INSTANCE,
			useExisting: forwardRef(() => DataTableWrapperComponent),
		},
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DataTableWrapperComponent {
	#elementRef = inject<ElementRef<Element>>(ElementRef);
	protected readonly table = contentChild(DataTableDirective);
	readonly tableRef = computed<ElementRef<Element> | undefined>(() => this.table()?.elementRef);

	/**
	 * @deprecated No replacement: rows without an action should not have a hover effect.
	 */
	readonly hover = input(false, { transform: luBooleanAttribute });
	/** Makes the rows selectable with checkboxes. */
	readonly selectable = input(false, { transform: luBooleanAttribute });
	/** Gives the columns a fixed width, which `inlineSize` on `th[luDataTableCell]` can set per column. */
	readonly layoutFixed = input(false, { transform: luBooleanAttribute });
	/** Adds a vertical separator between cells. */
	readonly cellBorder = input(false, { transform: luBooleanAttribute });
	/** Reduces the border radius, to nest the table inside a structure component. */
	readonly nested = input(false, { transform: luBooleanAttribute });
	/** Adds a column for the drag handles of the rows. */
	readonly drag = input(false, { transform: luBooleanAttribute });
	/** Disables horizontal scrolling: the table takes the space its whole content needs. */
	readonly noOverflow = input(false, { transform: luBooleanAttribute });
	/** Marks the table as empty: it gets `role="presentation"` and its header becomes `inert`. The empty state goes in a row of the body. Remove the `aria-label` / `aria-labelledby` of the table while it is empty: browsers ignore `role="presentation"` on a named table. */
	readonly empty = input(false, { transform: luBooleanAttribute });

	/** Applies modifiers depending on the screen size, e.g. `{ layoutFixedAtMediaMinS: true }`. */
	readonly responsive = input<ResponsiveConfig<'layoutFixed', true>>({});

	/** Aligns the content of the cells vertically. */
	readonly verticalAlign = input<DataTableVerticalAlign | null>(null);

	readonly rows = contentChildren(DataTableRowComponent, { descendants: true });
	readonly header = contentChild(DataTableHeadComponent, { descendants: true });

	readonly stickyHeader = computed(() => this.header()?.sticky());

	/** Number of columns pinned to the start. Limited to 1 with `colspan`. */
	readonly stickyColsStart = input(0, { transform: luNumberAttribute });
	/** Number of columns pinned to the end. Not compatible with `colspan`. */
	readonly stickyColsEnd = input(0, { transform: luNumberAttribute });

	readonly firstColumnVisibleAfterColsStart = signal(true);
	readonly lastColumnVisibleBeforeColsEnd = signal(false);

	readonly firstColumnVisible = signal(true);
	readonly lastColumnVisible = signal(false);

	readonly firstRowVisible = signal(true);
	readonly lastRowVisible = signal(false);

	readonly cols = computed(() => this.header()?.cols());

	readonly classMods = computed(() => {
		return {
			dataTable: true,
			['mod-stickyHeader']: this.stickyHeader(),
			['mod-hover']: this.hover(),
			['mod-cellBorder']: this.cellBorder(),
			['mod-verticalAlignTop']: this.verticalAlign() === 'top',
			['mod-verticalAlignMiddle']: this.verticalAlign() === 'middle',
			['mod-verticalAlignBottom']: this.verticalAlign() === 'bottom',
			['mod-columnsOverflow']: this.stickyColsStart() || this.stickyColsEnd(),
			['is-firstColumnVisible']: this.stickyColsStart() || this.firstColumnVisible(),
			['is-lastColumnVisible']: this.stickyColsEnd() || this.lastColumnVisible(),
			['is-firstColumnVisibleAfterColsStart']: this.firstColumnVisibleAfterColsStart(),
			['is-lastColumnVisibleBeforeColsEnd']: this.lastColumnVisibleBeforeColsEnd(),
			['is-firstRowVisible']: this.firstRowVisible(),
			['is-lastRowVisible']: this.lastRowVisible(),
			['mod-layoutFixed']: this.layoutFixed(),
			...Object.entries(this.responsive()).reduce((acc, [key, value]) => {
				return {
					...acc,
					[`mod-${key}`]: value,
				};
			}, {}),
		};
	});

	scroll() {
		this.header()?.isFirstVisible.set(this.#elementRef.nativeElement.scrollTop === 0);

		this.firstRowVisible.set(this.#elementRef.nativeElement.scrollTop === 0);
		this.lastRowVisible.set(this.#elementRef.nativeElement.scrollTop >= this.#elementRef.nativeElement.scrollHeight - this.#elementRef.nativeElement.clientHeight);

		this.firstColumnVisibleAfterColsStart.set(this.#elementRef.nativeElement.scrollLeft === 0);
		this.lastColumnVisibleBeforeColsEnd.set(this.#elementRef.nativeElement.scrollLeft >= this.#elementRef.nativeElement.scrollWidth - this.#elementRef.nativeElement.clientWidth);

		this.firstColumnVisible.set(this.#elementRef.nativeElement.scrollLeft === 0);
		this.lastColumnVisible.set(this.#elementRef.nativeElement.scrollLeft >= this.#elementRef.nativeElement.scrollWidth - this.#elementRef.nativeElement.clientWidth);
	}

	constructor() {
		ɵeffectWithDeps([this.rows], () => this.scroll());

		effect((onCleanup) => {
			const tableElement = this.tableRef()?.nativeElement;
			if (tableElement) {
				const observer = new ResizeObserver(() => this.scroll());
				observer.observe(tableElement);
				onCleanup(() => observer.disconnect());
			}
		});

		afterNextRender(() => {
			this.scroll();
			if (isDevMode() && !this.table()) {
				console.warn('[lu-data-table-wrapper] No <table luDataTable> found: write the table yourself inside lu-data-table-wrapper (`ng update @lucca-front/ng` migrates the former markup).');
			}
		});
	}
}
