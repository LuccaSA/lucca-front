import { Component } from '@angular/core';
import { SHARED_IMPORTS } from './shared';

@Component({
	selector: 'app-shared-imports',
	template: `<div class="callout palette-success">{{ message }}</div>`,
	imports: SHARED_IMPORTS,
})
export class SharedImportsComponent {}
