import type { Rule } from '@angular-devkit/schematics';
import { currentSchematicContext, isIgnoredPath, migrateFile, SchematicContextOpts } from '../lib';
import { migrateHTMLFile, migrateScssFile, migrateTsFile } from './migration.js';

// Nx need to see "@angular-devkit/schematics" in order to run this migration correctly (see https://github.com/nrwl/nx/blob/d9fed4b832bf01d1b9a44ae9e486a5e5cd2d2253/packages/nx/src/command-line/migrate/migrate.ts#L1729-L1738)
// eslint-disable-next-line @typescript-eslint/no-require-imports
require('@angular-devkit/schematics');

export default (options?: SchematicContextOpts): Rule => {

	return async (tree, context) => {
		await currentSchematicContext.init(context, options);
		const postCssScss = await import('../lib/local-deps/postcss-scss.js');
		const { postcssSelectorParser } = await import('../lib/local-deps/postcss-selector-parser.js');

		tree.visit((path, entry) => {
			if (isIgnoredPath(path, tree) || !entry) {
				return;
			}
			if (path.endsWith('.scss')) {
				migrateFile(path, entry, tree, (content) => migrateScssFile(content, postCssScss, postcssSelectorParser));
			}
			if (path.endsWith('.html')) {
				migrateFile(path, entry, tree, (content) => migrateHTMLFile(content));
			}
			if ( path.endsWith('.ts') && !path.endsWith('.d.ts')) {
				migrateFile(path, entry, tree, (content) => migrateTsFile(path, content));
			}
		});
	};
};
