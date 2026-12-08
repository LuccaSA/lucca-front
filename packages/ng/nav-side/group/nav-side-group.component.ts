import { ChangeDetectionStrategy, Component, input, model, ViewEncapsulation } from '@angular/core';
import { LuccaIcon } from '@lucca-front/icons';
import { luBooleanAttribute } from '@lucca-front/ng/core';
import { IconComponent } from '@lucca-front/ng/icon';

@Component({
	selector: 'lu-nav-side-group',
	templateUrl: './nav-side-group.component.html',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	imports: [IconComponent],
	host: {
		role: 'listitem',
		class: 'navSide-item',
		'[class.is-open]': 'open()',
	},
})
export class NavSideGroupComponent {
	/**
	 * Text of the button that unfolds the group
	 */
	readonly label = input.required<string>();

	/**
	 * Icon displayed before the label
	 */
	readonly icon = input<LuccaIcon | null>(null);

	/**
	 * Highlights the group while it is folded, when it contains the current page
	 */
	readonly active = input(false, { transform: luBooleanAttribute });

	/**
	 * Whether the group is unfolded
	 */
	readonly open = model(false);

	toggle(): void {
		this.open.update((open) => !open);
	}
}
