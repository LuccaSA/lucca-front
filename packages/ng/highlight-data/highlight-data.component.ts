import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, ViewEncapsulation } from '@angular/core';
import { CDN_URL, luBooleanAttribute, LuClass, luOptionalNumberAttribute, PortalContent, PortalDirective } from '@lucca-front/ng/core';
import { LuSafeExternalSvgPipe } from '@lucca-front/ng/safe-content';
import { HighlightDataBubble, HighlightDataIllustration, HighlightDataPalette, HighlightDataSize, HighlightDataTheme } from './highlight-data.type';

@Component({
	selector: 'lu-highlight-data',
	templateUrl: './highlight-data.component.html',
	styleUrl: './highlight-data.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	imports: [NgTemplateOutlet, PortalDirective, LuSafeExternalSvgPipe],
	providers: [LuClass],
	host: {
		class: 'highlightData',
		'[class.mod-light]': 'this.theme() === "light"',
		'[class.mod-dark]': 'this.theme() === "dark"',
	},
})
export class HighlightDataComponent {
	#luClass = inject(LuClass);

	/**
	 * The title of the highlight data. Leave it out when `value` holds nested highlight data: the
	 * component then renders no description list of its own.
	 */
	readonly heading = input<PortalContent>();

	/**
	 * The content of the highlight date
	 */
	readonly value = input.required<PortalContent>();

	/**
	 * Add text below the content
	 */
	readonly subText = input<PortalContent>();

	/**
	 * Define a bubble style based on the CDN image bubble number
	 */
	readonly bubble = input<HighlightDataBubble | number>(undefined, { transform: luOptionalNumberAttribute });

	/**
	 * Define a specific them white light or dark. (White by default)
	 */
	readonly theme = input<HighlightDataTheme>('white');

	/**
	 * Apply a palette to the component and its bubble colors
	 * This specific palette must be set up on config.scss
	 */
	readonly palette = input<HighlightDataPalette | string>('lucca');

	/**
	 * Main illustration
	 * An URL can be apply for custom images
	 */
	readonly illustration = input<HighlightDataIllustration | string>();

	/**
	 * Which size should the highlight data be? XS to medium
	 */
	readonly size = input<HighlightDataSize | null>(null);

	/**
	 * Adjust layout to text value
	 */
	readonly valueFirst = input(false, { transform: luBooleanAttribute });

	/**
	 * Displayed in nested mode
	 */
	readonly nested = input(false, { transform: luBooleanAttribute });

	readonly illustrationSrc = computed(() => (this.illustration()?.includes('/') ? this.illustration() : `${CDN_URL}/transverse/prisme/visuals/highlight-data/generic/${this.illustration()}.svg`));

	readonly bubbleSrc = computed(() => `${CDN_URL}/transverse/prisme/visuals/highlight-data/bubbles/${this.bubble()}.svg`);

	constructor() {
		effect(() => {
			this.#luClass.setState({
				[`mod-${this.size()}`]: !!this.size(),
				'mod-valueFirst': this.valueFirst(),
				'mod-nested': this.nested(),
				[`palette-${this.palette()}`]: !!this.palette(),
			});
		});
	}
}
