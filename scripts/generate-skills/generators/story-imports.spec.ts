import { describe, expect, it } from 'vitest';
import { missingComponentImports } from './template-renderer';

/** ZeroHeight curates the imports of the documented component only, while its example may sit in another one. */
describe('missingComponentImports', () => {
	const curated = ["import { SkeletonIndexTableComponent } from '@lucca-front/ng/skeleton';"];

	it('adds the components the curated imports leave out', () => {
		const story = ["import { IndexTableComponent, IndexTableHeadComponent } from '@lucca-front/ng/index-table';", "import { SkeletonIndexTableComponent } from '@lucca-front/ng/skeleton';"];

		expect(missingComponentImports(story, curated)).toEqual(["import { IndexTableComponent, IndexTableHeadComponent } from '@lucca-front/ng/index-table';"]);
	});

	it('leaves out constants, other packages, and a component curated from another entrypoint', () => {
		const story = ["import { PALETTE } from '@lucca/prisme/core';", "import { RouterModule } from '@angular/router';", "import { BUTTON_SIZE, ButtonComponent } from '@lucca/prisme/button';"];

		expect(missingComponentImports(story, ["import { ButtonComponent } from '@lucca-front/ng/button';"])).toEqual([]);
	});
});
