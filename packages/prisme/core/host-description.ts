import { InjectionToken, Signal } from '@angular/core';

/**
 * Provided by a directive that describes its host element to assistive technologies, such as a tooltip.
 * Lets a component on the same element know it without depending on that directive.
 */
export interface ɵHostDescription {
	/**
	 * Whether the host is currently described: the description exists and is linked to the host
	 */
	readonly describesHost: Signal<boolean>;
}

export const ɵHOST_DESCRIPTION = new InjectionToken<ɵHostDescription>('ɵHOST_DESCRIPTION');
