import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, contentChildren, input, signal, ViewEncapsulation } from '@angular/core';
import { injectMediaMinBreakpoint, intlInputOptions, IntlParamsPipe, luBooleanAttribute, luNumberAttribute, PortalDirective } from '@lucca-front/ng/core';
import { TimelineStepProgress } from './timeline-step.type';
import { TimelineStepComponent } from './timeline-step/timeline-step.component';
import { LU_TIMELINE_TRANSLATIONS } from './timeline.translate';

@Component({
	selector: 'lu-timeline',
	templateUrl: './timeline.component.html',
	styleUrl: './timeline.component.scss',
	encapsulation: ViewEncapsulation.None,
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [NgTemplateOutlet, PortalDirective, IntlParamsPipe],
	host: {
		class: 'timeline2',
		'[class.mod-horizontal]': 'isHorizontal()',
	},
})
export class TimelineComponent {
	protected readonly steps = contentChildren(TimelineStepComponent);

	/**
	 * Overrides the default translations.
	 */
	readonly intl = input(...intlInputOptions(LU_TIMELINE_TRANSLATIONS));

	/**
	 * Displays the timeline horizontally on every screen: steps shrink to their dots. Below the S breakpoint, it is always horizontal.
	 */
	readonly horizontal = input(false, { transform: luBooleanAttribute });

	/**
	 * Position of the current step, starting at 1. Steps before it are past, steps after it are to come.
	 */
	readonly current = input(1, { transform: luNumberAttribute });

	/**
	 * Folds the past steps behind a toggle, in vertical with more than 5 steps. The first and current steps stay visible.
	 */
	readonly collapsable = input(false, { transform: luBooleanAttribute });

	// The timeline is always horizontal on small screens, as the guideline asks
	readonly #smallScreen = injectMediaMinBreakpoint('S', true);

	protected readonly isHorizontal = computed(() => this.horizontal() || !!this.#smallScreen());

	// Past steps between the first step and the current one, folded behind the toggle (0 when there is no fold)
	protected readonly foldCount = computed(() => {
		const count = this.current() - 2;
		return this.collapsable() && !this.isHorizontal() && this.steps().length > 5 && count >= 2 ? count : 0;
	});

	protected readonly expanded = signal(false);

	// In horizontal, the current step is detailed next to the dots, out of the list
	protected readonly currentStep = computed(() => this.steps()[this.current() - 1] ?? null);

	protected isFolded(index: number): boolean {
		return !this.expanded() && index >= 1 && index <= this.foldCount();
	}

	protected progressOf(index: number): TimelineStepProgress {
		const position = index + 1;
		const current = this.current();
		return position < current ? 'past' : position === current ? 'current' : 'future';
	}
}
