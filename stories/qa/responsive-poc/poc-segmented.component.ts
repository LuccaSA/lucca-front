import { booleanAttribute, ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SegmentedControlComponent, SegmentedControlFilterComponent } from '@lucca-front/ng/segmented-control';
import { PocStatesDirective } from './poc-states.directive';

/**
 * POC — not meant to be merged as is.
 * The same segmented control in every story, with labels long enough to need some width.
 */
@Component({
	selector: 'poc-segmented',
	encapsulation: ViewEncapsulation.None,
	imports: [FormsModule, SegmentedControlComponent, SegmentedControlFilterComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [PocStatesDirective],
	host: { class: 'pocSegmented' },
	template: `
		<lu-segmented-control [vertical]="vertical()" ariaLabel="Période" [(ngModel)]="value">
			<lu-segmented-control-filter label="Aujourd’hui" value="day" />
			<lu-segmented-control-filter label="Cette semaine" value="week" />
			<lu-segmented-control-filter label="Ce mois-ci" value="month" />
			<lu-segmented-control-filter label="Cette année" value="year" />
		</lu-segmented-control>
	`,
})
export class PocSegmentedComponent {
	/**
	 * Forces the vertical display (mod-vertical)
	 */
	readonly vertical = input(false, { transform: booleanAttribute });

	value = 'week';
}
