import { Component } from '@angular/core';
import { SHARED_IMPORTS } from './shared';

@Component({
	selector: 'app-shared-imports',
	template: `<lu-card><a href="/home" luCardAction>Home</a></lu-card>`,
	imports: SHARED_IMPORTS,
})
export class SharedImportsComponent {}
