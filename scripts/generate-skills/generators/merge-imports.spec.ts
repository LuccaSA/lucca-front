import { describe, expect, it } from 'vitest';
import { mergeImportsByModule } from './template-renderer';

/** Several ZeroHeight tabs can land on the same example, each importing the same entrypoint. */
describe('mergeImportsByModule', () => {
	it('merges the named imports of a same module into its first line', () => {
		const lines = [
			"import { ILuModalContent, LU_MODAL_DATA, LuModal } from '@lucca-front/ng/modal';",
			"import { ButtonComponent } from '@lucca-front/ng/button';",
			"import { ILuModalContent } from '@lucca-front/ng/modal';",
			"import { ILuModalContent, LU_MODAL_DATA, provideLuModal } from '@lucca-front/ng/modal';",
		];

		expect(mergeImportsByModule(lines)).toEqual([
			"import { ILuModalContent, LU_MODAL_DATA, LuModal, provideLuModal } from '@lucca-front/ng/modal';",
			"import { ButtonComponent } from '@lucca-front/ng/button';",
		]);
	});

	it('keeps the lines that are not plain named imports', () => {
		const lines = ["import type { Meta } from '@storybook/angular';", "import * as rxjs from 'rxjs';", "import { map } from 'rxjs';"];

		expect(mergeImportsByModule(lines)).toEqual(lines);
	});
});
