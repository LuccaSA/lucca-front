import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output, ViewEncapsulation } from '@angular/core';
import { LuccaIcon } from '@lucca-front/icons';
import { BubbleIconComponent } from '@lucca-front/ng/bubble-icon';
import { ButtonComponent } from '@lucca-front/ng/button';
import { intlInputOptions, luBooleanAttribute, luNumberAttribute, luOptionalNumberAttribute, PortalContent, PortalDirective } from '@lucca-front/ng/core';
import { IconComponent } from '@lucca-front/ng/icon';
import { OrnamentBubble, OrnamentComponent, OrnamentIllustration } from '@lucca-front/ng/ornament';
import { LU_BOX_TRANSLATIONS } from './box.translate';
import { BoxHeadingLevel, BoxSize, BoxTheme } from './box.type';

@Component({
	selector: 'lu-box',
	templateUrl: './box.component.html',
	styleUrl: './box.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	imports: [IconComponent, ButtonComponent, BubbleIconComponent, PortalDirective, OrnamentComponent, NgTemplateOutlet],
	host: {
		class: 'box',
		'[class.mod-toggle]': 'toggle()',
		'[class.mod-neutral]': 'neutral() || theme() === "neutral"',
		'[class.mod-sunken]': 'theme() === "sunken"',
		'[class.mod-fancyLight]': 'theme() === "fancyLight"',
		'[class.mod-fancyDark]': 'theme() === "fancyDark"',
		'[class.mod-S]': 'size() === "S"',
		'[class.mod-withArrow]': 'withArrow()',
	},
})
export class BoxComponent {
	readonly intl = input(...intlInputOptions(LU_BOX_TRANSLATIONS));

	/**
	 * Background theme of the box. Fancy themes highlight the box from the rest of the page.
	 * Defaults to white.
	 */
	readonly theme = input<BoxTheme>('white');

	/**
	 * Size of the box. Defaults to M.
	 */
	readonly size = input<BoxSize>('M');

	/**
	 * The title of the box
	 */
	readonly heading = input<PortalContent>();

	/**
	 * Text displayed below the title
	 */
	readonly subheading = input<PortalContent>();

	/**
	 * Decorative icon displayed in a bubble before the title.
	 * Project an element with the `boxHeaderStartSlot` attribute to display custom content instead.
	 */
	readonly bubbleIcon = input<LuccaIcon>();

	/**
	 * Aria level of the title, exposed as a heading. Defaults to 3: set it when the box title is not an h3 in the page outline.
	 */
	readonly headingLevel = input(3, { transform: luNumberAttribute<BoxHeadingLevel> });

	/**
	 * Decorative bubble displayed on the right, based on the CDN image bubble number. Only available with fancy themes.
	 */
	readonly bubble = input<OrnamentBubble | number>(undefined, { transform: luOptionalNumberAttribute });

	/**
	 * Decorative illustration displayed on the right. Only available with fancy themes.
	 * An URL can be applied for custom images
	 */
	readonly illustration = input<OrnamentIllustration | string>();

	/**
	 * @deprecated use `theme="neutral"` instead
	 */
	readonly neutral = input(false, { transform: luBooleanAttribute });

	/**
	 * @deprecated the box is not interactive anymore
	 */
	readonly toggle = input(false, { transform: luBooleanAttribute });

	/**
	 * @deprecated the box is not interactive anymore
	 */
	readonly killable = input(false, { transform: luBooleanAttribute });

	/**
	 * @deprecated the box doesn't point to another element anymore
	 */
	readonly withArrow = input(false, { transform: luBooleanAttribute });

	/**
	 * @deprecated the box is not interactive anymore
	 */
	readonly killed = output();

	readonly isFancy = computed(() => this.theme().startsWith('fancy'));

	readonly hasOrnaments = computed(() => this.isFancy() && !!(this.bubble() || this.illustration()));

	// The header layout (header, slot, ornaments) only applies when the box has a header or ornaments:
	// otherwise the content stays a direct child of the box, so app layouts set on lu-box keep working.
	readonly hasLayout = computed(() => !!this.heading() || this.hasOrnaments());
}
