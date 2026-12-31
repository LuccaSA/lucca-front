/**
 * Available TimelineStepComponent states
 */
export const TIMELINE_STEP_STATE = ['warning', 'critical'] as const;
export type TimelineStepState = (typeof TIMELINE_STEP_STATE)[number];

/**
 * Position of a step relative to the current step of its timeline
 */
export type TimelineStepProgress = 'past' | 'current' | 'future';
