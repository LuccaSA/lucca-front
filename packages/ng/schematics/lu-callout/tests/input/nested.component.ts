import { Component } from '@angular/core';

@Component({
	selector: 'app-nested',
	template: `<div class="callout palette-neutral">
		<div class="callout-content">
			<div class="callout-content-description">
				<div class="callout palette-warning">{{ warning }}</div>
			</div>
		</div>
	</div>`,
	imports: [],
})
export class NestedComponent {}
