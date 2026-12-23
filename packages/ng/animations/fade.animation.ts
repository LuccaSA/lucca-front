import { animate, AnimationMetadata, style, transition } from '@angular/animations';

/**
 * @deprecated since 22.3.0: `@angular/animations` is deprecated by Angular; this export will be removed in 23.0.0. Use `animate.enter="pr-u-animatedFadeIn"` and `animate.leave="pr-u-animatedFadeOut"`.
 */
export function luFadingAnimation(inTiming: string, outTiming: string): AnimationMetadata[] {
	return [
		transition('void => *', [style({ opacity: '0' }), animate(inTiming, style({ opacity: '1' }))]),
		transition('* => void', [style({ opacity: '1' }), animate(outTiming, style({ opacity: '0' }))]),
	];
}
