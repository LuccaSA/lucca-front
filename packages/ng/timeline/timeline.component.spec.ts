import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { OverlayContainer } from '@angular/cdk/overlay';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { of } from 'rxjs';
import { TimelineStepComponent } from './timeline-step/timeline-step.component';
import { TimelineComponent } from './timeline.component';
import { LuTimelineLabel } from './timeline.translate';

// Fixed labels, so that the tests check which label is picked and filled, whatever the wording synced from Lokalise
const intl: LuTimelineLabel = {
	past: 'done',
	future: 'next',
	automatic: 'Automatic step',
	automaticTodoDate: 'Automatic step, to be done before {{date}}',
	automaticDoneDate: 'Automatic step, done on {{date}}',
	todoAssigneeAndDate: 'To be done by {{assignee}} before {{date}}',
	todoAssignee: 'To be done by {{assignee}}',
	todoDate: 'To be done before {{date}}',
	doneAssigneeAndDate: 'Done by {{assignee}} on {{date}}',
	doneAssignee: 'Done by {{assignee}}',
	doneDate: 'Done on {{date}}',
	warning: 'Late',
	critical: 'Failed',
	criticalDate: 'Failed on {{date}}',
	foldedSteps: '{{count}} completed steps',
};

interface Step {
	label: string;
	assignee?: string;
	date?: Date;
	automatic?: boolean;
	description?: string;
	state?: 'warning' | 'critical';
}

@Component({
	selector: 'lu-timeline-host',
	imports: [TimelineComponent, TimelineStepComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<lu-timeline [current]="current()" [horizontal]="horizontal()" [collapsable]="collapsable()" [intl]="intl">
			@for (step of steps(); track step.label) {
				<lu-timeline-step [label]="step.label" [assignee]="step.assignee" [date]="step.date" [automatic]="step.automatic" [description]="step.description" [state]="step.state">
					<button type="button" class="action">{{ step.label }} action</button>
				</lu-timeline-step>
			}
		</lu-timeline>
	`,
})
class TimelineHostComponent {
	readonly intl = intl;
	readonly current = signal(2);
	readonly horizontal = signal(false);
	readonly collapsable = signal(false);
	readonly steps = signal<Step[]>([
		{ label: 'Step 1', assignee: 'Paul', date: new Date(2026, 2, 12) },
		{ label: 'Step 2', assignee: 'Marie', date: new Date(2026, 2, 18), description: 'Some description' },
		{ label: 'Step 3', automatic: true },
	]);
}

describe(TimelineComponent.name, () => {
	function setup() {
		const fixture = TestBed.createComponent(TimelineHostComponent);
		fixture.detectChanges();
		const items = () => Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('ol.timeline2-list > li.timeline2-step'));
		const update = (fn: (host: TimelineHostComponent) => void) => {
			fn(fixture.componentInstance);
			fixture.detectChanges();
		};
		return { fixture, items, update };
	}

	it('should render one list item per step, without the step host elements', () => {
		const { fixture, items } = setup();

		expect(items().length).toBe(3);
		expect(fixture.nativeElement.querySelector('lu-timeline-step')).toBeNull();
	});

	it('should mark each step as past, current or future', () => {
		const { items } = setup();

		expect(items().map((item) => item.className)).toEqual(['timeline2-step is-past', 'timeline2-step is-current', 'timeline2-step is-future']);
		expect(items().map((item) => item.getAttribute('aria-current'))).toEqual([null, 'step', null]);
	});

	it('should render past and future steps as a button with their hidden progress', () => {
		const { items } = setup();
		const [past, , future] = items();

		expect(past.children.length).toBe(1);
		expect(past.querySelector('button.timeline2-step-label')?.textContent?.trim()).toBe('Step 1, done');
		expect(future.querySelector('button.timeline2-step-label .pr-u-mask')?.textContent).toBe(', next');
		expect(past.querySelector('.action')).toBeNull();
	});

	it('should render the label, detail, description and action of the current step', () => {
		const { items } = setup();
		const current = items()[1];

		expect(current.querySelector('button')?.classList.contains('action')).toBe(true);
		expect(current.querySelector('span.timeline2-step-label')?.textContent).toBe('Step 2');
		expect(current.querySelector('p.timeline2-step-detail')?.textContent).toBe('To be done by Marie before 3/18/2026');
		expect(current.querySelector('div.timeline2-step-description')?.textContent).toBe('Some description');
		expect(current.querySelector('button.action')?.textContent).toBe('Step 2 action');
	});

	it('should leave out the detail and the description of the current step when they are empty', () => {
		const { items, update } = setup();

		update((host) => {
			host.current.set(1);
			host.steps.update(([first, ...others]) => [{ label: first.label }, ...others]);
		});

		expect(items()[0].querySelector('.timeline2-step-detail')).toBeNull();
		expect(items()[0].querySelector('.timeline2-step-description')).toBeNull();
	});

	it('should replace the assignee with the automatic label, and keep the date', () => {
		const { items, update } = setup();

		update((host) => host.steps.update(([first, second, third]) => [first, { ...second, automatic: true }, third]));

		expect(items()[1].querySelector('.timeline2-step-detail')?.textContent).toBe('Automatic step, to be done before 3/18/2026');
	});

	it('should show the automatic label alone when the step has no date', () => {
		const { items, update } = setup();

		update((host) => host.steps.update(([first, second, third]) => [first, { label: second.label, automatic: true }, third]));

		expect(items()[1].querySelector('.timeline2-step-detail')?.textContent).toBe('Automatic step');
	});

	it('should show the date of the failure in place of the detail of a failed current step', () => {
		const { items, update } = setup();

		update((host) => host.steps.update(([first, second, third]) => [first, { ...second, state: 'critical' }, third]));

		expect(items()[1].querySelector('.timeline2-step-detail')?.textContent).toBe('Failed on 3/18/2026');
	});

	it('should show the state of the current step in a status badge', () => {
		const { items, update } = setup();

		update((host) => host.steps.update(([first, second, third]) => [first, { ...second, state: 'warning' }, third]));

		const badge = items()[1].querySelector('.timeline2-step-label .statusBadge');
		expect(badge?.textContent?.trim()).toBe('Late');
		expect(badge?.classList.contains('palette-warning')).toBe(true);
	});

	it('should move the action with the current step', () => {
		const { items, update } = setup();

		update((host) => host.current.set(3));

		expect(items()[1].querySelector('.action')).toBeNull();
		expect(items()[2].querySelector('button.action')?.textContent).toBe('Step 3 action');
	});

	it('should render a past or future step without detail nor description as plain text', () => {
		const { items, update } = setup();

		update((host) => host.steps.update(([first, second, third]) => [{ label: first.label }, second, third]));

		expect(items()[0].querySelector('button')).toBeNull();
		expect(items()[0].querySelector('span.timeline2-step-label')?.textContent?.trim()).toBe('Step 1, done');
	});

	it('should detail the current step next to the list in horizontal, with only its label in the list', () => {
		const { fixture, items, update } = setup();

		update((host) => host.horizontal.set(true));

		const detail = fixture.nativeElement.querySelector('.timeline2.mod-horizontal > ol.timeline2-list + .timeline2-current');
		expect(items()[1].children.length).toBe(1);
		expect(items()[1].querySelector('span.timeline2-step-label')?.textContent).toBe('Step 2');
		expect(detail.querySelector('.timeline2-step-label')?.textContent).toBe('Step 2');
		expect(detail.querySelector('.timeline2-step-detail')?.textContent).toBe('To be done by Marie before 3/18/2026');
		expect(fixture.nativeElement.querySelectorAll('button.action').length).toBe(1);
		expect(detail.querySelector('button.action')?.textContent).toBe('Step 2 action');
	});

	it('should be horizontal below the S breakpoint, without the input', () => {
		TestBed.overrideProvider(BreakpointObserver, { useValue: { observe: () => of({ matches: true, breakpoints: {} }) } });
		const { fixture } = setup();

		expect(fixture.nativeElement.querySelector('.timeline2.mod-horizontal > ol.timeline2-list + .timeline2-current')).not.toBeNull();
	});

	describe('collapsable', () => {
		const sixSteps = Array.from({ length: 6 }, (_, index) => ({ label: `Step ${index + 1}` }));
		const labels = (items: HTMLElement[]) => items.map((item) => item.querySelector('.timeline2-step-label')?.textContent?.trim());

		it('should fold the past steps between the first step and the current one behind a toggle', () => {
			const { items, update } = setup();

			update((host) => {
				host.collapsable.set(true);
				host.steps.set(sixSteps);
				host.current.set(5);
			});

			expect(labels(items())).toEqual(['Step 1, done', '3 completed steps', 'Step 5', 'Step 6, next']);
			expect(items()[1].className).toBe('timeline2-step mod-fold');
			expect(items()[1].querySelector('button')?.getAttribute('aria-expanded')).toBe('false');
		});

		it('should unfold the past steps when the toggle is clicked', () => {
			const { items, update, fixture } = setup();

			update((host) => {
				host.collapsable.set(true);
				host.steps.set(sixSteps);
				host.current.set(5);
			});
			items()[1].querySelector('button')?.click();
			fixture.detectChanges();

			expect(labels(items())).toEqual(['Step 1, done', '3 completed steps', 'Step 2, done', 'Step 3, done', 'Step 4, done', 'Step 5', 'Step 6, next']);
			expect(items()[1].classList.contains('is-expanded')).toBe(true);
			expect(items()[1].querySelector('button')?.getAttribute('aria-expanded')).toBe('true');
		});

		it.each([
			['5 steps at most', { steps: 5, current: 5, horizontal: false }],
			['less than 2 past steps to fold', { steps: 6, current: 3, horizontal: false }],
			['horizontal', { steps: 6, current: 5, horizontal: true }],
		])('should not fold with %s', (_, { steps, current, horizontal }) => {
			const { fixture, items, update } = setup();

			update((host) => {
				host.collapsable.set(true);
				host.steps.set(sixSteps.slice(0, steps));
				host.current.set(current);
				host.horizontal.set(horizontal);
			});

			expect(fixture.nativeElement.querySelector('.mod-fold')).toBeNull();
			expect(items().length).toBe(steps);
		});
	});

	it('should show the detail of a past step in a popover opened on focus, worded in the past', fakeAsync(() => {
		const { fixture, items } = setup();
		const trigger = items()[0].querySelector<HTMLButtonElement>('button.timeline2-step-label');

		trigger?.dispatchEvent(new FocusEvent('focus'));
		tick(300);
		fixture.detectChanges();

		const popover = TestBed.inject(OverlayContainer).getContainerElement().querySelector('.timeline2_popover');
		expect(trigger?.getAttribute('aria-expanded')).toBe('true');
		expect(popover?.querySelector('.timeline2_popover-heading')?.textContent).toBe('Step 1');
		expect(popover?.querySelector('.timeline2_popover-detail')?.textContent).toBe('Done by Paul on 3/12/2026');
	}));
});
