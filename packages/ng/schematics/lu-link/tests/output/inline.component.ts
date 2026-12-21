import { Component } from '@angular/core';
import { LuTooltipTriggerDirective } from '@lucca-front/ng/tooltip';
import { LinkComponent } from '@lucca-front/ng/link';

@Component({
	selector: 'app-inline',
	template: `<p>See <a luLink href="/terms">the terms</a>.</p>`,
	imports: [LuTooltipTriggerDirective, LinkComponent],
})
export class InlineComponent {}
