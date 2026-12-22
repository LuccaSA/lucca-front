import { Component } from '@angular/core';
import { CardComponent } from '@lucca-front/ng/card';
import { CardActionDirective as Action } from '@lucca-front/ng/card';
import { ResourceCardComponent } from '@lucca-front/ng/resource-card';
import { ResourceCardLinkComponent } from '@lucca-front/ng/resource-card';

@Component({
	selector: 'app-split-imports',
	template: `<lu-resource-card><a href="/home" luResourceCardAction>Home</a></lu-resource-card>`,
	imports: [CardComponent, Action, ResourceCardComponent, ResourceCardLinkComponent],
})
export class SplitImportsComponent {}
