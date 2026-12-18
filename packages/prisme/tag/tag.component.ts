import { ChangeDetectionStrategy, Component, computed, input, TemplateRef, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DecorativePalette, luBooleanAttribute, Palette, PortalContent, PortalDirective } from '@lucca/prisme/core';
import { IconComponent, LuccaIcon } from '@lucca/prisme/icon';
import { LuTooltipModule } from '@lucca/prisme/tooltip';
import { TagSize } from './tag.type';

@Component({
	selector: 'lu-tag,pr-tag',
	templateUrl: './tag.component.html',
	styleUrl: './tag.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	imports: [IconComponent, RouterLink, LuTooltipModule, PortalDirective],
})
export class TagComponent {
	/**
	 * Changes the text displayed by the tag
	 */
	readonly label = input<PortalContent | null>(null);

	// Anything that is neither a template nor a component is rendered as text, so a number still displays
	readonly labelIsText = computed(() => {
		const label = this.label();
		return !(label instanceof TemplateRef) && typeof label !== 'function';
	});

	/**
	 * Which size should the tag be? Defaults to medium
	 */
	readonly size = input<TagSize>('M');

	/**
	 * Which palette should be used for the entire tag.
	 * Defaults to none (inherits parent palette)
	 */
	readonly palette = input<Palette | DecorativePalette>('none');

	/**
	 * Should display be outlined?
	 */
	readonly outlined = input(false, { transform: luBooleanAttribute });

	/**
	 * For routerLink usage
	 */
	readonly link = input<string>();

	/**
	 * Which icon should we display in the tag if any?
	 * Defaults to no icon.
	 */
	readonly icon = input<LuccaIcon | null>(null);

	/**
	 * Visually hides the label while keeping it in the DOM for screen readers. Requires an icon.
	 */
	readonly hiddenLabel = input(false, { transform: luBooleanAttribute });

	/**
	 * Truncates the text with an ellipsis and adds a tooltip when the label is too long
	 */
	readonly withEllipsis = input(false, { transform: luBooleanAttribute });

	/**
	 * Applies AI colors
	 */
	readonly AI = input(false, { transform: luBooleanAttribute });

	readonly tagClasses = computed(() => {
		const size = this.size();
		const palette = this.palette();
		return {
			[`mod-${size}`]: !!size,
			[`palette-${palette}`]: !this.AI() && !!palette,
		};
	});
}
