import { Component } from '@angular/core';
import { SHARED_IMPORTS } from './shared';

@Component({
	selector: 'app-shared-imports',
	template: `<lu-resource-card><a href="/home" luResourceCardAction>Home</a></lu-resource-card>`,
	imports: SHARED_IMPORTS,
})
export class SharedImportsComponent {}
