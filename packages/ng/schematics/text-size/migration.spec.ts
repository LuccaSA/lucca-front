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

	it('should neither migrate nor report the files of build outputs', async () => {
		// Arrange
		const tree = createTreeFromFolder(path.join(testsRoot, 'input'));
		const expectedTree = createTreeFromFolder(path.join(testsRoot, 'output'));
		const buildFiles = {
			'dist/app/styles.css': '.pr-u-textS { font-size: 14px; }',
			'dist/app/index.html': '<p class="u-textS">Built</p>',
			'dist/app/main.component.ts': "@Component({ selector: 'app-main', template: '<p class=\"u-textS\">Built</p>' })\nexport class MainComponent {}",
		};
		Object.entries(buildFiles).forEach(([file, content]) => {
			tree.create(file, content);
			expectedTree.create(file, content);
		});

		// Act
		await runSchematic('collection', collectionPath, 'text-size', { skipInstall: true }, tree);

		// Assert
		expectTree(tree).toMatchTree(expectedTree);
	});
});
