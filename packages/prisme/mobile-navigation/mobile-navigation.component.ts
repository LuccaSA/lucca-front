import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';

@Component({
	selector: 'lu-mobile-navigation,pr-mobile-navigation',
	templateUrl: './mobile-navigation.component.html',
	styleUrl: './mobile-navigation.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	host: {
		class: 'mobileNavigation',
	},
})
export class MobileNavigationComponent {
	/**
	 * Accessible name of the navigation landmark
	 */
	readonly label = input.required<string>();
}
