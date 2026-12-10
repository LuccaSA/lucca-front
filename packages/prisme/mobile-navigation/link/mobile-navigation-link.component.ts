import { ChangeDetectionStrategy, Component, ElementRef, inject, input, ViewEncapsulation } from '@angular/core';
import { luBooleanAttribute } from '@lucca/prisme/core';
import { IconComponent, LuccaIcon } from '@lucca/prisme/icon';
import { NumericBadgeComponent } from '@lucca/prisme/numeric-badge';

@Component({
	// eslint-disable-next-line @angular-eslint/component-selector
	selector: 'a[luMobileNavigationLink], button[luMobileNavigationLink], a[prMobileNavigationLink], button[prMobileNavigationLink]',
	templateUrl: './mobile-navigation-link.component.html',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	imports: [IconComponent, NumericBadgeComponent],
	host: {
		class: 'mobileNavigation-list-item-link',
		'[attr.aria-current]': 'active() && isAnchor ? "page" : null',
		'[class.is-active]': 'active()',
	},
})
export class MobileNavigationLinkComponent {
	protected readonly isAnchor = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.tagName === 'A';

	/**
	 * Icon displayed above the label
	 */
	readonly icon = input.required<LuccaIcon>();

	/**
	 * Marks the link as the current page
	 */
	readonly active = input(false, { transform: luBooleanAttribute });

	/**
	 * Value of the counter displayed over the icon
	 */
	readonly counter = input<number | string | null>(null);
}
