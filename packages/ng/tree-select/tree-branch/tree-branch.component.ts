import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, output, signal, TemplateRef, Type, viewChild, viewChildren, ViewEncapsulation } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { luBooleanAttribute } from '@lucca-front/ng/core';
import {
	ALuSelectInputComponent,
	CoreSelectKeyManager,
	LuIsOptionSelectedPipe,
	LuOptionComparer,
	LuOptionContext,
	TreeChildrenInclusion,
	TreeNode,
	ɵCoreSelectPanelElement,
	ɵIsSelectedStrategy,
	ɵLuOptionComponent,
} from '@lucca-front/ng/core-select';
import { OptionComponent as ListboxOptionComponent, Treeitem } from '@lucca-front/ng/listbox';
import { ɵinjectRandomPercent } from '@lucca/prisme/core';

@Component({
	selector: 'lu-tree-branch',
	imports: [ɵCoreSelectPanelElement, LuIsOptionSelectedPipe, ɵLuOptionComponent, Treeitem, ListboxOptionComponent],
	templateUrl: './tree-branch.component.html',
	encapsulation: ViewEncapsulation.None,
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		// WebKit only exposes a tree whose descendants, down to each treeitem, are treeitems, groups
		// or presentational: one host without a role and VoiceOver reads every row as a mere group.
		role: 'presentation',
	},
})
export class TreeBranchComponent<T> {
	readonly selectInputComponent = inject(ALuSelectInputComponent);

	readonly rootOptionRef = viewChild<ɵCoreSelectPanelElement<T>>('rootOption');

	private readonly childBranches = viewChildren(TreeBranchComponent);

	readonly #parentBranch = inject<TreeBranchComponent<T>>(TreeBranchComponent, { skipSelf: true, optional: true });

	readonly #keyManager = inject<CoreSelectKeyManager<T>>(CoreSelectKeyManager, { optional: true });

	/** Position of this row among its siblings, from 1. Exposed as `aria-posinset`. */
	readonly treeitemPosition = input<number | null>(null);

	/** Number of siblings this row has, itself included. Exposed as `aria-setsize`. */
	readonly treeitemSetSize = input<number | null>(null);

	readonly branch = input.required<TreeNode<T>>();

	readonly optionTpl = input.required<TemplateRef<LuOptionContext<T>> | Type<unknown> | undefined>();

	readonly optionIndex = input.required({ transform: (value: string | number) => `${value}` });

	readonly optionComparer = input.required<LuOptionComparer<T>>();

	readonly selectedOptions = input<T[]>([]);

	toggleOne = output<T>();

	selectMany = output<T[]>();

	unselectMany = output<T[]>();

	/** A row covered by a rule was unchecked: reported upward until the branch holding that rule. */
	coveredUnselect = output<T>();

	/**
	 * The rule this branch stands for and the rows it covers trade places in the selection: either
	 * the rule comes in and absorbs them, or it leaves and they take its place.
	 */
	parentSelectionSwapped = output<{ select: T[]; unselect: T[] }>();

	readonly simpleMode = input(false, { transform: luBooleanAttribute });

	/**
	 * Selecting this branch stands for everything it holds, so only the branch itself is emitted.
	 * Without it, selecting a branch selects every descendant too.
	 */
	readonly parentStandsForChildren = input(false, { transform: luBooleanAttribute });

	/** Folds this branch’s children behind a chevron, and every branch below it. */
	readonly collapsable = input(false, { transform: luBooleanAttribute });

	/** Set when an ancestor branch keeps this one folded, so its row is hidden. */
	readonly hiddenByCollapse = input(false, { transform: luBooleanAttribute });

	/**
	 * Set when an ancestor is selected and stands for what it holds: this row is then covered by
	 * that rule and reads as checked without
	 * being part of the value. Unchecking it breaks the rule apart rather than doing nothing: the
	 * ancestor leaves the selection and the rows it covered enter it, this one excepted.
	 */
	readonly coveredByRule = input(false, { transform: luBooleanAttribute });

	/** Keys the child branches, so a branch reused after the options change keeps its own node’s state. */
	protected readonly optionKey = this.selectInputComponent.optionKey;

	readonly #clue = toSignal(this.selectInputComponent.clue$, { initialValue: this.selectInputComponent.clue });

	/**
	 * Whether this branch shows its children. A generator that holds the state decides — which is
	 * what makes an unfolded row survive the panel, rebuilt on every opening. One that says nothing
	 * leaves it to the chevron, kept here for as long as the panel lives.
	 */
	readonly isExpanded = computed(() => this.branch().expanded ?? (this.#clue() ? this.#expandedDuringSearch() : this.#expandedLocally()));

	readonly #expandedLocally = signal(false);

	/**
	 * A search unfolds every branch, so a match is never left hidden under a folded parent. A branch
	 * folded by hand stays folded until the clue changes, and clearing the search gives back the
	 * branches as they were before it.
	 */
	readonly #expandedDuringSearch = linkedSignal({ source: this.#clue, computation: () => true });

	readonly #selectionStrategy = inject<ɵIsSelectedStrategy<T>>(ɵIsSelectedStrategy);

	readonly #isSelectedInOwnRight = computed(() => this.#selectionStrategy.isSelected(this.branch().node, this.selectedOptions(), this.optionComparer()));

	/** Set when a parent can be selected without its children. Read once, like the generator itself. */
	readonly #childrenInclusion = this.selectInputComponent.treeGenerator?.childrenInclusion as TreeChildrenInclusion<T> | undefined;

	/** Whether this branch is selected as a rule, covering what it holds, rather than alone. */
	readonly #isRule = computed(() => {
		if (!this.#isSelectedInOwnRight()) {
			return false;
		}
		if (!this.#childrenInclusion) {
			return true;
		}
		const selected = this.selectedOptions().find((option) => this.optionComparer()(option, this.branch().node));
		return !!selected && this.#childrenInclusion.includesChildren(selected);
	});

	/** Passed to the children: a rule covers them as soon as it is selected, or already covered. */
	readonly childrenCoveredByRule = computed(() => this.parentStandsForChildren() && (this.coveredByRule() || this.#isRule()));

	/** The "only parent" and "only children" actions, meaningless when a parent always covers its children or is covered itself. */
	protected readonly hasChildrenActions = computed(
		() => !this.simpleMode() && (!this.parentStandsForChildren() || (!!this.#childrenInclusion && !this.coveredByRule())) && (this.branch().children?.length ?? 0) > 0,
	);

	readonly childrenHiddenByCollapse = computed(() => this.hiddenByCollapse() || (this.collapsable() && !this.isExpanded()));

	/**
	 * A covered row cannot be unchecked while a clue is typed. A search filters the rows a branch
	 * holds, and breaking the rule then would only hand the visible ones back, silently dropping the
	 * rows it covered that did not match. Clearing the search makes the row actionable again.
	 */
	protected readonly inertWhileSearching = computed(() => this.coveredByRule() && !!this.#clue());

	/** Whether this row gets a chevron: never for a branch that keeps its children hidden on purpose (ɵcollapsed). */
	protected readonly foldable = computed(() => {
		const branch = this.branch();
		return this.collapsable() && !branch.ɵcollapsed && (branch.expandable ?? (branch.children?.length ?? 0) > 0);
	});

	/**
	 * How many of the rows this branch holds are selected, shown on its row while it is folded so a
	 * selection is never lost from sight. Zero while unfolded, where the rows show for themselves,
	 * and when a rule on this row or above covers them all.
	 */
	protected readonly selectedDescendantCount = computed(() => {
		if (!this.foldable() || this.isExpanded() || this.coveredByRule() || this.#isSelectedInOwnRight()) {
			return 0;
		}
		const node = this.branch().node;
		const selectedOptions = this.selectedOptions();
		const treeGenerator = this.selectInputComponent.treeGenerator;
		if (treeGenerator?.isDescendant) {
			return selectedOptions.filter((option) => treeGenerator.isDescendant!(option, node)).length;
		}
		const optionComparer = this.optionComparer();
		const descendants = this.flattenTree(this.branch(), true);
		return selectedOptions.filter((option) => descendants.some((descendant) => optionComparer(descendant, option))).length;
	});

	/** An unfolded branch whose children are still loading shows a row in their place. */
	protected readonly showsLoadingRow = computed(() => !!this.branch().loading && !this.branch().ɵcollapsed && this.isExpanded());

	/** Listed by a search only to hold its matched children: a new search highlights them, not it. */
	protected readonly searchContext = computed(() => !!this.branch().ɵsearchContext);

	/** Drawn once per branch: a width changing on every check would make the row flicker. */
	protected readonly skeletonWidth = ɵinjectRandomPercent(20, 80)();

	// A collapsed branch keeps its children to select them, but doesn't display them
	protected readonly displayChildren = computed(() => !!this.branch().children?.length && !this.branch().ɵcollapsed);

	constructor() {
		if (this.selectInputComponent.selectChildren$) {
			this.selectInputComponent.selectChildren$?.pipe(takeUntilDestroyed()).subscribe(() => {
				if (this.rootOptionRef()?.isHighlighted()) {
					this.selectOnlyChildren(this.branch());
				}
			});
			this.selectInputComponent.selectParent$?.pipe(takeUntilDestroyed()).subscribe(() => {
				if (this.rootOptionRef()?.isHighlighted()) {
					this.selectOnlyParent();
				}
			});
		}

		this.selectInputComponent.expandOption$?.pipe(takeUntilDestroyed()).subscribe(() => this.#onArrowRight());
		this.selectInputComponent.collapseOption$?.pipe(takeUntilDestroyed()).subscribe(() => this.#onArrowLeft());
	}

	/** The chevron asks; the generator decides and hands the answer back through `branch().expanded`. */
	protected reportExpanded(expanded: boolean): void {
		(this.#clue() ? this.#expandedDuringSearch : this.#expandedLocally).set(expanded);
		this.selectInputComponent.optionExpandedChange$.next({ option: this.branch().node, expanded });
	}

	/** Tree pattern: unfolds a folded row, or moves to the first child of an unfolded one. */
	#onArrowRight(): void {
		if (!this.collapsable() || !this.rootOptionRef()?.isHighlighted()) {
			return;
		}
		if (!this.#canFold()) {
			return;
		}
		if (!this.isExpanded()) {
			this.reportExpanded(true);
			return;
		}
		this.#highlight(this.#firstReachableChild());
	}

	/**
	 * The first child the highlight may land on. A disabled or hidden row is skipped the same way
	 * the key manager skips it when moving down, so ArrowRight never activates a row the arrow keys
	 * themselves cannot reach — and on which Enter would otherwise still act.
	 */
	#firstReachableChild(): ɵCoreSelectPanelElement<T> | undefined {
		return this.childBranches()
			.map((child) => child.rootOptionRef())
			.find((option) => option && !option.disabled && !option.isHidden());
	}

	/** Tree pattern: folds an unfolded row, or moves from a row to its parent. */
	#onArrowLeft(): void {
		if (!this.collapsable() || !this.rootOptionRef()?.isHighlighted()) {
			return;
		}
		if (this.#canFold() && this.isExpanded()) {
			this.reportExpanded(false);
			return;
		}
		this.#highlight(this.#parentBranch?.rootOptionRef());
	}

	#canFold(): boolean {
		return this.branch().expandable ?? (this.branch().children?.length ?? 0) > 0;
	}

	/**
	 * Every branch hears the same key press, one after the other. Moving the highlight right away
	 * would let the branch it lands on act on that same press too, so the move waits for them all.
	 */
	#highlight(target: ɵCoreSelectPanelElement<T> | undefined): void {
		if (target) {
			queueMicrotask(() => this.#keyManager?.setActiveItemByElement(target));
		}
	}

	toggle(branchData: TreeNode<T>, event?: Event): void {
		// Options are nested inside their parent's host, so a click bubbles up to every ancestor
		// branch. Stop it here so clicking a child never toggles its parent.
		event?.stopPropagation();
		if (this.coveredByRule()) {
			if (!this.inertWhileSearching()) {
				this.coveredUnselect.emit(branchData.node);
			}
			return;
		}
		if (this.parentStandsForChildren() && this.#absorbCoveredRows(branchData)) {
			return;
		}
		if (this.simpleMode() || this.parentStandsForChildren() || !branchData.children?.length) {
			this.toggleOne.emit(this.#withInclusion(branchData.node, true));
		} else {
			const flatOptions = this.flattenTree(branchData);
			const options = flatOptions.filter((option) => !this.selectedOptions().some((so) => this.optionComparer()(so, option)));
			if (options.length > 0) {
				this.selectMany.emit(options);
			} else {
				this.unselectMany.emit(flatOptions);
			}
		}
	}

	/**
	 * Selecting a rule takes in what it covers: the rows picked one by one underneath it are
	 * redundant once it applies, so they leave the selection as it enters. Reaches the rows this
	 * branch holds, which is every row the user could have picked — one only shows up once loaded.
	 */
	#absorbCoveredRows(branchData: TreeNode<T>): boolean {
		if (this.#isSelectedInOwnRight()) {
			return false;
		}
		const selectedOptions = this.selectedOptions();
		const optionComparer = this.optionComparer();
		const covered = this.flattenTree(branchData, true).filter((option) => this.#selectionStrategy.isSelected(option, selectedOptions, optionComparer));
		if (!covered.length) {
			return false;
		}
		this.parentSelectionSwapped.emit({ select: [this.#withInclusion(branchData.node, true)], unselect: covered });
		return true;
	}

	/**
	 * A descendant covered by a rule was unchecked. Only the branch actually holding that rule can
	 * break it, since it alone knows what the rule stood for; a branch in between just passes it on.
	 */
	protected onCoveredUnselect(node: T): void {
		if (!this.#isRule()) {
			this.coveredUnselect.emit(node);
			return;
		}
		this.parentSelectionSwapped.emit({
			select: this.#childrenInclusion ? this.#fixedListExcluding(this.branch(), node) : this.#replacementsExcluding(this.branch(), node),
			unselect: [this.branch().node],
		});
	}

	/**
	 * The rules taking the place of the broken one: at each level on the way down to the unchecked
	 * row, the siblings it leaves behind. A subtree the unchecked row is not in becomes a rule of
	 * its own, standing for what it holds the way the broken one did; the one holding it is opened
	 * up in turn, so no replacement ends up covering the row the user just unchecked.
	 */
	#replacementsExcluding(branch: TreeNode<T>, node: T): T[] {
		const optionComparer = this.optionComparer();
		const replacements: T[] = [];
		for (const child of branch.children ?? []) {
			if (optionComparer(child.node, node)) {
				continue;
			}
			if (this.flattenTree(child, true).some((option) => optionComparer(option, node))) {
				replacements.push(...this.#replacementsExcluding(child, node));
			} else {
				replacements.push(child.node);
			}
		}
		return replacements;
	}

	/**
	 * The fixed list taking the place of the broken rule when a parent can be selected alone: every
	 * row the rule covered, this branch included, without the unchecked row nor what it holds.
	 */
	#fixedListExcluding(branch: TreeNode<T>, node: T): T[] {
		if (this.optionComparer()(branch.node, node)) {
			return [];
		}
		return [this.#withInclusion(branch.node, false), ...(branch.children ?? []).flatMap((child) => this.#fixedListExcluding(child, node))];
	}

	#withInclusion(node: T, includeChildren: boolean): T {
		return this.#childrenInclusion?.withInclusion(node, includeChildren) ?? node;
	}

	#isSelected(option: T): boolean {
		return this.#selectionStrategy.isSelected(option, this.selectedOptions(), this.optionComparer());
	}

	protected selectOnlyParent(): void {
		const node = this.branch().node;
		if (!this.#childrenInclusion) {
			this.toggleOne.emit(node);
			return;
		}
		if (this.coveredByRule()) {
			return;
		}
		const descendants = this.flattenTree(this.branch(), true);
		const isAlone = this.#isSelectedInOwnRight() && !this.#isRule() && !descendants.some((option) => this.#isSelected(option));
		this.parentSelectionSwapped.emit({ select: isAlone ? [] : [this.#withInclusion(node, false)], unselect: [node, ...descendants] });
	}

	/** Unlike the default behavior, the parent leaves the selection: it would cover its children otherwise. */
	#swapForChildrenAlone(branchData: TreeNode<T>): void {
		const descendants = this.flattenTree(branchData, true);
		if (this.coveredByRule() || !descendants.length) {
			return;
		}
		const areAlone = !this.#isSelectedInOwnRight() && descendants.every((option) => this.#isSelected(option));
		this.parentSelectionSwapped.emit({
			select: areAlone ? [] : descendants.map((option) => this.#withInclusion(option, false)),
			unselect: [branchData.node, ...descendants],
		});
	}

	selectOnlyChildren(branchData: TreeNode<T>): void {
		if (this.#childrenInclusion) {
			this.#swapForChildrenAlone(branchData);
			return;
		}
		const flatOptions = this.flattenTree(branchData, true);
		const options = flatOptions.filter((option) => !this.selectedOptions().some((so) => this.optionComparer()(so, option)));
		if (options.length > 0) {
			this.selectMany.emit(options);
		} else {
			this.unselectMany.emit(flatOptions);
		}
	}

	flattenTree(branch: TreeNode<T>, excludeRoot = false): T[] {
		const result: T[] = excludeRoot ? [] : [branch.node];
		if (branch.children?.length) {
			result.push(...branch.children.map((child) => this.flattenTree(child)).flat());
		}
		return result;
	}
}
