import { Component } from '@angular/core';
import { CardActionDirective, CardComponent } from '@lucca-front/ng/card';

@Component({
	selector: 'app-goal-card',
	imports: [CardComponent, CardActionDirective],
	template: `
		<lu-card>
			<a luCardAction [routerLink]="goal.id">{{ goal.name }}</a>
			<div>{{ goal.dueDate }}</div>
		</lu-card>
	`,
})
export class GoalCardComponent {}
