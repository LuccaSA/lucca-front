/**
 * Available ResourceCard Types
 */

/**
 * @deprecated since 22.2.0; use CARD_HEADING_LEVEL.
 */
export const RESOURCE_CARD_HEADING_LEVEL = ['1', '2', '3', '4', '5', '6'] as const;
/**
 * @deprecated since 22.2.0; use CardHeadingLevel.
 */
export type ResourceCardHeadingLevel = (typeof RESOURCE_CARD_HEADING_LEVEL)[number];

/**
 * @deprecated since 22.2.0; use CARD_SIZE.
 */
export const RESOURCE_CARD_SIZE = ['S'] as const;
/**
 * @deprecated since 22.2.0; use CardSize.
 */
export type ResourceCardSize = (typeof RESOURCE_CARD_SIZE)[number];
