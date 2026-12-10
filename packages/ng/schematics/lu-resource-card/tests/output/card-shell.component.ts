import { Component } from '@angular/core';
import { CardWrapperComponent } from '@lucca-front/ng/card';

@Component({
	selector: 'app-card-shell',
	imports: [CardWrapperComponent],
	template: `
		<lu-card-wrapper>
			<ng-content />
		</lu-card-wrapper>
	`,
})
export class CardShellComponent {}
