import { booleanAttribute, computed, DestroyRef, Directive, ElementRef, inject, input, OnInit, output, signal, WritableSignal } from '@angular/core';
import { isRenderedByAngular } from '../define-element';
import { ELEMENT_PAGE_CONTENT } from '../element-component';

export type TableSort = 'none' | 'ascending' | 'descending';
export type TableAlign = 'start' | 'center' | 'end';

export interface TableCell {
	element: HTMLTableCellElement;
	header: boolean;
	nodes: readonly Node[];
	align: TableAlign | null;
	sort: TableSort | null;
	editable: boolean;
	actions: boolean;
	fixedWidth: string | null;
	inlineSize: string | null;
	sortWithEllipsis: boolean;
	selectable: boolean;
	hiddenLabel: boolean;
	allowTextSelection: boolean;
	tfoot: boolean;
}

export interface TableRow {
	element: HTMLTableRowElement;
	cells: readonly TableCell[];
	selectedLabel: string | null;
	disabled: boolean;
	mixed: boolean;
	stack: number;
}

export interface TableSection {
	element: HTMLTableSectionElement;
	kind: 'head' | 'body' | 'foot';
	rows: readonly TableRow[];
	sticky: boolean;
	group: string | null;
	groupNodes: readonly Node[];
	groupButtonAlt: string | null;
	expanded: WritableSignal<boolean>;
}

export interface PageTable {
	element: HTMLTableElement;
	caption: { element: HTMLElement; nodes: readonly Node[] } | null;
	sections: readonly TableSection[];
	selection: WritableSignal<ReadonlySet<TableRow>>;
	sorts: WritableSignal<ReadonlyMap<TableCell, TableSort>>;
}

/**
 * Attributes read as inputs: not copied to the rendered elements, where the components set what they stand for.
 */
const INPUT_ATTRIBUTES = new Set([
	'align',
	'sort',
	'editable',
	'actions',
	'fixed-width',
	'inline-size',
	'sort-with-ellipsis',
	'selectable',
	'hidden-label',
	'allow-text-selection',
	'tfoot',
	'selected-label',
	'selected',
	'disabled',
	'mixed',
	'stack',
	'sticky',
	'group',
	'group-button-alt',
	'expanded',
]);

const flag = (element: Element, name: string) => booleanAttribute(element.getAttribute(name));

const SORTS: readonly string[] = ['none', 'ascending', 'descending'];
const ALIGNS: readonly string[] = ['start', 'center', 'end'];
const oneOf = <T extends string>(values: readonly string[], value: string | null) => (value !== null && values.includes(value) ? (value as T) : null);

function readCell(element: HTMLTableCellElement): TableCell {
	// `luIndexTableAction` only adds its classes: the link or button covers the row
	element.querySelectorAll('[luIndexTableAction]').forEach((action) => {
		action.classList.add('indexTable-body-row-cell-link');
		if (action instanceof HTMLInputElement) {
			action.classList.add('pr-u-mask');
		}
	});
	return {
		element,
		header: element.localName === 'th',
		nodes: [...element.childNodes],
		align: oneOf<TableAlign>(ALIGNS, element.getAttribute('align')),
		sort: oneOf<TableSort>(SORTS, element.getAttribute('sort')),
		editable: flag(element, 'editable'),
		actions: flag(element, 'actions'),
		fixedWidth: element.getAttribute('fixed-width'),
		inlineSize: element.getAttribute('inline-size'),
		sortWithEllipsis: flag(element, 'sort-with-ellipsis'),
		selectable: flag(element, 'selectable'),
		hiddenLabel: flag(element, 'hidden-label'),
		allowTextSelection: flag(element, 'allow-text-selection'),
		tfoot: flag(element, 'tfoot'),
	};
}

function readRow(element: HTMLTableRowElement): TableRow {
	return {
		element,
		cells: [...element.cells].map(readCell),
		selectedLabel: element.getAttribute('selected-label'),
		disabled: flag(element, 'disabled'),
		mixed: flag(element, 'mixed'),
		stack: Number(element.getAttribute('stack') ?? 1),
	};
}

function readSection(element: HTMLTableSectionElement): TableSection {
	const template = [...element.children].find((child) => child instanceof HTMLTemplateElement);
	return {
		element,
		kind: element.localName === 'thead' ? 'head' : element.localName === 'tfoot' ? 'foot' : 'body',
		rows: [...element.rows].map(readRow),
		sticky: flag(element, 'sticky'),
		group: element.getAttribute('group'),
		// Imported rather than cloned: the custom elements of the group heading are upgraded
		groupNodes: template ? [...document.importNode(template.content, true).childNodes] : [],
		groupButtonAlt: element.getAttribute('group-button-alt'),
		expanded: signal(flag(element, 'expanded')),
	};
}

function readTable(element: HTMLTableElement): PageTable {
	const sections = [...element.children].filter((child) => child instanceof HTMLTableSectionElement).map(readSection);
	const rows = sections.filter(({ kind }) => kind === 'body').flatMap(({ rows }) => rows);
	const cells = sections.flatMap(({ rows }) => rows.flatMap(({ cells }) => cells));
	return {
		element,
		caption: element.caption && { element: element.caption, nodes: [...element.caption.childNodes] },
		sections,
		selection: signal(new Set(rows.filter(({ element }) => flag(element, 'selected')))),
		sorts: signal(new Map(cells.filter(({ sort }) => sort !== null).map((cell) => [cell, cell.sort!]))),
	};
}

// Table of each host, kept when Angular Elements recreates its component (the element is moved, or removed then added)
const hostTables = new WeakMap<HTMLElement, { table: PageTable | null; pagination: readonly Node[] }>();

// Rendered element of each page element, given to the page in the events
const renderedElements = new WeakMap<HTMLElement, HTMLElement>();

/**
 * Copies the attributes of a page element to the element rendering it (`id`, `class`, `colspan`, `aria-*`…), except the
 * ones read as inputs.
 */
@Directive({
	selector: '[luWebComponentsPageAttributes]',
})
export class PageAttributesDirective implements OnInit {
	readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	readonly source = input.required<HTMLElement>({ alias: 'luWebComponentsPageAttributes' });

	ngOnInit(): void {
		copyAttributes(this.source(), this.#host);
		renderedElements.set(this.source(), this.#host);
	}
}

export function copyAttributes(source: HTMLElement, target: HTMLElement): void {
	for (const { name, value } of source.attributes) {
		if (name === 'class') {
			target.classList.add(...source.classList);
		} else if (name === 'style') {
			target.style.cssText += `;${value}`;
		} else if (!INPUT_ATTRIBUTES.has(name)) {
			target.setAttribute(name, value);
		}
	}
}

const rendered = <T extends HTMLElement>(element: T) => (renderedElements.get(element) as T | undefined) ?? element;

export interface TableSortEvent {
	/** Rendered header cell, with the attributes the page gave it */
	column: HTMLTableCellElement;
	sort: TableSort;
}

export interface TableExpandedEvent {
	/** Rendered `tbody`, with the attributes the page gave it */
	body: HTMLTableSectionElement;
	expanded: boolean;
}

/**
 * `lu-data-table` and `lu-index-table` find their rows and cells with content queries, which do not see page elements,
 * and the HTML parser drops table rows written outside a `<table>`: the page writes a `<table>` in the element, which
 * renders its sections, rows and cells with the components, the page attributes and the cell contents.
 * A `<table>` the page appends later replaces it.
 */
@Directive()
export abstract class PageTableElement {
	readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	protected readonly table = signal<PageTable | null>(null);
	protected readonly pagination = signal<readonly Node[]>([]);

	// In a list, rendered again when replaced: the elements rendering them, the table component included, are not reused
	protected readonly tables = computed(() => {
		const table = this.table();
		return table ? [table] : [];
	});
	protected readonly paginations = computed(() => (this.pagination().length ? [this.pagination()] : []));

	/**
	 * Emits when a row is checked or unchecked, the header row checking them all: the rendered body rows selected
	 */
	readonly selectionChange = output<HTMLTableRowElement[]>();

	/**
	 * Emits when a column is sorted, the other sorted columns going back to `none`
	 */
	readonly sortChange = output<TableSortEvent>();

	/**
	 * Emits when a group of rows is expanded or collapsed
	 */
	readonly expandedChange = output<TableExpandedEvent>();

	readonly #selectableRows = computed(() =>
		(this.table()?.sections ?? [])
			.filter(({ kind }) => kind === 'body')
			.flatMap(({ rows }) => rows)
			.filter(({ selectedLabel, disabled }) => selectedLabel !== null && !disabled),
	);

	protected readonly allSelected = computed(() => {
		const rows = this.#selectableRows();
		const selection = this.table()?.selection();
		return rows.length > 0 && rows.every((row) => selection?.has(row));
	});

	protected readonly someSelected = computed(() => !this.allSelected() && this.#selectableRows().some((row) => this.table()?.selection().has(row)));

	/**
	 * @param paginationAttribute Attribute of the pagination the page writes next to the table
	 */
	constructor(paginationAttribute: string) {
		const isPageNode = (node: Node) => !(node instanceof HTMLElement && isRenderedByAngular(node));
		const isTable = (node: Node): node is HTMLTableElement => node instanceof HTMLTableElement && isPageNode(node);
		const isPagination = (node: Node) => node instanceof Element && node.hasAttribute(paginationAttribute) && isPageNode(node);

		const cached = hostTables.get(this.#host);
		if (cached) {
			this.table.set(cached.table);
			this.pagination.set(cached.pagination);
		} else {
			const content = inject(ELEMENT_PAGE_CONTENT);
			const table = content.filter(isTable).at(-1);
			this.table.set(table ? readTable(table) : null);
			this.pagination.set(content.filter(isPagination));
		}

		const observer = new MutationObserver((mutations) => {
			// Still in the host once the mutations are delivered: not removed or moved elsewhere since
			const added = [...new Set(mutations.flatMap(({ addedNodes }) => [...addedNodes]))].filter((node) => node.parentNode === this.#host);
			const table = added.filter(isTable).at(-1);
			if (table) {
				table.remove();
				this.table.set(readTable(table));
			}
			const pagination = added.filter(isPagination);
			if (pagination.length) {
				pagination.forEach((node) => node.parentNode?.removeChild(node));
				this.pagination.update((nodes) => [...nodes, ...pagination]);
			}
		});
		observer.observe(this.#host, { childList: true });
		inject(DestroyRef).onDestroy(() => {
			observer.disconnect();
			hostTables.set(this.#host, { table: this.table(), pagination: this.pagination() });
		});
	}

	/**
	 * Gives the rendered `<table>` the attributes of the page one (`aria-label`, `id`…).
	 */
	protected copyTableAttributes(rendered: HTMLElement | undefined): void {
		const table = this.table();
		if (rendered && table) {
			copyAttributes(table.element, rendered);
		}
	}

	protected isSelected(row: TableRow): boolean {
		return this.table()?.selection().has(row) ?? false;
	}

	protected select(row: TableRow, selected: boolean): void {
		this.table()?.selection.update((selection) => {
			const next = new Set(selection);
			if (selected) {
				next.add(row);
			} else {
				next.delete(row);
			}
			return next;
		});
		this.#emitSelection();
	}

	protected selectAll(selected: boolean): void {
		this.table()?.selection.update((selection) => {
			const next = new Set(selection);
			this.#selectableRows().forEach((row) => (selected ? next.add(row) : next.delete(row)));
			return next;
		});
		this.#emitSelection();
	}

	#emitSelection(): void {
		const table = this.table();
		const selection = table?.selection() ?? new Set();
		const rows = (table?.sections ?? []).filter(({ kind }) => kind === 'body').flatMap(({ rows }) => rows);
		this.selectionChange.emit(rows.filter((row) => selection.has(row)).map(({ element }) => rendered(element)));
	}

	protected sortOf(cell: TableCell): TableSort | null {
		return this.table()?.sorts().get(cell) ?? null;
	}

	protected sortBy(cell: TableCell, sort: TableSort): void {
		this.table()?.sorts.update((sorts) => new Map([...sorts.keys()].map((other) => [other, other === cell ? sort : 'none'])));
		this.sortChange.emit({ column: rendered(cell.element), sort });
	}

	protected expand(section: TableSection, expanded: boolean): void {
		section.expanded.set(expanded);
		this.expandedChange.emit({ body: rendered(section.element), expanded });
	}
}
