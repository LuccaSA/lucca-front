import { TreeNode } from './model';

/**
 * Lets each selected option say whether it stands for its children, for a tree where a parent can
 * be selected with what it holds, or alone.
 */
export interface TreeChildrenInclusion<T> {
	/** Whether a selected option covers its children, the ones added later included. */
	includesChildren(option: T): boolean;

	/** The option to publish for a node, with or without its children. */
	withInclusion(node: T, includeChildren: boolean): T;
}

export interface TreeGenerator<T, R extends TreeNode<unknown>> {
	generateTrees(items: T[]): R[];

	/**
	 * Whether a branch folds its children behind a chevron, collapsed by default. Left out, the
	 * tree shows every level at once. Read by the panel, which snapshots the generator when it
	 * opens, so it cannot change while a panel is open.
	 */
	readonly collapsable?: boolean;

	/**
	 * Whether selecting a branch stands for everything it holds instead of selecting its children
	 * one by one. Set, a parent is published alone and keeps covering the children added to it
	 * later; left out, selecting a parent selects every descendant, which freezes the selection
	 * to the children known at that moment.
	 */
	readonly parentStandsForChildren?: boolean;

	/**
	 * Read along with `parentStandsForChildren`. Set, a parent can also be selected without its
	 * children: the "only parent" and "only children" actions are offered, and unchecking a covered
	 * child leaves a fixed list, parent included. Left out, every selected parent covers its children.
	 */
	readonly childrenInclusion?: TreeChildrenInclusion<T>;

	/**
	 * Whether an option sits somewhere under a branch. A folded branch shows how many of its
	 * descendants are selected, and a generator fetching children on unfold has to answer for the
	 * ones not loaded yet. Left out, only the children the tree holds are counted.
	 */
	isDescendant?(option: T, ancestor: T): boolean;
}
