import { Component } from '@angular/core';
import { BubbleIconComponent } from '@lucca-front/ng/bubble-icon';
import { CardActionDirective, CardComponent } from '@lucca-front/ng/card';

@Component({
	selector: 'app-illustration',
	imports: [CardComponent, CardActionDirective, BubbleIconComponent],
	template: `
		<lu-card bubbleIcon="moneyWallet">
			<a luCardAction routerLink="advances">Avances</a>
		</lu-card>

		<lu-card size="S" [bubbleIcon]="icon">
			<a luCardAction routerLink="expenses">Notes de frais</a>
		</lu-card>

		<lu-card>
			<lu-bubble-icon cardHeaderStartSlot icon="peopleTeacher" palette="success" />
			<a luCardAction routerLink="trainings">Formations</a>
		</lu-card>

		<lu-card>
			<lu-bubble-icon cardHeaderStartSlot icon="fileContract" bubbleDirection="left" alt="" />
			<a luCardAction routerLink="contracts">Contrats</a>
		</lu-card>

		<lu-card>
			<ng-container cardHeaderStartSlot>
				<img src="logo.svg" alt="" width="24" height="24" />
			</ng-container>
			<a luCardAction routerLink="providers">Prestataires</a>
		</lu-card>

		<lu-card bubbleIcon="{{ module.icon }}">
			<a luCardAction [routerLink]="module.id">{{ module.name }}</a>
		</lu-card>

		<lu-card>
			@if (showIcon) {
				<lu-bubble-icon cardHeaderStartSlot icon="calendar" />
			}
			<a luCardAction routerLink="planning">Planning</a>
		</lu-card>
	`,
})
export class IllustrationComponent {}
