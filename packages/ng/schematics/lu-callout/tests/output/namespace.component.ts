import { Component } from '@angular/core';
import * as Callouts from '@lucca-front/ng/callout';

@Component({
	selector: 'app-namespace',
	template: `<lu-callout-popover /><lu-callout palette="success">{{ message }}</lu-callout>`,
	imports: [Callouts.CalloutPopoverComponent],
})
export class NamespaceComponent {}
