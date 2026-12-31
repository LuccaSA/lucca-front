import { Component } from '@angular/core';
import { LuTooltipTriggerDirective } from '@lucca-front/ng/tooltip';

@Component({
	selector: 'app-inline',
	template: `<p>See <a class="link" href="/terms">the terms</a>.</p>`,
	imports: [LuTooltipTriggerDirective],
})
export class InlineComponent {}
