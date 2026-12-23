import { Component } from '@angular/core';
import * as Callouts from '@lucca-front/ng/callout';

@Component({
	selector: 'app-namespace',
	template: `<lu-callout-popover /><div class="callout palette-success">{{ message }}</div>`,
	imports: [Callouts.CalloutPopoverComponent],
})
export class NamespaceComponent {}
