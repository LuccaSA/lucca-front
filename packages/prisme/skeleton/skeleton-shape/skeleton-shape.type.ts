/**
 * Available SkeletonShapeComponent shapes
 */
export const SKELETON_SHAPE = ['square', 'circle'] as const;
export type SkeletonShape = (typeof SKELETON_SHAPE)[number];

/**
 * Available SkeletonShapeComponent Sizes
 */
export const SKELETON_SHAPE_SIZE = ['XS', 'S', 'M', 'L', 'XL', 'XXL'] as const;
export type SkeletonShapeSize = (typeof SKELETON_SHAPE_SIZE)[number];
