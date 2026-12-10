import { ChangeDetectionStrategy, Component, HostAttributeToken, inject, ViewEncapsulation } from '@angular/core';
import { NavSideGroupComponent } from '../group/nav-side-group.component';

const OUTSIDE_LIST_SLOTS = ['navSideBottom', 'navSideMainStart', 'navSideMainEnd'];

@Component({
	selector: 'lu-nav-side-item',
	template: '<ng-content />',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	host: {
		'[attr.role]': 'outsideList ? null : "listitem"',
		'[class.navSide-item]': '!inGroup',
		'[class.navSide-item-subMenu-item]': 'inGroup',
	},
})
export class NavSideItemComponent {
	protected readonly inGroup = !!inject(NavSideGroupComponent, { optional: true });
	protected readonly outsideList = OUTSIDE_LIST_SLOTS.some((slot) => inject(new HostAttributeToken(slot), { optional: true }) !== null);
}
