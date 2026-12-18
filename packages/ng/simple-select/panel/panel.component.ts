import { NgTemplateOutlet } from '@angular/common';
import { AfterViewInit, ChangeDetectionStrategy, Component, computed, ElementRef, forwardRef, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { isNotNil, PortalDirective } from '@lucca-front/ng/core';
import {
	CoreSelectKeyManager,
	CoreSelectPanelInstance,
	LuSelectPanelLayoutComponent,
	LuSelectPanelRef,
	SELECT_ID,
	SELECT_PANEL_INSTANCE,
	TreeDisplayPipe,
	ɵCoreSelectPanelElement,
	ɵfillScrollViewport,
	ɵgetGroupTemplateLocation,
	ɵinjectPointerNavigation,
	ɵLuOptionComponent,
	ɵLuOptionGroupPipe,
	ɵLU_UNGROUPED_OPTIONS,
} from '@lucca-front/ng/core-select';
import { DialogComponent, DialogContentComponent, DialogHeaderComponent } from '@lucca-front/ng/dialog';
import { IconComponent } from '@lucca-front/ng/icon';
import { ListboxComponent, ListboxState, OptionComponent as ListboxOptionComponent } from '@lucca-front/ng/listbox';
import { TreeBranchComponent } from '@lucca-front/ng/tree-select';
import { EMPTY } from 'rxjs';
import { map } from 'rxjs/operators';
import { LuSimpleSelectInputComponent } from '../input/select-input.component';
import { SIMPLE_SELECT_INPUT } from '../select.model';
import { LuIsOptionSelectedPipe } from './option-selected.pipe';

@Component({
	selector: 'lu-select-panel',
	templateUrl: './panel.component.html',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'selectPanel',
		'[class.mod-noSearch]': '!searchable',
		'[class.colorPanel]': 'colorPanel()',
		'[class.is-pointerNavigation]': 'pointerNavigation()',
	},
	imports: [
		LuSelectPanelLayoutComponent,
		DialogComponent,
		DialogHeaderComponent,
		DialogContentComponent,
		FormsModule,
		NgTemplateOutlet,
		ɵLuOptionGroupPipe,
		ɵLuOptionComponent,
		LuIsOptionSelectedPipe,
		PortalDirective,
		ɵCoreSelectPanelElement,
		ListboxComponent,
		ListboxOptionComponent,
		IconComponent,
		TreeBranchComponent,
		TreeDisplayPipe,
	],
	providers: [
		CoreSelectKeyManager,
		{
			provide: SELECT_PANEL_INSTANCE,
			useExisting: forwardRef(() => LuSelectPanelComponent),
		},
	],
})
export class LuSelectPanelComponent<T> implements AfterViewInit, CoreSelectPanelInstance<T> {
	public selectInput = inject<LuSimpleSelectInputComponent<T>>(SIMPLE_SELECT_INPUT);
	public panelRef = inject<LuSelectPanelRef<T, T>>(LuSelectPanelRef);
	public selectId = inject(SELECT_ID);
	public intl = this.selectInput.intl;

	readonly dataSourceOptions = this.selectInput.dataSourceOptions;
	readonly grouping = this.selectInput.groupingSignal;
	protected readonly ungroupedOptions = ɵLU_UNGROUPED_OPTIONS;
	treeGenerator = this.selectInput.treeGenerator;
	readonly loading = this.selectInput.loading;
	searchable = this.selectInput.searchable;
	readonly optionComparer = this.selectInput.optionComparer;
	readonly optionKey = this.selectInput.optionKey;
	colorPanel = this.selectInput.colorPicker;

	// `undefined` despite the select's own type when the control was written with no value,
	// and the key manager forwards it to the public option comparer, which only accepts options
	initialValue: T | null | undefined = this.selectInput.value;
	readonly optionTpl = this.selectInput.optionTpl;

	readonly options = signal<ɵCoreSelectPanelElement<T>[]>([]);
	readonly pointerNavigation = ɵinjectPointerNavigation(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement);

	public readonly keyManager = inject<CoreSelectKeyManager<T>>(CoreSelectKeyManager);

	public readonly selected = computed(() => this.selectInput.valueSignal());

	// Kept free of nil so it doesn't widen `TreeBranchComponent`'s generic, which would in turn
	// make its `toggleOne` output nullable and force a guard on `emitValue` — and so the public
	// option comparer, which only accepts options, never receives an empty value.
	protected readonly selectedOptions = computed(() => {
		const selected = this.selected();
		return isNotNil(selected) ? [selected] : [];
	});

	readonly hasGrouping = computed(() => !!this.grouping());
	public readonly clue = toSignal(this.selectInput.clue$.pipe(map((clue) => clue ?? '')), { initialValue: '' });
	public shouldDisplayAddOption = this.selectInput.shouldDisplayAddOption;
	public groupTemplateLocation = ɵgetGroupTemplateLocation(this.hasGrouping, this.clue, this.dataSourceOptions, this.searchable);

	// Loading takes precedence over empty so the "no result" message never flashes during a fetch
	readonly listboxState = computed<ListboxState | null>(() => (this.loading() ? 'loading' : this.dataSourceOptions().length === 0 ? 'empty' : null));

	readonly listboxStatusMsg = computed(() => {
		if (this.loading()) {
			return this.intl().loading;
		}
		return this.clue().length ? this.intl().emptyResults : this.intl().emptyOptions;
	});

	private readonly sheetViewport = viewChild<unknown, ElementRef<HTMLElement>>('sheetViewport', { read: ElementRef });
	private readonly popoverLayout = viewChild(LuSelectPanelLayoutComponent);

	constructor() {
		// A page that doesn't fill the viewport leaves nothing to scroll, so `onScroll` — the only thing
		// that asks for the next page — never fires: the sheet is sized to its own content, and a short
		// page, like one a cursor API filters after paginating, doesn't reach the popover's 20rem cap either
		ɵfillScrollViewport({
			viewport: computed(() => this.sheetViewport()?.nativeElement ?? this.popoverLayout()?.viewport()?.nativeElement),
			optionCount: computed(() => this.dataSourceOptions().length),
			loading: this.loading,
			nextPage: () => this.panelRef.nextPage.emit(),
		});
	}

	onScroll(evt: Event): void {
		if (!(evt.target instanceof HTMLElement)) {
			return;
		}

		if (evt.target.scrollHeight - evt.target.scrollTop - evt.target.clientHeight < 1) {
			this.panelRef.nextPage.emit();
		}
	}

	ngAfterViewInit(): void {
		this.keyManager.init({
			queryList: this.options,
			options: this.dataSourceOptions,
			optionComparer: this.optionComparer(),
			activeOptionIdChanged$: this.panelRef.activeOptionIdChanged,
			clueChange$: this.selectInput.searchable ? this.selectInput.clueChange$ : EMPTY,
		});

		if (isNotNil(this.initialValue) && !this.selectInput.clue) {
			this.keyManager.highlightOption(this.initialValue);
		}
	}
}
