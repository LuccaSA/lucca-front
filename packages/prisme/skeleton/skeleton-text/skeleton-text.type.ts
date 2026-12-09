/**
 * Available SkeletonTextComponent text styles: a body size or a heading, like the pr-u-body* and pr-u-h* utilities
 */
export const SKELETON_TEXT_STYLE = ['bodyXS', 'bodyS', 'bodyM', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const;
export type SkeletonTextStyle = (typeof SKELETON_TEXT_STYLE)[number];

/**
 * SkeletonTextComponent width: any CSS length, or 'random' for a random width between 33% and 66%
 */
// `string & {}` keeps 'random' in the autocompletion while accepting any CSS length
export type SkeletonTextWidth = 'random' | (string & {});

/**
 * Available SkeletonTextComponent alignments
 */
export const SKELETON_TEXT_ALIGN = ['start', 'center', 'end'] as const;
export type SkeletonTextAlign = (typeof SKELETON_TEXT_ALIGN)[number];
