/**
 * Available TimelineStepComponent states
 */
export const TIMELINE_STEP_STATE = ['warning', 'critical'] as const;
export type TimelineStepState = (typeof TIMELINE_STEP_STATE)[number];
