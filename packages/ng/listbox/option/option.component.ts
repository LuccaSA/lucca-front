import { ChangeDetectionStrategy, Component, computed, contentChild, Directive, forwardRef, HostAttributeToken, inject, input, model, ViewEncapsulation } from '@angular/core';
import { luBooleanAttribute } from '@lucca-front/ng/core';
import { IconComponent } from '@lucca-front/ng/icon';
import { LISTBOX_INSTANCE, OPTION_INSTANCE } from '../tokens';

let nextId = 0;

@Directive({
	// eslint-disable-next-line @angular-eslint/directive-selector
	selector: '[treeitem]',
})
export class Treeitem {}

@Component({
	selector: 'lu-listbox-option',
	templateUrl: './option.component.html',
	encapsulation: ViewEncapsulation.None,
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'listboxOption',
		'[attr.role]': 'group() ? "group" : tree() ? "treeitem" : "option"',
		'[attr.aria-labelledby]': 'group() ? groupLabelId() : null',
		'[attr.aria-selected]': 'add() || group() || mixed() ? null : checked()',
		'[attr.aria-checked]': '!group() && mixed() ? "mixed" : null',
		'[attr.aria-disabled]': 'disabled()',
		'[attr.aria-expanded]': 'collapsable() ? expanded() : null',
		'[attr.aria-hidden]': 'empty()',
		// The empty status option is the target of the listbox `aria-describedby`, so it must
		// carry the listbox id even though no consumer sets an elementId on it.
		'[attr.id]': 'empty() ? id() : elementId()',
		'[class.mod-collapsable]': 'collapsable()',
		'[class.is-expanded]': 'collapsable() && expanded()',
		'[class.is-selected]': 'checked()',
		'[class.is-disabled]': 'disabled()',
		'[class.mod-add]': 'add()',
		'[class.mod-select]': 'select()',
		'[class.mod-checkbox]': 'checkbox()',
	},
	imports: [IconComponent],
	providers: [{ provide: OPTION_INSTANCE, useExisting: forwardRef(() => OptionComponent) }],
})
export class OptionComponent {
	// Optional so the option can live outside a lu-listbox, e.g. a sticky "add option" row
	// rendered next to the listbox but inside the same scroll container.
	#listboxRef = inject(LISTBOX_INSTANCE, { optional: true });
	#parentOptionRef = inject(OPTION_INSTANCE, { skipSelf: true, optional: true });

	readonly elementId = input<string | null>(null);

	readonly checked = input(false, { transform: luBooleanAttribute });

	readonly mixed = input(false, { transform: luBooleanAttribute });

	readonly disabled = input(false, { transform: luBooleanAttribute });

	readonly hovered = input(false, { transform: luBooleanAttribute });

	readonly add = input(false, { transform: luBooleanAttribute });

	readonly group = input(false, { transform: luBooleanAttribute });

	/**
	 * Overrides the generated id used to label the group, so consumers can provide
	 * a deterministic id (e.g. derived from a select id and a group key).
	 * Ignored when it equals `elementId`, which would make the group label itself.
	 */
	readonly groupId = input<string | null>(null);

	readonly select = input(false, { transform: luBooleanAttribute });

	/**
	 * Lets this option fold the `[treeitem]` children it holds: a chevron is rendered before the
	 * checkbox and the children are hidden while collapsed. Off by default, so a tree that shows
	 * every level at once keeps doing so.
	 *
	 * The chevron is a mouse affordance only: the option carries `aria-expanded`, and the keyboard
	 * folds it through the host listbox, as the tree pattern asks.
	 *
	 * Whether a row can hold children is the consumer’s call, not this component’s: with children
	 * fetched on unfold, an empty row is not a leaf.
	 */
	readonly collapsable = input(false, { transform: luBooleanAttribute });

	/**
	 * Whether the folded children are shown. Two-way: the chevron toggles it, and a consumer can
	 * drive it — to expand the options a search matched, for instance. Only read when
	 * `collapsable` is set and the option actually holds children.
	 */
	readonly expanded = model(false);

	readonly selectAll = input<'string' | null>();

	/**
	 * Displays a checkbox in the option, even outside a multiple listbox.
	 */
	readonly checkbox = input(false, { transform: luBooleanAttribute });

	readonly multiple = computed(() => this.#listboxRef?.multiple() ?? false);
	readonly tree = computed(() => this.#listboxRef?.tree() ?? false);
	// Only the status option the listbox renders itself (`<lu-listbox-option empty>`) stands for the empty state:
	// options projected in the listbox header stay visible and keep their own id while there are no results.
	readonly #isStatusOption = inject(new HostAttributeToken('empty'), { optional: true }) !== null;
	readonly empty = computed(() => this.#isStatusOption && this.#listboxRef?.state() === 'empty');

	/** An option with nothing to fold, in a tree whose other options can: it keeps the chevron’s place. */
	readonly disclosureSlot = computed(() => !this.collapsable() && !!this.#listboxRef?.collapsable() && !this.add() && !this.select() && !this.group() && !this.empty());
	readonly id = computed(() => this.#listboxRef?.listboxId ?? null);

	readonly groupLabelId = computed(() => {
		const groupId = this.groupId();
		return groupId !== null && groupId !== this.elementId() ? groupId : this.#defaultGroupId;
	});

	readonly #defaultGroupId = `group${nextId++}`;

	readonly treeitemContent = contentChild(Treeitem);

	/**
	 * Depth of the nested `[treeitem]` wrapper, for consumers that hand their own projected
	 * content over to this option: a content query does not cross an `ng-content` boundary, so
	 * the option can then neither see those children nor derive the depth it sits at. Setting it
	 * renders the wrapper and pins its level; leave it null to let both be worked out here.
	 */
	readonly treeitemLevel = input<number | null>(null);

	readonly level: number = (this.#parentOptionRef?.level || 0) + 1;

	readonly hasTreeitems = computed(() => !!this.treeitemContent() || this.treeitemLevel() !== null);

	readonly wrapperLevel = computed(() => this.treeitemLevel() ?? this.level);

	toggleExpanded(event: Event): void {
		// The row itself toggles the selection, so the chevron must not reach it.
		event.stopPropagation();
		this.expanded.set(!this.expanded());
	}
}
