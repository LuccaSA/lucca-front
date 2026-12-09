import { Component } from '@angular/core';
import { ResourceCardWrapperComponent } from '@lucca-front/ng/resource-card';

@Component({
	selector: 'app-card-shell',
	imports: [ResourceCardWrapperComponent],
	template: `
		<lu-resource-card-wrapper>
			<ng-content />
		</lu-resource-card-wrapper>
	`,
})
export class CardShellComponent {}
