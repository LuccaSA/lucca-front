import { Component } from '@angular/core';
import { LinkComponent as Link } from '@lucca-front/ng/link';

@Component({
	selector: 'app-aliased',
	template: `<a luLink href="/home">Home</a>`,
	imports: [Link],
})
export class AliasedComponent {}
