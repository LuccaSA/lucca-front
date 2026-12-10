import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, input, model, ViewEncapsulation } from '@angular/core';
import { intlInputOptions, luBooleanAttribute } from '@lucca-front/ng/core';
import { IconComponent } from '@lucca-front/ng/icon';
import { LU_NAV_SIDE_TRANSLATIONS } from './nav-side.translate';

@Component({
	selector: 'lu-nav-side',
	templateUrl: './nav-side.component.html',
	styleUrl: './nav-side.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	imports: [IconComponent],
	host: {
		class: 'navSide',
		'[class.mod-compact]': 'compact()',
		'[class.mod-withBanner]': 'banner()',
		'[class.is-open]': 'mobileOpen()',
	},
})
export class NavSideComponent {
	readonly #documentElement = inject(DOCUMENT).documentElement;
	#ownsOverlay = false;

	/**
	 * Overrides the default translations
	 */
	readonly intl = input(...intlInputOptions(LU_NAV_SIDE_TRANSLATIONS));

	/**
	 * Accessible name of the navigation landmark
	 */
	readonly label = input.required<string>();

	/**
	 * Displays the compact version of the navigation, with icons above the labels
	 * Meant for navigations without groups: their submenus are not displayed in this mode
	 */
	readonly compact = input(false, { transform: luBooleanAttribute });

	/**
	 * Places the navigation below the Lucca banner
	 */
	readonly banner = input(false, { transform: luBooleanAttribute });

	/**
	 * Displays loading placeholders after the items
	 */
	readonly loading = input(false, { transform: luBooleanAttribute });

	/**
	 * Whether the navigation is unfolded on mobile
	 */
	readonly mobileOpen = model(false);

	constructor() {
		effect(() => {
			const classList = this.#documentElement.classList;
			if (this.mobileOpen()) {
				if (!classList.contains('hasMenu')) {
					classList.add('hasMenu');
					this.#ownsOverlay = true;
				}
			} else if (this.#ownsOverlay) {
				classList.remove('hasMenu');
				this.#ownsOverlay = false;
			}
		});
		inject(DestroyRef).onDestroy(() => {
			if (this.#ownsOverlay) {
				this.#documentElement.classList.remove('hasMenu');
			}
		});
	}

	toggleMobile(): void {
		this.mobileOpen.update((open) => !open);
	}
}
