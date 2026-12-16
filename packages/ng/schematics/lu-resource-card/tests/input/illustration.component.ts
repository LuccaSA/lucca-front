import { Component } from '@angular/core';
import { BubbleIconComponent } from '@lucca-front/ng/bubble-icon';
import { ResourceCardComponent, ResourceCardLinkComponent } from '@lucca-front/ng/resource-card';

@Component({
	selector: 'app-illustration',
	imports: [ResourceCardComponent, ResourceCardLinkComponent, BubbleIconComponent],
	template: `
		<lu-resource-card>
			<lu-bubble-icon resourceCardIllustration icon="moneyWallet" />
			<a luResourceCardAction routerLink="advances">Avances</a>
		</lu-resource-card>

		<lu-resource-card size="S">
			<ng-container resourceCardIllustration>
				<lu-bubble-icon [icon]="icon" />
			</ng-container>
			<a luResourceCardAction routerLink="expenses">Notes de frais</a>
		</lu-resource-card>

		<lu-resource-card>
			<lu-bubble-icon resourceCardIllustration icon="peopleTeacher" palette="success" />
			<a luResourceCardAction routerLink="trainings">Formations</a>
		</lu-resource-card>

		<lu-resource-card>
			<lu-bubble-icon resourceCardIllustration icon="fileContract" bubbleDirection="left" alt="" />
			<a luResourceCardAction routerLink="contracts">Contrats</a>
		</lu-resource-card>

		<lu-resource-card>
			<ng-container resourceCardIllustration>
				<img src="logo.svg" alt="" width="24" height="24" />
			</ng-container>
			<a luResourceCardAction routerLink="providers">Prestataires</a>
		</lu-resource-card>

		<lu-resource-card>
			<lu-bubble-icon resourceCardIllustration icon="{{ module.icon }}" />
			<a luResourceCardAction [routerLink]="module.id">{{ module.name }}</a>
		</lu-resource-card>

		<lu-resource-card>
			@if (showIcon) {
				<lu-bubble-icon resourceCardIllustration icon="calendar" />
			}
			<a luResourceCardAction routerLink="planning">Planning</a>
		</lu-resource-card>
	`,
})
export class IllustrationComponent {}
