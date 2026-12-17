import { ChangeDetectionStrategy, Component, forwardRef, input, ViewEncapsulation } from '@angular/core';
import { ɵinjectSkeletonWidthRandomKey } from '@lucca/prisme/core';

import { luBooleanAttribute } from '@lucca-front/ng/core';
import { ListboxState } from './listbox.type';
import { OptionComponent } from './option/option.component';
import { LISTBOX_INSTANCE } from './tokens';

let nextId = 0;

@Component({
	selector: 'lu-listbox',
	templateUrl: './listbox.component.html',
	encapsulation: ViewEncapsulation.None,
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'listboxOptionWrapper',
		'[attr.role]': 'tree() ? "tree" : "listbox"',
		'[attr.aria-multiselectable]': 'multiple() ? true : null',
		'[class.mod-multiple]': 'multiple()',
		'[attr.aria-busy]': 'state() === "loading"',
		'[attr.aria-describedby]': 'state() === "empty" ? listboxId : null',
		'[style.--components-skeleton-text-widthRandomKey]': 'skeletonWidthRandomKey',
	},
	imports: [OptionComponent],
	providers: [{ provide: LISTBOX_INSTANCE, useExisting: forwardRef(() => ListboxComponent) }],
})
export class ListboxComponent {
	// Freezes the skeleton widths when the app provides LU_RANDOM
	protected readonly skeletonWidthRandomKey = ɵinjectSkeletonWidthRandomKey();

	/**
	 * Applies multiple mod to the listbox
	 */
	readonly multiple = input(false, { transform: luBooleanAttribute });

	/**
	 * Defines listbox role tree or listbox by default
	 */
	readonly tree = input(false, { transform: luBooleanAttribute });

	/**
	 * Declares a tree whose options can fold their children: an option with no children then keeps
	 * an empty chevron slot, so it stays aligned with the options that have one.
	 */
	readonly collapsable = input(false, { transform: luBooleanAttribute });

	/**
	 * Listbox state
	 */
	readonly state = input<ListboxState | null>(null);

	/**
	 * Add message when listbox state loading or empty
	 */
	readonly statusMsg = input<string | null>(null);

	readonly listboxId = `listbox${nextId++}`;
}
