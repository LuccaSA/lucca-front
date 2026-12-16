import { Component } from '@angular/core';

@Component({
	selector: 'app-legacy-wrapper',
	standalone: false,
	template: `
		<lu-resource-card-wrapper>
			<app-goal-card />
		</lu-resource-card-wrapper>
	`,
})
export class LegacyWrapperComponent {}
