import { Component } from '@angular/core';
import { CardWrapperComponent } from '@lucca-front/ng/card';
import { GoalCardComponent } from './goal-card.component';

@Component({
	selector: 'app-goal-list',
	imports: [CardWrapperComponent, GoalCardComponent],
	template: `
		<lu-card-wrapper grid>
			@for (goal of goals; track goal.id) {
				<app-goal-card [goal]="goal" />
			}
		</lu-card-wrapper>
	`,
})
export class GoalListComponent {}
