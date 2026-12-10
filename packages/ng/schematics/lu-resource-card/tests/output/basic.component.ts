import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CardActionDirective, CardComponent } from '@lucca-front/ng/card';

@Component({
	selector: 'app-basic',
	imports: [CardComponent, CardActionDirective, RouterLink],
	template: `
		<lu-card headingLevel="2" size="S" data-testid="goal">
			<a luCardAction [routerLink]="['goals', goal.id]">{{ goal.name }}</a>
			<div>{{ goal.dueDate }}</div>
		</lu-card>

		<lu-card [headingLevel]="level" [size]="size">
			<button type="button" luCardAction luTooltip (click)="open()">Ouvrir</button>
			<ng-container>4 sessions</ng-container>
		</lu-card>

		<lu-card *featureFlagEnabled="flag">
			<a luCardAction href="/docs">Documents</a>
		</lu-card>

		<lu-card class="goalCard" [style.--components-resourceCard-layout-content-paddingBlockStart]="'0'">
			<a luCardAction routerLink="settings">Paramètres</a>
		</lu-card>
	`,
})
export class BasicComponent {}
