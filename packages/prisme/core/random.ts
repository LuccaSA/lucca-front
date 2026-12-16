import { inject, InjectionToken } from '@angular/core';

/**
 * Source of randomness for purely visual variations (e.g. the bubble icon direction). Provide a constant function to get a stable rendering.
 */
export const LU_RANDOM = new InjectionToken<() => number>('LU_RANDOM', {
	factory: () => Math.random,
});

/**
 * @internal
 * Skeleton text widths are drawn in CSS. When an app provides LU_RANDOM to get a stable rendering, the value it gives freezes them too.
 * Returns the random key to set on `--components-skeleton-text-widthRandomKey`, or null to keep the CSS draw.
 */
export function ɵinjectSkeletonWidthRandomKey(): string | null {
	const random = inject(LU_RANDOM);
	return random === Math.random ? null : `fixed ${random()}`;
}
