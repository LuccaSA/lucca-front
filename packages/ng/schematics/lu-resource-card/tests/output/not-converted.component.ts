import { Component } from '@angular/core';
import { ResourceCardButtonComponent, ResourceCardComponent, ResourceCardLinkComponent } from '@lucca-front/ng/resource-card';

@Component({
	selector: 'app-not-converted',
	imports: [ResourceCardComponent, ResourceCardLinkComponent, ResourceCardButtonComponent],
	template: `
		<lu-resource-card>
			{{ contract.name }}
			<div resourceCardContent>Depuis le {{ contract.start }}</div>
		</lu-resource-card>

		<lu-resource-card size="S">
			<div class="skeleton-item" style="inline-size: 5rem"></div>
			<span resourceCardContent class="skeleton-item"></span>
		</lu-resource-card>

		<lu-resource-card>
			<ng-content />
			<ng-container resourceCardContent><ng-content select="[content]" /></ng-container>
		</lu-resource-card>

		<lu-resource-card>
			<a luResourceCardAction routerLink="expenses">Notes de frais</a>
			<lu-numeric-badge [value]="pending" />
		</lu-resource-card>

		<lu-resource-card>
			<a luResourceCardAction routerLink="modules" disabled>Module non activé</a>
		</lu-resource-card>

		<lu-resource-card>
			<button type="button" luResourceCardAction [disabled]="!enabled" (click)="open()">Exporter</button>
		</lu-resource-card>

		<lu-resource-card>
			<a luResourceCardAction [routerLink]="doc.id">{{ doc.name }}</a>
			<button type="button" luButton="ghost" resourceCardAction (click)="delete(doc)">
				<lu-icon icon="trashDelete" alt="Supprimer" />
			</button>
		</lu-resource-card>

		<lu-resource-card>
			<a luResourceCardAction routerLink="activities">Activités</a>
			<ng-container ngProjectAs="[resourceCardAction]">
				<button type="button" luButton="ghost" [luDropdown]="menu">Actions</button>
			</ng-container>
		</lu-resource-card>

		<lu-resource-card>
			<a luResourceCardAction routerLink="goals">Objectifs</a>
			<ng-container resourceCardInfos>
				<app-period-select [control]="periodControl" />
			</ng-container>
		</lu-resource-card>

		<lu-resource-card grid>
			<a luResourceCardAction routerLink="planning">Planning</a>
		</lu-resource-card>

		<lu-resource-card cdkDrag>
			<a luResourceCardAction routerLink="steps">Étapes</a>
		</lu-resource-card>

		<lu-resource-card>
			<ng-container>
				<a luResourceCardAction routerLink="archives">Archives</a>
			</ng-container>
		</lu-resource-card>
	`,
})
export class NotConvertedComponent {}
