import { CdkDrag, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { afterNextRender, booleanAttribute, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, Injector, input, model, output, signal, WritableSignal } from '@angular/core';
import { LuccaIcon } from '@lucca-front/icons';
import { luBooleanAttribute, luNullableNumberAttribute } from '@lucca-front/ng/core';
import { ReorderDirective, ReorderEvent, ReorderItemLabelDirective } from '@lucca-front/ng/reorder';
import { SegmentedControlTabsComponent, SegmentedControlTabsPanelComponent, SegmentedControlTabsPanelLabelDirective } from '@lucca-front/ng/segmented-control-tabs';
import { SortableListComponent, SortableListItemComponent } from '@lucca-front/ng/sortable-list';
import { PortalContent } from '@lucca-front/ng/core';
import { VerticalNavigationComponent, VerticalNavigationGroupComponent } from '@lucca-front/ng/vertical-navigation';
import { isRenderedByAngular } from './define-element';
import { NodesDirective } from './dialog';
import { ELEMENT_PAGE_CONTENT } from './element-component';

// Items of each host, kept when Angular Elements recreates its component (the element is moved, or removed then added)
const hostItems = new WeakMap<HTMLElement, readonly HTMLElement[]>();

/**
 * The child elements named `localName` the page wrote in the host, then the ones it appends to it later: a component
 * finds them with a content query, which does not see page elements, so a wrapper renders them in its own template.
 * They are taken out of the page, which reads their attributes once.
 */
function injectPageItems(localName: string): WritableSignal<readonly HTMLElement[]> {
	const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	const isItem = (node: Node): node is HTMLElement => node instanceof HTMLElement && node.localName === localName && !isRenderedByAngular(node);
	const items = signal(hostItems.get(host) ?? inject(ELEMENT_PAGE_CONTENT).filter(isItem));
	const observer = new MutationObserver((mutations) => {
		// Still in the host once the mutations are delivered: not removed or moved elsewhere since
		const added = [...new Set(mutations.flatMap(({ addedNodes }) => [...addedNodes]))].filter((node) => isItem(node) && node.parentNode === host) as HTMLElement[];
		if (added.length) {
			added.forEach((item) => item.remove());
			items.update((list) => [...list, ...added]);
		}
	});
	observer.observe(host, { childList: true });
	inject(DestroyRef).onDestroy(() => {
		observer.disconnect();
		hostItems.set(host, items());
	});
	return items;
}

const flag = (element: Element, name: string) => booleanAttribute(element.getAttribute(name));

/**
 * `read`, called once per page item, for all the components rendering it: its content is moved into the template once
 * rendered.
 */
function readOnce<T>(read: (element: HTMLElement) => T): (element: HTMLElement) => T {
	const values = new WeakMap<HTMLElement, T>();
	return (element) => {
		if (!values.has(element)) {
			values.set(element, read(element));
		}
		return values.get(element)!;
	};
}

interface TabsPanel {
	element: HTMLElement;
	value: string;
	label: string | undefined;
	icon: LuccaIcon | undefined;
	numericBadge: `${number}` | null;
	hiddenLabel: boolean;
	labelNodes: readonly Node[];
	content: readonly Node[];
}

const readPanel = readOnce((element): TabsPanel => {
	const labelNodes = [...element.childNodes].filter((node) => node instanceof Element && node.hasAttribute('luSegmentedControlTabsPanelLabel'));
	return {
		element,
		value: element.getAttribute('value') ?? '',
		label: element.getAttribute('label') ?? undefined,
		icon: (element.getAttribute('icon') as LuccaIcon | null) ?? undefined,
		numericBadge: element.getAttribute('numeric-badge') as `${number}` | null,
		hiddenLabel: flag(element, 'hidden-label'),
		labelNodes,
		content: [...element.childNodes].filter((node) => !labelNodes.includes(node)),
	};
});

/**
 * `lu-segmented-control-tabs` finds its panels with a content query: renders the `lu-segmented-control-tabs-panel`
 * elements of the page in its own template, with their content and their `luSegmentedControlTabsPanelLabel` element.
 */
@Component({
	selector: 'lu-web-components-segmented-control-tabs',
	imports: [NodesDirective, SegmentedControlTabsComponent, SegmentedControlTabsPanelComponent, SegmentedControlTabsPanelLabelDirective],
	template: `
		@if (panels().length) {
			<lu-segmented-control-tabs [small]="small()" [vertical]="vertical()" [ariaLabel]="ariaLabel()" [(active)]="active">
				@for (panel of panels(); track panel.element) {
					<lu-segmented-control-tabs-panel [value]="panel.value" [label]="panel.label" [icon]="panel.icon" [numericBadge]="panel.numericBadge" [hiddenLabel]="panel.hiddenLabel">
						@if (panel.labelNodes.length) {
							<span luSegmentedControlTabsPanelLabel [luWebComponentsNodes]="panel.labelNodes"></span>
						}
						<div [luWebComponentsNodes]="panel.content"></div>
					</lu-segmented-control-tabs-panel>
				}
			</lu-segmented-control-tabs>
		}
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
})
export class SegmentedControlTabsElementComponent {
	readonly #panelElements = injectPageItems('lu-segmented-control-tabs-panel');

	protected readonly panels = computed(() => this.#panelElements().map(readPanel));

	/**
	 * Applies small size to segmented control tabs
	 */
	readonly small = input(false, { transform: luBooleanAttribute });

	/**
	 * Display segmented control tabs vertically
	 */
	readonly vertical = input(false, { transform: luBooleanAttribute });

	/**
	 * Accessible name for the tablist, exposed to assistive technologies
	 */
	readonly ariaLabel = input<string | null>(null);

	/**
	 * `value` of the active panel, the first one by default
	 */
	readonly active = model<string | null>(null);
}

interface SortableItem {
	element: HTMLElement;
	label: string;
	helperMessage: string | undefined;
	clickable: boolean;
	unclearable: boolean;
	drag: boolean;
	small: boolean;
}

const readItem = readOnce((element): SortableItem => ({
	element,
	label: element.getAttribute('label') ?? '',
	helperMessage: element.getAttribute('helper-message') ?? undefined,
	clickable: flag(element, 'clickable'),
	unclearable: flag(element, 'unclearable'),
	drag: flag(element, 'drag'),
	small: flag(element, 'small'),
}));

/**
 * Item of the page moved or deleted, with its index in the list.
 */
export interface SortableListItemEvent {
	item: HTMLElement;
	index: number;
}

/**
 * `lu-sortable-list` only renders the items its content query finds: renders the `lu-sortable-list-item` elements of
 * the page in its own template. Dragging an item, or moving it with its handle, reorders the list; clearing an item
 * removes it.
 */
@Component({
	selector: 'lu-web-components-sortable-list',
	imports: [CdkDrag, CdkDropList, ReorderDirective, ReorderItemLabelDirective, SortableListComponent, SortableListItemComponent],
	template: `
		<lu-sortable-list [small]="small()" cdkDropList luReorder (luReorder)="move($event)">
			@for (item of items(); track item.element; let index = $index) {
				<lu-sortable-list-item
					[label]="item.label"
					[helperMessage]="item.helperMessage"
					[clickable]="item.clickable"
					[unclearable]="item.unclearable"
					[drag]="item.drag"
					[small]="item.small"
					cdkDrag
					[cdkDragDisabled]="!item.drag"
					[luReorderItemLabel]="item.label"
					(delete)="remove(index)"
				/>
			}
		</lu-sortable-list>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
})
export class SortableListElementComponent {
	readonly #itemElements = injectPageItems('lu-sortable-list-item');

	protected readonly items = computed(() => this.#itemElements().map(readItem));

	/**
	 * Applies small size to sortable list
	 */
	readonly small = input(false, { transform: luBooleanAttribute });

	/**
	 * Emits when an item is moved, once the list is reordered: the page item, at its new index
	 */
	readonly luReorder = output<SortableListItemEvent & { previousIndex: number }>();

	/**
	 * Emits when an item is cleared, once removed from the list: the page item, at its former index
	 */
	readonly delete = output<SortableListItemEvent>();

	protected move({ previousIndex, currentIndex }: ReorderEvent): void {
		const elements = [...this.#itemElements()];
		moveItemInArray(elements, previousIndex, currentIndex);
		this.#itemElements.set(elements);
		this.luReorder.emit({ item: elements[currentIndex], index: currentIndex, previousIndex });
	}

	protected remove(index: number): void {
		const item = this.#itemElements()[index];
		// Cleared with the keyboard: the focused control goes with its row
		const hadFocus = this.#rows()[index]?.contains(document.activeElement) ?? false;
		this.#itemElements.update((elements) => elements.filter((element) => element !== item));
		this.delete.emit({ item, index });
		if (hadFocus) {
			afterNextRender(() => this.#focusNear(index), { injector: this.#injector });
		}
	}

	readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	readonly #injector = inject(Injector);

	#rows(): HTMLElement[] {
		return [...this.#host.querySelectorAll<HTMLElement>('lu-sortable-list-item')];
	}

	/**
	 * Focuses the clear button of the row now at `index`, or else of the last row, or else the list: the handle of a lone
	 * item gets disabled.
	 */
	#focusNear(index: number): void {
		const rows = this.#rows();
		const clear = rows[Math.min(index, rows.length - 1)]?.querySelector<HTMLElement>('.sortableList-clear');
		if (clear) {
			clear.focus();
		} else {
			const list = this.#host.querySelector<HTMLElement>('.sortableList');
			list?.setAttribute('tabindex', '-1');
			list?.focus();
		}
	}
}

/**
 * `lu-vertical-navigation` hides the icons when its content queries find no group or no link with one, and they do not
 * see the page elements: tells it from the icons the groups and links render, whether given as attributes or properties.
 */
@Component({
	selector: 'lu-web-components-vertical-navigation',
	imports: [VerticalNavigationComponent],
	template: `
		<lu-vertical-navigation [heading]="heading()" [headingLevel]="headingLevel()" [class.mod-iconless]="iconless()">
			<ng-content />
		</lu-vertical-navigation>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
})
export class VerticalNavigationElementComponent {
	readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	// Same rule as the component: icons are shown when a group and a link have one
	protected readonly iconless = signal(true);

	/**
	 * Changes the heading title displayed by the vertical navigation
	 */
	readonly heading = input<string | null>(null);

	/**
	 * Aria level of the heading title. Defaults to 3.
	 */
	readonly headingLevel = input(null, { transform: luNullableNumberAttribute<1 | 2 | 3 | 4 | 5 | 6> });

	constructor() {
		const update = () => this.iconless.set(!this.#host.querySelector(GROUP_ICON) || !this.#host.querySelector(LINK_ICON));
		// Groups and links render their icon once created, and again when the page changes it
		const observer = new MutationObserver(update);
		observer.observe(this.#host, { childList: true, subtree: true });
		inject(DestroyRef).onDestroy(() => observer.disconnect());
		update();
	}
}

// The icon of a group's button, of a link
const GROUP_ICON = 'lu-vertical-navigation-group > button > .verticalNavigation-list-item-link-icon';
const LINK_ICON = '[luVerticalNavigationLink] > .verticalNavigation-list-item-link-icon';

/**
 * `lu-vertical-navigation-group` takes `expanded` as a model, which has no transform: turns the attribute into a boolean.
 */
@Component({
	selector: 'lu-web-components-vertical-navigation-group',
	imports: [VerticalNavigationGroupComponent],
	template: `
		<lu-vertical-navigation-group [label]="label()" [icon]="icon()" [disabled]="disabled()" [expanded]="isExpanded()" (expandedChange)="expanded.set($event)">
			<ng-content />
		</lu-vertical-navigation-group>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
})
export class VerticalNavigationGroupElementComponent {
	/**
	 * Changes the text displayed by the vertical navigation group
	 */
	readonly label = input.required<PortalContent>();

	/**
	 * Adds an icon to the vertical navigation group
	 */
	readonly icon = input<LuccaIcon | null>(null);

	/**
	 * Disabled the vertical navigation group
	 */
	readonly disabled = input(false, { transform: luBooleanAttribute });

	/**
	 * Whether the group is expanded, as it is by default. Set by the page, as an attribute or a property, and by the
	 * group's button, which emits `expandedChange`.
	 */
	readonly expanded = model<boolean | 'true' | 'false' | ''>(true);

	// A model has no transform: the attribute is a string
	protected readonly isExpanded = computed(() => booleanAttribute(this.expanded()));
}
