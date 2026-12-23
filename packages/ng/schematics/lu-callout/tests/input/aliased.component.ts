import { Component } from '@angular/core';
import { CalloutComponent as Callout } from '@lucca-front/ng/callout';

@Component({
	selector: 'app-aliased',
	template: `<lu-callout palette="error">New</lu-callout>
		<div class="callout palette-warning">Old</div>`,
	imports: [Callout],
})
export class AliasedComponent {}
