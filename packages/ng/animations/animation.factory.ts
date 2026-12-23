import { AnimationTriggerMetadata, trigger } from '@angular/animations';
import { luFadingAnimation } from './fade.animation';
import { luScalingAnimation } from './scale.animation';
import { luSlidingAnimation } from './slide.animation';

/**
 * @deprecated since 22.3.0: `@angular/animations` is deprecated by Angular; this export will be removed in 23.0.0. Use the `pr-u-animated*` utility classes with Angular's `animate.enter` / `animate.leave`.
 */
export type LuAnimationType = 'scale' | 'slide' | 'fade';
/**
 * @deprecated since 22.3.0: `@angular/animations` is deprecated by Angular; this export will be removed in 23.0.0. Set the duration of the `pr-u-animated*` utility classes with `--commons-animations-duration` or `.mod-animation-duration-fast` / `.mod-animation-duration-slow`.
 */
export const LU_DEFAULT_ANIMATION_TIMING = '250ms 0ms ease-out';

/**
 * @deprecated since 22.3.0: `@angular/animations` is deprecated by Angular; this export will be removed in 23.0.0. Use `animate.enter="pr-u-animatedFadeIn"` and `animate.leave="pr-u-animatedFadeOut"`.
 */
export function luFadeAnimationFactory(
	animationInTiming: string = LU_DEFAULT_ANIMATION_TIMING,
	animationOutTiming: string = LU_DEFAULT_ANIMATION_TIMING,
	triggerName = 'fadeAnimation',
): AnimationTriggerMetadata {
	return trigger(triggerName, [...luFadingAnimation(animationInTiming, animationOutTiming)]);
}
/**
 * @deprecated since 22.3.0: `@angular/animations` is deprecated by Angular; this export will be removed in 23.0.0. Use `animate.enter="pr-u-animatedScaleIn<Direction>"` and `animate.leave="pr-u-animatedScaleOut<Direction>"`, with `Top`, `Right`, `Bottom` or `Left` as direction: they scale without fading. Without direction, use `pr-u-animatedZoomIn` and `pr-u-animatedZoomOut`, which scale and fade.
 */
export function luScaleAnimationFactory(
	animationInTiming: string = LU_DEFAULT_ANIMATION_TIMING,
	animationOutTiming: string = LU_DEFAULT_ANIMATION_TIMING,
	triggerName = 'scaleAnimation',
): AnimationTriggerMetadata {
	return trigger(triggerName, [...luScalingAnimation(animationInTiming, animationOutTiming)]);
}
/**
 * @deprecated since 22.3.0: `@angular/animations` is deprecated by Angular; this export will be removed in 23.0.0. Use `animate.enter="pr-u-animatedSlideIn<Direction>"` and `animate.leave="pr-u-animatedSlideOut<Direction>"`, with `Top`, `Right`, `Bottom` or `Left` as direction (`Left` if you set none). `--commons-animations-translate` sets the distance.
 */
export function luSlideAnimationFactory(
	animationInTiming: string = LU_DEFAULT_ANIMATION_TIMING,
	animationOutTiming: string = LU_DEFAULT_ANIMATION_TIMING,
	triggerName = 'slideAnimation',
): AnimationTriggerMetadata {
	return trigger(triggerName, [...luSlidingAnimation(animationInTiming, animationOutTiming)]);
}
