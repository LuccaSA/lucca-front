import { ChangeDetectionStrategy, Component, forwardRef, input, ViewEncapsulation } from '@angular/core';
import { luBooleanAttribute } from '@lucca-front/ng/core';
import { ResourceCardSize } from '../resource-card.type';
import { LU_RESOURCE_CARD_WRAPPER_INSTANCE } from './resource-card-wrapper.token';

/**
 * @deprecated since 22.2.0; use CardWrapperComponent. Drag and drop (`draggable`) has no equivalent yet: it will come to Card with the Reorder component.
 */
@Component({
	selector: 'lu-resource-card-wrapper',
	template: '<ng-content />',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	host: {
		class: 'resourceCardWrapper',
		'[class.mod-grid]': 'grid()',
		'[class.mod-S]': 'size() === "S"',
	},
	providers: [
		{
			provide: LU_RESOURCE_CARD_WRAPPER_INSTANCE,
			useExisting: forwardRef(() => ResourceCardWrapperComponent),
		},
	],
})
export class ResourceCardWrapperComponent {
	readonly grid = input(false, { transform: luBooleanAttribute });

	readonly draggable = input(false, { transform: luBooleanAttribute });

	readonly size = input<ResourceCardSize | null>(null);
}
