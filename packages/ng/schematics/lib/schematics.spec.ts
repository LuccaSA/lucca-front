import { SchematicContext, Tree } from '@angular-devkit/schematics';
import { currentSchematicContext } from './lf-schematic-context';
import { isIgnoredPath } from './schematics';

describe('isIgnoredPath', () => {
	beforeAll(async () => {
		await currentSchematicContext.init({} as SchematicContext, { skipInstall: true });
	});

	describe('without a root .gitignore', () => {
		const tree = Tree.empty();

		it.each(['/node_modules/@lucca-front/ng/index.d.ts', '/dist/app/styles.css', '/apps/web/dist/index.html', '/out-tsc/app/main.js', '/coverage/index.html', '/.angular/cache/file.css', '/.nx/cache/file.css'])(
			'should ignore %s',
			(path) => {
				expect(isIgnoredPath(path, tree)).toBe(true);
			},
		);

		it.each(['/src/app/app.component.ts', '/src/app/distribution/distribution.component.html', '/src/styles/dist.scss', '/libs/coverage-report/src/index.ts'])('should not ignore %s', (path) => {
			expect(isIgnoredPath(path, tree)).toBe(false);
		});
	});

	describe('with a root .gitignore', () => {
		const tree = Tree.empty();
		tree.create('.gitignore', ['# Build outputs', '/dist', '/build/', '/coverage', '/.angular/cache', '*.generated.ts', '!keep.generated.ts'].join('\n'));

		it.each(['/node_modules/@lucca-front/ng/index.d.ts', '/libs/ui/node_modules/lib/index.ts', '/dist/app/styles.css', '/build/app/index.html', '/coverage/index.html', '/.angular/cache/file.css', '/src/app/api.generated.ts'])(
			'should ignore %s',
			(path) => {
				expect(isIgnoredPath(path, tree)).toBe(true);
			},
		);

		it.each(['/src/app/app.component.ts', '/src/app/coverage/coverage.component.ts', '/apps/web/dist/index.html', '/out-tsc/app/main.js', '/src/app/keep.generated.ts'])('should not ignore %s', (path) => {
			expect(isIgnoredPath(path, tree)).toBe(false);
		});
	});
});
