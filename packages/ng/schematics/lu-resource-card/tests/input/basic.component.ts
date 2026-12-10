import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ResourceCardButtonComponent, ResourceCardComponent, ResourceCardLinkComponent } from '@lucca-front/ng/resource-card';

@Component({
	selector: 'app-basic',
	imports: [ResourceCardComponent, ResourceCardLinkComponent, ResourceCardButtonComponent, RouterLink],
	template: `
		<lu-resource-card headingLevel="2" size="S" data-testid="goal">
			<a luResourceCardAction [routerLink]="['goals', goal.id]">{{ goal.name }}</a>
			<div resourceCardContent>{{ goal.dueDate }}</div>
		</lu-resource-card>

		<lu-resource-card [headingLevel]="level" [size]="size">
			<button type="button" luResourceCardAction luTooltip (click)="open()">Ouvrir</button>
			<ng-container resourceCardContent>4 sessions</ng-container>
		</lu-resource-card>

		<lu-resource-card *featureFlagEnabled="flag">
			<a luResourceCardAction href="/docs">Documents</a>
		</lu-resource-card>

		<lu-resource-card class="goalCard" [style.--components-resourceCard-layout-content-paddingBlockStart]="'0'">
			<a luResourceCardAction routerLink="settings">Paramètres</a>
		</lu-resource-card>
	`,
})
export class BasicComponent {}
