import * as path from 'path';
import { createTreeFromFolder, expectTree, runSchematic } from '../lib';

const collectionPath = path.normalize(path.join(__dirname, '..', 'collection.json'));
const testsRoot = path.join(__dirname, 'tests');

describe('lu-checkbox-switch Migration', () => {
	it('should convert the fields it fully understands and report the others', async () => {
		// Arrange
		const tree = createTreeFromFolder(path.join(testsRoot, 'input'));
		const expectedTree = createTreeFromFolder(path.join(testsRoot, 'output'));

		// Act
		await runSchematic('collection', collectionPath, 'lu-checkbox-switch', { skipInstall: true }, tree);

		// Assert
		expectTree(tree).toMatchTree(expectedTree);
	});

	it('should change nothing on a second run', async () => {
		// Arrange
		const tree = createTreeFromFolder(path.join(testsRoot, 'output'));
		const before = tree.readText('/converted.component.html') + tree.readText('/converted.component.ts') + tree.readText('/not-converted.component.html');

		// Act
		await runSchematic('collection', collectionPath, 'lu-checkbox-switch', { skipInstall: true }, tree);

		// Assert
		expect(tree.readText('/converted.component.html') + tree.readText('/converted.component.ts') + tree.readText('/not-converted.component.html')).toBe(before);
	});
});
