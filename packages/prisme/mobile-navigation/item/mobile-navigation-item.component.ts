import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';

@Component({
	selector: 'lu-mobile-navigation-item,pr-mobile-navigation-item',
	template: '<ng-content />',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	host: {
		role: 'listitem',
		class: 'mobileNavigation-list-item',
	},
})
export class MobileNavigationItemComponent {}
