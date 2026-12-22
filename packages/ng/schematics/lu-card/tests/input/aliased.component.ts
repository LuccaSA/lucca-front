import { Component } from '@angular/core';
import { CardComponent as Card } from '@lucca-front/ng/card';
import { ResourceCardComponent, ResourceCardLinkComponent } from '@lucca-front/ng/resource-card';

@Component({
	selector: 'app-aliased',
	template: `<lu-card><a href="/new" luCardAction>New</a></lu-card>
		<lu-resource-card><a href="/old" luResourceCardAction>Old</a></lu-resource-card>`,
	imports: [Card, ResourceCardComponent, ResourceCardLinkComponent],
})
export class AliasedComponent {}
