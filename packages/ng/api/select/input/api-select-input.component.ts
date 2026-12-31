import { Overlay } from '@angular/cdk/overlay';
import { AfterViewInit, ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, forwardRef, input, Renderer2, ViewContainerRef } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { ClearComponent } from '@lucca-front/ng/clear';
import { LuInputDisplayerDirective } from '@lucca-front/ng/input';
import { ILuOptionItem, LuForOptionsDirective, LuOptionComparer, LuOptionItemComponent, LuOptionPickerAdvancedComponent } from '@lucca-front/ng/option';
import { ALuSelectInputComponent } from '@lucca-front/ng/select';
import { LuApiPagedSearcherComponent } from '../searcher';

/**
 * @deprecated since 17.3.0; use LuSimpleSelectInputComponent or LuMultiSelectInputComponent.
 * Use the apiV3 or apiV4 directive.
 * @see https://prisme.lucca.io/94310e217/p/717b6d-select-deprecated
 */
@Component({
	selector: 'lu-api-select',
	templateUrl: './api-select-input.component.html',
	styleUrl: './api-select-input.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [ClearComponent, LuOptionPickerAdvancedComponent, LuApiPagedSearcherComponent, LuOptionItemComponent, LuForOptionsDirective, LuInputDisplayerDirective],
	providers: [
		{
			provide: NG_VALUE_ACCESSOR,
			useExisting: forwardRef(() => LuApiSelectInputComponent),
			multi: true,
		},
	],
})
export class LuApiSelectInputComponent<T extends import('../../api.model').ILuApiItem = import('../../api.model').ILuApiItem>
	extends ALuSelectInputComponent<T, LuOptionPickerAdvancedComponent<T, ILuOptionItem<T>>>
	implements ControlValueAccessor, AfterViewInit
{
	readonly standard = input<'v3' | 'v4'>('v3');

	readonly api = input<string>();

	/**
	 * only works with standard="v3"
	 */
	readonly fields = input<string>();

	readonly filters = input<string[]>();

	/**
	 * only works with standard="v3", otherwise use sort
	 */
	readonly orderBy = input<string>();

	/**
	 * only works with standard="v4", otherwise use orderBy
	 */
	readonly sort = input<string>();

	byId: LuOptionComparer<T> = (option1: T, option2: T) => option1 && option2 && option1.id === option2.id;
	constructor(
		protected override _changeDetectorRef: ChangeDetectorRef,
		protected override _overlay: Overlay,
		protected override _elementRef: ElementRef<HTMLElement>,
		protected override _viewContainerRef: ViewContainerRef,
		protected override _renderer: Renderer2,
	) {
		super(_changeDetectorRef, _overlay, _elementRef, _viewContainerRef, _renderer);
	}
}
