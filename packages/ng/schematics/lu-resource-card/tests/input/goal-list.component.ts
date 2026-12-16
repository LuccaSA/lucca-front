import { Component } from '@angular/core';
import { ResourceCardWrapperComponent } from '@lucca-front/ng/resource-card';
import { GoalCardComponent } from './goal-card.component';

@Component({
	selector: 'app-goal-list',
	imports: [ResourceCardWrapperComponent, GoalCardComponent],
	template: `
		<lu-resource-card-wrapper grid>
			@for (goal of goals; track goal.id) {
				<app-goal-card [goal]="goal" />
			}
		</lu-resource-card-wrapper>
	`,
})
export class GoalListComponent {}
