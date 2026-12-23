import { animate, AnimationMetadata, style, transition } from '@angular/animations';

/**
 * @deprecated since 22.3.0: `@angular/animations` is deprecated by Angular; this export will be removed in 23.0.0. Use `animate.enter="pr-u-animatedSlideIn<Direction>"` and `animate.leave="pr-u-animatedSlideOut<Direction>"`, with `Top`, `Right`, `Bottom` or `Left` as direction (`Left` if you set none). `--commons-animations-translate` sets the distance.
 */
export function luSlidingAnimation(inTiming: string, outTiming: string): AnimationMetadata[] {
	return [
		transition('void => right', [
			// <--- entering <---
			style({
				transformOrigin: 'right center',
				transform: 'translateX(50px)',
				opacity: '0',
			}),
			animate(
				inTiming,
				style({
					transformOrigin: 'right center',
					transform: 'translateX(0)',
					opacity: '1',
				}),
			),
		]),
		transition('right => void', [
			// ---> leaving --->
			style({
				transformOrigin: 'right center',
				transform: 'translateX(0)',
				opacity: '1',
			}),
			animate(
				outTiming,
				style({
					transformOrigin: 'right center',
					transform: 'translateX(50px)',
					opacity: '0',
				}),
			),
		]),

		transition('void => top', [
			// \/ entering
			style({
				transformOrigin: 'center',
				transform: 'translateY(-20px)',
				opacity: '0',
			}),
			animate(
				inTiming,
				style({
					transformOrigin: 'center',
					transform: 'translateY(0)',
					opacity: '1',
				}),
			),
		]),
		transition('top => void', [
			// /\ leaving
			style({
				transformOrigin: 'center',
				transform: 'translateY(0)',
				opacity: '1',
			}),
			animate(
				outTiming,
				style({
					transformOrigin: 'center',
					transform: 'translateY(-20px)',
					opacity: '0',
				}),
			),
		]),

		transition('void => bottom', [
			// /\ entering
			style({
				transformOrigin: 'center',
				transform: 'translateY(20px)',
				opacity: '0',
			}),
			animate(
				inTiming,
				style({
					transformOrigin: 'center',
					transform: 'translateY(0)',
					opacity: '1',
				}),
			),
		]),
		transition('bottom => void', [
			// \/ leaving
			style({
				transformOrigin: 'center',
				transform: 'translateY(0)',
				opacity: '1',
			}),
			animate(
				outTiming,
				style({
					transformOrigin: 'center',
					transform: 'translateY(20px)',
					opacity: '0',
				}),
			),
		]),

		transition('void => left, void => *', [
			// ---> entering --->
			style({
				transformOrigin: 'left center',
				transform: 'translateX(-50px)',
				opacity: '0',
			}),
			animate(
				inTiming,
				style({
					transformOrigin: 'left center',
					transform: 'translateX(0)',
					opacity: '1',
				}),
			),
		]),
		transition('left => void, * => void', [
			// <--- leaving <---
			style({
				transformOrigin: 'left center',
				transform: 'translateX(0)',
				opacity: '1',
			}),
			animate(
				outTiming,
				style({
					transformOrigin: 'left center',
					transform: 'translateX(-50px)',
					opacity: '0',
				}),
			),
		]),
	];
}
