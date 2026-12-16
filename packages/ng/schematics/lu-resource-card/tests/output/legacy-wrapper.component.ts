import { Component } from '@angular/core';

@Component({
	selector: 'app-legacy-wrapper',
	standalone: false,
	template: `
		<lu-card-wrapper>
			<app-goal-card />
		</lu-card-wrapper>
	`,
})
export class LegacyWrapperComponent {}
