import { NgTemplateOutlet } from '@angular/common';
import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	contentChild,
	ElementRef,
	inject,
	Injector,
	input,
	model,
	OnInit,
	output,
	TemplateRef,
	Type,
	untracked,
	viewChild,
} from '@angular/core';
import { intlInputOptions, IntlParamsPipe, isNil, luBooleanAttribute, luOptionalNumberAttribute, PortalDirective, ɵeffectWithDeps } from '@lucca-front/ng/core';
import { OptionComponent as ListboxOptionComponent, Treeitem } from '@lucca-front/ng/listbox';
import { IconComponent } from '@lucca-front/ng/icon';
import { NumericBadgeComponent } from '@lucca-front/ng/numeric-badge';
import { LuTooltipTriggerDirective } from '@lucca-front/ng/tooltip';
import { asyncScheduler, observeOn } from 'rxjs';
import { CoreSelectPanelInstance, SELECT_PANEL_INSTANCE } from '../panel/panel.instance';
import { GroupTemplateLocation, scrollIntoViewOnceReady } from '../panel/panel.utils';
import { CoreSelectPanelElement } from '../panel/selectable-item';
import { LuOptionContext, LuOptionGrouping, SELECT_ID } from '../select.model';
import { LuOptionGroupPipe } from './group.pipe';
import { LuOptionOutletDirective } from './option-outlet.directive';
import { LU_OPTION_CONTEXT } from './option.token';
import { LU_OPTION_TRANSLATIONS } from './option.translate';

@Component({
	selector: 'lu-select-option',
	templateUrl: './option.component.html',
	styleUrl: './option.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [LuOptionOutletDirective, PortalDirective, LuOptionGroupPipe, LuTooltipTriggerDirective, NgTemplateOutlet, ListboxOptionComponent, IconComponent, NumericBadgeComponent, IntlParamsPipe],
	host: {
		class: 'selectOption',
	},
})
export class LuOptionComponent<T> implements OnInit {
	readonly #panelRef = inject<CoreSelectPanelInstance<T>>(SELECT_PANEL_INSTANCE);
	protected selectableItem = inject(CoreSelectPanelElement);
	readonly intl = input(...intlInputOptions(LU_OPTION_TRANSLATIONS));

	readonly optionTpl = input<TemplateRef<LuOptionContext<T>> | Type<unknown>>();

	readonly option = input<T>();

	readonly grouping = input<LuOptionGrouping<T, unknown>>();

	readonly hasChildren = input(false, { transform: luBooleanAttribute });

	/** Folds the projected `[treeitem]` children behind a chevron. See `lu-listbox-option`. */
	readonly collapsable = input(false, { transform: luBooleanAttribute });

	/** Whether the folded children are shown. The chevron of the listbox option toggles it. */
	readonly expanded = model(false);

	/** Selected rows held under this one, shown as a badge on the row when above zero. */
	readonly selectedDescendantCount = input(0);

	/**
	 * Position of this row among its siblings in a tree, from 1. Set, the row also exposes its
	 * depth and sibling count: a tree loaded page by page or unfolded on demand is not wholly in
	 * the DOM, so assistive technologies cannot work them out from the nesting alone.
	 */
	readonly treeitemPosition = input<number | null>(null);

	/** Number of siblings of this row in a tree, itself included. Read with `treeitemPosition`. */
	readonly treeitemSetSize = input<number | null>(null);

	readonly onlyParent = output<void>();

	readonly onlyChildren = output<void>();

	readonly groupIndex = input(undefined, { transform: luOptionalNumberAttribute });

	public readonly optionIndex = input.required({ transform: (value: string | number) => `${value}` });

	readonly scrollIntoViewOptions = input<ScrollIntoViewOptions>({});

	readonly groupTemplateLocation = input<GroupTemplateLocation>();

	/**
	 * Present only when the consumer projects nested `[treeitem]` content (tree selects).
	 * Detected here — and not on the inner `lu-listbox-option` — because Angular content
	 * queries do not traverse the `ng-content` re-projection boundary.
	 */
	readonly treeitemContent = contentChild(Treeitem);

	readonly #parentOption = inject<LuOptionComponent<T>>(LuOptionComponent, { skipSelf: true, optional: true });

	/**
	 * Depth this option sits at, handed to the listbox option that wraps the projected
	 * `[treeitem]` children: option indentation is absolute, so the stylesheet cannot work out a
	 * depth it has no rule for, and every level below its deepest one would share an indentation.
	 */
	readonly level: number = (this.#parentOption?.level ?? 0) + 1;

	readonly optionContext = viewChild(LU_OPTION_CONTEXT);

	private cdr = inject(ChangeDetectorRef);
	readonly #injector = inject(Injector);

	get id(): string {
		const groupPart = this.groupIndex() === undefined ? `` : `-group-${this.groupIndex()}`;

		return `lu-select-${this.selectId}${groupPart}-option-${this.optionIndex()}`;
	}

	protected elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
	protected selectId = inject(SELECT_ID);

	/**
	 * What the highlight scrolls into view. A tree row holds its children inside its host, so the host
	 * can be taller than the panel: already in view through its children, it would not scroll, leaving
	 * the row itself out of sight — climbing back to a parent with ArrowLeft did exactly that.
	 */
	#scrollTarget(): HTMLElement {
		const host = this.elementRef.nativeElement;
		return (this.treeitemContent() && host.querySelector<HTMLElement>(':scope > .listboxOption > .listboxOption-content')) || host;
	}

	constructor() {
		ɵeffectWithDeps([this.selectableItem.isHighlighted], (isHighlighted, onCleanup) => {
			if (isHighlighted && !untracked(this.#panelRef.pointerNavigation)) {
				// Wait for the panel layout to settle (opening animation) before scrolling,
				// otherwise the browser computes a bogus scroll position.
				onCleanup(scrollIntoViewOnceReady(this.#scrollTarget(), this.#injector, () => this.scrollIntoViewOptions()));
			}
		});

		ɵeffectWithDeps([this.optionContext], (optionContext, onCleanup) => {
			if (isNil(optionContext)) {
				return;
			}

			const subscription = optionContext.isDisabled$.pipe(observeOn(asyncScheduler)).subscribe((isDisabled) => {
				this.selectableItem.disabled = isDisabled;
				this.cdr.markForCheck();
			});
			onCleanup(() => subscription.unsubscribe());
		});
	}

	ngOnInit(): void {
		this.selectableItem.id.set(this.id);
	}

	selectOption($event: Event): void {
		if (this.selectableItem.disabled) {
			$event.stopPropagation();
		}
	}
}
