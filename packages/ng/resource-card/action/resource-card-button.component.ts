import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';
import { luBooleanAttribute } from '@lucca-front/ng/core';

/**
 * @deprecated since 22.2.0; use CardActionDirective on a `button`: `<button type="button" luCardAction>`.
 * To disable it, set the native `disabled` attribute.
 */
@Component({
	// eslint-disable-next-line @angular-eslint/component-selector
	selector: 'button[luResourceCardAction]',
	template: '<ng-content />',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	host: {
		class: 'resourceCard-layout-header-title-action',
		'[attr.disabled]': 'disabled() ? "disabled" : null',
	},
})
export class ResourceCardButtonComponent {
	/**
	 * Disabled the resource card button
	 */
	readonly disabled = input(false, { transform: luBooleanAttribute });
}
