export type TreeGroupingFn<T> = (value: T, array: T[]) => T | null;

export interface TreeNode<T> {
	node: T;
	children?: TreeNode<T>[];

	/**
	 * Whether the branch can be unfolded even though it holds no children yet, for a tree whose
	 * children are fetched when their parent is unfolded. Left out, a branch is foldable only
	 * once it actually has children.
	 */
	expandable?: boolean;

	/**
	 * Forces the branch open, whatever the user did with its chevron — a search unfolding the
	 * branches it matched inside. Left out, only the chevron decides.
	 */
	expanded?: boolean;

	/**
	 * The children are on their way, for a tree that fetches them on unfold: an unfolded branch
	 * shows a loading row where they will appear.
	 */
	loading?: boolean;

	/**
	 * Internal: the node is listed during a search only to hold the nodes the clue matched below it,
	 * not because the clue matched it. The highlight a new search sets passes over it to the first
	 * match, which is what Enter is expected to pick; the arrow keys still reach it.
	 */
	ɵsearchContext?: boolean;

	/**
	 * Internal: the node is displayed without its children, which it still selects (eg. the "My department" option).
	 */
	ɵcollapsed?: boolean;
}
