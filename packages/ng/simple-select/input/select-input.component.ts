import { OverlayModule } from '@angular/cdk/overlay';
import { AsyncPipe, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, forwardRef, inject, input, viewChild, ViewContainerRef, ViewEncapsulation } from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { ClearComponent } from '@lucca-front/ng/clear';
import { intlInputOptions, isNotNil, luBooleanAttribute, PortalDirective } from '@lucca-front/ng/core';
import { ALuSelectInputComponent, LU_CORE_SELECT_TRANSLATIONS, LuSelectPanelRef, provideLuSelectLabelsAndIds, ɵLuOptionOutletDirective } from '@lucca-front/ng/core-select';
import { provideLuDialog } from '@lucca-front/ng/dialog';
import { FILTER_PILL_INPUT_COMPONENT, FilterPillDisplayerDirective } from '@lucca-front/ng/filter-pills/core';
import { InputDirective, PresentationDisplayDirective, ɵPresentationDisplayDefaultDirective, ɵPresentationNoValueComponent } from '@lucca-front/ng/form-field';
import { IconComponent } from '@lucca-front/ng/icon';
import { Subject } from 'rxjs';
import { LU_SIMPLE_SELECT_TRANSLATIONS } from '../select.translate';
import { LuSimpleSelectPanelRefFactory } from './panel-ref.factory';

let nextID = 0;

@Component({
	selector: 'lu-simple-select',
	templateUrl: './select-input.component.html',
	styleUrl: './select-input.component.scss',
	host: {
		class: 'simpleSelect',
		'[class.mod-filterPill]': 'this.filterPillMode && !this.impersonation()',
		'[class.mod-impersonation]': 'this.impersonation()',
	},
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [
		AsyncPipe,
		ɵLuOptionOutletDirective,
		OverlayModule,
		FormsModule,
		InputDirective,
		FilterPillDisplayerDirective,
		NgTemplateOutlet,
		IconComponent,
		ClearComponent,
		PortalDirective,
		PresentationDisplayDirective,
		ɵPresentationNoValueComponent,
		ɵPresentationDisplayDefaultDirective,
	],
	providers: [
		{
			provide: NG_VALUE_ACCESSOR,
			useExisting: forwardRef(() => LuSimpleSelectInputComponent),
			multi: true,
		},
		{
			provide: ALuSelectInputComponent,
			useExisting: forwardRef(() => LuSimpleSelectInputComponent),
		},
		LuSimpleSelectPanelRefFactory,
		// Below the `XS` breakpoint the panel opens as a dialog in `sheet` mode.
		provideLuDialog(),
		provideLuSelectLabelsAndIds(),
		{
			provide: FILTER_PILL_INPUT_COMPONENT,
			useExisting: forwardRef(() => LuSimpleSelectInputComponent),
		},
	],
	encapsulation: ViewEncapsulation.None,
})
export class LuSimpleSelectInputComponent<T> extends ALuSelectInputComponent<T, T> implements ControlValueAccessor {
	readonly intl = input(...intlInputOptions(LU_CORE_SELECT_TRANSLATIONS, LU_SIMPLE_SELECT_TRANSLATIONS));

	valueID = `simple-select-value-${++nextID}`;

	readonly autocomplete = input<AutoFill | null>('off');

	readonly impersonation = input(false, { transform: luBooleanAttribute });

	readonly filterPillPanelAnchorRef = viewChild('filterPillPanelAnchor', { read: ViewContainerRef });

	override readonly isFilterPillDefault = computed(() => {
		const defaultValue = this.defaultValue();
		const value = this.valueSignal();
		return isNotNil(defaultValue) && isNotNil(value) && this.optionComparer()(value, defaultValue);
	});

	protected panelRefFactory = inject(LuSimpleSelectPanelRefFactory);

	// A simple select renders the same tree rows as a multi one, so `[collapsable]` has to reach
	// them here too: without these the arrow keys would fold nothing.
	override readonly expandOption$ = new Subject<void>();
	override readonly collapseOption$ = new Subject<void>();

	protected override readonly inputBoundToClue = true;

	protected buildPanelRef(): LuSelectPanelRef<T, T> {
		return this.panelRefFactory.buildPanelRef(this, this.overlayConfig());
	}

	inputSpace(event: Event): void {
		if (this.filterPillMode || this.impersonation()) {
			if (this.clue?.length === 0) {
				event.preventDefault();
				this.panelRef?.selectCurrentlyHighlightedValue();
			}
		}
	}

	protected hasValue(): boolean {
		return isNotNil(this.value);
	}

	override enableFilterPillMode() {
		const host = this.filterPillPanelAnchorRef();
		if (host) {
			this._panelRef = this.panelRefFactory.buildAndAttachPanelRef(this, host);
		}
		super.enableFilterPillMode();
	}
}
