import { Component } from '@angular/core';
import { ResourceCardComponent, ResourceCardLinkComponent, ResourceCardWrapperComponent } from '@lucca-front/ng/resource-card';
import { LibCardComponent } from 'some-library';

@Component({
	selector: 'app-unknown-tag',
	imports: [ResourceCardWrapperComponent, ResourceCardComponent, ResourceCardLinkComponent, LibCardComponent],
	template: `
		<lu-resource-card-wrapper>
			<lu-resource-card>
				<a luResourceCardAction routerLink="known">Connue</a>
			</lu-resource-card>
			<lib-card />
		</lu-resource-card-wrapper>
	`,
})
export class UnknownTagComponent {}
