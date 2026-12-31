import { Component } from '@angular/core';
import { CalloutComponent } from '@lucca-front/ng/callout';

@Component({
	selector: 'app-inline',
	imports: [CalloutComponent],
	template: `<lu-callout palette="success">Saved</lu-callout>`,
})
export class InlineComponent {}
