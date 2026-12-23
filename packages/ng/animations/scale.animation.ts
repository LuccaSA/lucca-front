import { animate, AnimationMetadata, style, transition } from '@angular/animations';

/**
 * @deprecated since 22.3.0: `@angular/animations` is deprecated by Angular; this export will be removed in 23.0.0. Use `animate.enter="pr-u-animatedScaleIn<Direction>"` and `animate.leave="pr-u-animatedScaleOut<Direction>"`, with `Top`, `Right`, `Bottom` or `Left` as direction: they scale without fading. Without direction, use `pr-u-animatedZoomIn` and `pr-u-animatedZoomOut`, which scale and fade.
 */
export function luScalingAnimation(inTiming: string, outTiming: string): AnimationMetadata[] {
	return [
		transition('void => left', [
			// ---> entering --->
			style({
				transformOrigin: 'left center',
				transform: 'scaleX(0)',
				opacity: '0',
			}),
			animate(
				inTiming,
				style({
					transformOrigin: 'left center',
					transform: 'scaleX(1)',
					opacity: '1',
				}),
			),
		]),
		transition('left => void', [
			// <--- leaving <---
			style({
				transformOrigin: 'left center',
				transform: 'scaleX(1)',
				opacity: '1',
			}),
			animate(
				outTiming,
				style({
					transformOrigin: 'left center',
					transform: 'scaleX(0)',
					opacity: '0',
				}),
			),
		]),

		transition('void => right', [
			// <--- entering <---
			style({
				transformOrigin: 'right center',
				transform: 'scaleX(0)',
				opacity: '0',
			}),
			animate(
				inTiming,
				style({
					transformOrigin: 'right center',
					transform: 'scaleX(1)',
					opacity: '1',
				}),
			),
		]),
		transition('right => void', [
			// ---> leaving --->
			style({
				transformOrigin: 'right center',
				transform: 'scaleX(1)',
				opacity: '1',
			}),
			animate(
				outTiming,
				style({
					transformOrigin: 'right center',
					transform: 'scaleX(0)',
					opacity: '0',
				}),
			),
		]),

		transition('void => top', [
			// \/ entering
			style({
				transformOrigin: 'center top',
				transform: 'scaleY(0)',
				opacity: '0',
			}),
			animate(
				inTiming,
				style({
					transformOrigin: 'center top',
					transform: 'scaleY(1)',
					opacity: '1',
				}),
			),
		]),
		transition('top => void', [
			// /\ leaving
			style({
				transformOrigin: 'center top',
				transform: 'scaleY(1)',
				opacity: '1',
			}),
			animate(
				outTiming,
				style({
					transformOrigin: 'center top',
					transform: 'scaleY(0)',
					opacity: '0',
				}),
			),
		]),

		transition('void => bottom', [
			// /\ entering
			style({
				transformOrigin: 'center bottom',
				transform: 'scaleY(0)',
				opacity: '0',
			}),
			animate(
				inTiming,
				style({
					transformOrigin: 'center bottom',
					transform: 'scaleY(1)',
					opacity: '1',
				}),
			),
		]),
		transition('bottom => void', [
			// \/ leaving
			style({
				transformOrigin: 'center bottom',
				transform: 'scaleY(1)',
				opacity: '1',
			}),
			animate(
				outTiming,
				style({
					transformOrigin: 'center bottom',
					transform: 'scaleY(0)',
					opacity: '0',
				}),
			),
		]),

		transition('void => center, void => *', [
			style({ transformOrigin: 'center', transform: 'scale(0)', opacity: '0' }),
			animate(
				inTiming,
				style({
					transformOrigin: 'center',
					transform: 'scale(1)',
					opacity: '1',
				}),
			),
		]),
		transition('center => void , * => void', [
			style({ transformOrigin: 'center', transform: 'scale(1)', opacity: '1' }),
			animate(
				outTiming,
				style({
					transformOrigin: 'center',
					transform: 'scale(0)',
					opacity: '0',
				}),
			),
		]),
	];
}
