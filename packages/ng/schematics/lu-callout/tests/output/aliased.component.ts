import { Component } from '@angular/core';
import { CalloutComponent as Callout } from '@lucca-front/ng/callout';

@Component({
	selector: 'app-aliased',
	template: `<lu-callout palette="error">New</lu-callout>
		<lu-callout palette="warning">Old</lu-callout>`,
	imports: [Callout],
})
export class AliasedComponent {}
