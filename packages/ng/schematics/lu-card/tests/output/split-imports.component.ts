import { Component } from '@angular/core';
import { CardComponent } from '@lucca-front/ng/card';
import { CardActionDirective as Action } from '@lucca-front/ng/card';

@Component({
	selector: 'app-split-imports',
	template: `<lu-card><a href="/home" luCardAction>Home</a></lu-card>`,
	imports: [CardComponent, Action],
})
export class SplitImportsComponent {}
