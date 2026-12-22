import { Component } from '@angular/core';
import { CardActionDirective, CardComponent } from '@lucca-front/ng/card';

@Component({
	selector: 'app-inline',
	template: `<lu-card><a href="/home" luCardAction>Home</a></lu-card>`,
	imports: [CardComponent, CardActionDirective],
})
export class InlineComponent {}
