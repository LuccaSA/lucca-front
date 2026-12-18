import * as path from 'path';
import { createTreeFromFolder, expectTree, runSchematic } from '../lib';

const collectionPath = path.normalize(path.join(__dirname, '..', 'collection.json'));
const testsRoot = path.join(__dirname, 'tests');

describe('text-size Migration', () => {
	it('should replace the deprecated text size utilities and write the report', async () => {
		// Arrange
		const tree = createTreeFromFolder(path.join(testsRoot, 'input'));
		const expectedTree = createTreeFromFolder(path.join(testsRoot, 'output'));

		// Act
		await runSchematic('collection', collectionPath, 'text-size', { skipInstall: true }, tree);

		// Assert
		expectTree(tree).toMatchTree(expectedTree);
	});

	it.each([
		['the usual build folder, without a .gitignore', 'dist', undefined],
		['a build folder listed in the root .gitignore', 'build', '/build\n'],
	])('should neither migrate nor report the files of %s', async (_, folder, gitignore) => {
		// Arrange
		const tree = createTreeFromFolder(path.join(testsRoot, 'input'));
		const expectedTree = createTreeFromFolder(path.join(testsRoot, 'output'));
		const buildFiles: Record<string, string> = {
			[`${folder}/app/styles.css`]: '.pr-u-textS { font-size: 14px; }',
			[`${folder}/app/index.html`]: '<p class="u-textS">Built</p>',
			[`${folder}/app/main.component.ts`]: "@Component({ selector: 'app-main', template: '<p class=\"u-textS\">Built</p>' })\nexport class MainComponent {}",
		};
		if (gitignore) {
			buildFiles['.gitignore'] = gitignore;
		}
		Object.entries(buildFiles).forEach(([file, content]) => {
			tree.create(file, content);
			expectedTree.create(file, content);
		});

		// Act
		await runSchematic('collection', collectionPath, 'text-size', { skipInstall: true }, tree);

		// Assert
		expectTree(tree).toMatchTree(expectedTree);
	});

	it('should neither migrate nor report an ignored template of a migrated component', async () => {
		// Arrange
		const tree = createTreeFromFolder(path.join(testsRoot, 'input'));
		const expectedTree = createTreeFromFolder(path.join(testsRoot, 'output'));
		const files: Record<string, string> = {
			'.gitignore': '*.generated.html\n',
			'generated-view.component.ts': "import { Component } from '@angular/core';\n\n@Component({ selector: 'app-generated-view', templateUrl: './generated-view.generated.html' })\nexport class GeneratedViewComponent {}",
			'generated-view.generated.html': '<p class="u-textS">Generated</p>',
		};
		Object.entries(files).forEach(([file, content]) => {
			tree.create(file, content);
			expectedTree.create(file, content);
		});

		// Act
		await runSchematic('collection', collectionPath, 'text-size', { skipInstall: true }, tree);

		// Assert
		expectTree(tree).toMatchTree(expectedTree);
	});
});
