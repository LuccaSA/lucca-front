/**
 * Available ChipsInputComponent types
 */
export const CHIPS_INPUT_TYPE = ['text', 'email'] as const;
export type ChipsInputType = (typeof CHIPS_INPUT_TYPE)[number];
