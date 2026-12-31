import { Component } from '@angular/core';
import { CalloutComponent } from '@lucca-front/ng/callout';

@Component({
	selector: 'app-nested',
	template: `<div class="callout palette-neutral">
		<div class="callout-content">
			<div class="callout-content-description">
				<lu-callout palette="warning">{{ warning }}</lu-callout>
			</div>
		</div>
	</div>`,
	imports: [CalloutComponent],
})
export class NestedComponent {}
