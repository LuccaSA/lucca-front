import { Component } from '@angular/core';
import { ResourceCardComponent, ResourceCardLinkComponent } from '@lucca-front/ng/resource-card';

@Component({
	selector: 'app-goal-card',
	imports: [ResourceCardComponent, ResourceCardLinkComponent],
	template: `
		<lu-resource-card>
			<a luResourceCardAction [routerLink]="goal.id">{{ goal.name }}</a>
			<div resourceCardContent>{{ goal.dueDate }}</div>
		</lu-resource-card>
	`,
})
export class GoalCardComponent {}
