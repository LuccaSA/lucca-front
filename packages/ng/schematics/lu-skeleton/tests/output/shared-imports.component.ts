import { Component } from '@angular/core';
import { SHARED_IMPORTS } from './shared-imports';

@Component({
	selector: 'app-shared-imports',
	template: `<div><lu-skeleton-text /></div>`,
	imports: SHARED_IMPORTS,
})
export class SharedImportsComponent {}
