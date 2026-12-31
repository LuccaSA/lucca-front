import { Component } from '@angular/core';
import { SHARED_IMPORTS } from './shared-imports';

@Component({
	selector: 'app-shared-imports',
	template: `<div class="skeleton is-loading"><span class="skeleton-item"></span></div>`,
	imports: SHARED_IMPORTS,
})
export class SharedImportsComponent {}
