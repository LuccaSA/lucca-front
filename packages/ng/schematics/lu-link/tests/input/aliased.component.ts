import { Component } from '@angular/core';
import { LinkComponent as Link } from '@lucca-front/ng/link';

@Component({
	selector: 'app-aliased',
	template: `<a class="link" href="/home">Home</a>`,
	imports: [],
})
export class AliasedComponent {}
