import { Component } from '@angular/core';
import { ResourceCardComponent, ResourceCardLinkComponent, ResourceCardWrapperComponent } from '@lucca-front/ng/resource-card';
import { CardActionDirective, CardComponent, CardWrapperComponent } from '@lucca-front/ng/card';

@Component({
	selector: 'app-wrapper',
	imports: [ResourceCardComponent, ResourceCardWrapperComponent, ResourceCardLinkComponent, CardComponent, CardWrapperComponent, CardActionDirective],
	template: `
		<lu-card-wrapper grid size="S">
			@for (goal of goals; track goal.id) {
				<lu-card>
					<a luCardAction [routerLink]="goal.id">{{ goal.name }}</a>
				</lu-card>
			}
		</lu-card-wrapper>

		<lu-resource-card-wrapper>
			<lu-resource-card>
				<a luResourceCardAction routerLink="absences">Absences</a>
			</lu-resource-card>
			<lu-resource-card>
				<a luResourceCardAction routerLink="expenses" disabled>Notes de frais</a>
			</lu-resource-card>
		</lu-resource-card-wrapper>

		<lu-resource-card-wrapper draggable cdkDropList (cdkDropListDropped)="drop($event)">
			@for (step of steps; track step.id) {
				<lu-resource-card cdkDrag>
					<a luResourceCardAction [routerLink]="step.id">{{ step.name }}</a>
				</lu-resource-card>
			}
		</lu-resource-card-wrapper>
	`,
})
export class WrapperComponent {}
