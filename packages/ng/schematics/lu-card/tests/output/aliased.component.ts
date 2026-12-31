import { Component } from '@angular/core';
import { CardActionDirective, CardComponent as Card } from '@lucca-front/ng/card';

@Component({
	selector: 'app-aliased',
	template: `<lu-card><a href="/new" luCardAction>New</a></lu-card>
		<lu-card><a href="/old" luCardAction>Old</a></lu-card>`,
	imports: [Card, CardActionDirective],
})
export class AliasedComponent {}
