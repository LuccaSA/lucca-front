import { Component } from '@angular/core';
import { SHARED_IMPORTS } from './shared-imports';

@Component({
	selector: 'app-shared-imports',
	template: `<a class="link" href="/home">Home</a>`,
	imports: SHARED_IMPORTS,
})
export class SharedImportsComponent {}
