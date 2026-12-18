import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';
import { luBooleanAttribute } from '@lucca-front/ng/core';

@Component({
	selector: 'lu-app-layout',
	styleUrl: './app-layout.component.scss',
	templateUrl: './app-layout.component.html',
	encapsulation: ViewEncapsulation.None,
	host: {
		class: 'appLayout',
		'[class.mod-mobileNavSideBottom]': 'mobileNavSideBottom()',
		'[class.mod-mainZone]': 'mainZone()',
	},
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppLayoutComponent {
	readonly mobileNavSideBottom = input(false, { transform: luBooleanAttribute });

	/**
	 * Declares the main area as a zone named main: the layouts whose application calls their responsive mixin follow its width rather than the width of the screen
	 */
	readonly mainZone = input(false, { transform: luBooleanAttribute });
}
