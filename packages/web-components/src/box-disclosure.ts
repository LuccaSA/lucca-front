import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { BoxDisclosureComponent, BoxTheme } from '@lucca-front/ng/box';

/**
 * `lu-box-disclosure` takes `open` as a model, which has no transform: turns the attribute into a boolean.
 */
@Component({
	selector: 'lu-web-components-box-disclosure',
	imports: [BoxDisclosureComponent],
	template: `
		<lu-box-disclosure [theme]="theme()" [heading]="heading()" [subheading]="subheading()" [metadata]="metadata()" [open]="isOpen()" (openChange)="open.set($event)">
			<ng-content />
		</lu-box-disclosure>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: block' },
})
export class BoxDisclosureElementComponent {
	/**
	 * Background theme of the disclosure box. Fancy themes highlight the box from the rest of the page.
	 * Defaults to white.
	 */
	readonly theme = input<BoxTheme>('white');

	/**
	 * The title of the disclosure box, displayed in the clickable summary
	 */
	readonly heading = input.required<string>();

	/**
	 * Text displayed below the title, visible when the disclosure box is closed
	 */
	readonly subheading = input<string>();

	/**
	 * Short information displayed before the chevron, visible when the disclosure box is closed.
	 * An array of several strings, given as a property, is rendered as an inline listing.
	 */
	readonly metadata = input<string | string[]>();

	/**
	 * Whether the disclosure box is open. Set by the page, as an attribute or a property, and by the summary, which emits
	 * `openChange`.
	 */
	readonly open = model<boolean | 'true' | 'false' | ''>(false);

	// A model has no transform: the attribute is a string
	protected readonly isOpen = computed(() => booleanAttribute(this.open()));
}
