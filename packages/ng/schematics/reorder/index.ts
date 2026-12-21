import type { Rule } from '@angular-devkit/schematics';
import { currentSchematicContext, isIgnoredPath, migrateFile, SchematicContextOpts } from '../lib';
import { migrateComponent } from './migration';

// Nx need to see "@angular-devkit/schematics" in order to run this migration correctly (see https://github.com/nrwl/nx/blob/d9fed4b832bf01d1b9a44ae9e486a5e5cd2d2253/packages/nx/src/command-line/migrate/migrate.ts#L1729-L1738)
// eslint-disable-next-line @typescript-eslint/no-require-imports
require('@angular-devkit/schematics');

export default (options?: SchematicContextOpts): Rule => {
	return async (tree, context) => {
		await currentSchematicContext.init(context, options);

		// Templates are reached through their component: migrating a list depends on the `(cdkDropListDropped)`
		// handler of the component, and `ReorderDirective` has to be added to its `imports`.
		tree.visit((path, entry) => {
			if (isIgnoredPath(path, tree) || !entry) {
				return;
			}

			if (path.endsWith('.ts') && !path.endsWith('.d.ts')) {
				migrateFile(path, entry, tree, (content) => migrateComponent(path, content, tree));
			}
		});
	};
};
