import { InjectionToken } from '@angular/core';

/**
 * Source of randomness for purely visual variations (e.g. the bubble icon direction). Provide a constant function to get a stable rendering.
 */
export const LU_RANDOM = new InjectionToken<() => number>('LU_RANDOM', {
	factory: () => Math.random,
});
