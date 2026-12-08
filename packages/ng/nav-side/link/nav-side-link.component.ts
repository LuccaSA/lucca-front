import { ChangeDetectionStrategy, Component, ElementRef, inject, input, ViewEncapsulation } from '@angular/core';
import { LuccaIcon } from '@lucca-front/icons';
import { luBooleanAttribute } from '@lucca-front/ng/core';
import { IconComponent } from '@lucca-front/ng/icon';
import { NavSideGroupComponent } from '../group/nav-side-group.component';
import { NavSideComponent } from '../nav-side.component';

@Component({
	// eslint-disable-next-line @angular-eslint/component-selector
	selector: 'a[luNavSideLink], button[luNavSideLink]',
	templateUrl: './nav-side-link.component.html',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	imports: [IconComponent],
	host: {
		'[class.navSide-item-link]': '!inGroup',
		'[class.navSide-item-subMenu-link]': 'inGroup',
		'[class.is-active]': 'active()',
		'[attr.aria-current]': 'active() && isAnchor ? "page" : null',
		'(click)': 'closeMobileMenu()',
	},
})
export class NavSideLinkComponent {
	readonly #navSide = inject(NavSideComponent, { optional: true });

	protected readonly inGroup = !!inject(NavSideGroupComponent, { optional: true });
	protected readonly isAnchor = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.tagName === 'A';

	/**
	 * Icon displayed before the label. Ignored inside a group
	 */
	readonly icon = input<LuccaIcon | null>(null);

	/**
	 * Marks the link as the current page
	 */
	readonly active = input(false, { transform: luBooleanAttribute });

	protected closeMobileMenu(): void {
		this.#navSide?.mobileOpen.set(false);
	}
}
