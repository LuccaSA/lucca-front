import { Component } from '@angular/core';
import { SHARED_IMPORTS } from './shared';

@Component({
	selector: 'app-shared-imports',
	template: `<lu-callout palette="success">{{ message }}</lu-callout>`,
	imports: SHARED_IMPORTS,
})
export class SharedImportsComponent {}
