import * as path from 'path';
import { createTreeFromFolder, expectTree, runSchematic } from '../lib';

const collectionPath = path.normalize(path.join(__dirname, '..', 'collection.json'));
const testsRoot = path.join(__dirname, 'tests');

describe('lu-skeleton Migration', () => {
	it('should convert the blocks it fully understands and report the others', async () => {
		// Arrange
		const tree = createTreeFromFolder(path.join(testsRoot, 'input'));
		const expectedTree = createTreeFromFolder(path.join(testsRoot, 'output'));

		// Act
		await runSchematic('collection', collectionPath, 'lu-skeleton', { skipInstall: true }, tree);

		// Assert
		expectTree(tree).toMatchTree(expectedTree);
	});

	it('should change nothing on a second run', async () => {
		// Arrange
		const files = ['/converted.component.html', '/converted.component.ts', '/not-converted.component.html', '/inline.component.ts'];
		const tree = createTreeFromFolder(path.join(testsRoot, 'output'));
		const before = files.map((file) => tree.readText(file));

		// Act
		await runSchematic('collection', collectionPath, 'lu-skeleton', { skipInstall: true }, tree);

		// Assert
		expect(files.map((file) => tree.readText(file))).toEqual(before);
	});

	it('should keep what is left to review in the report on a second run', async () => {
		// Arrange
		const tree = createTreeFromFolder(path.join(testsRoot, 'output'));

		// Act
		await runSchematic('collection', collectionPath, 'lu-skeleton', { skipInstall: true }, tree);

		// Assert
		const report = tree.readText('/lu-skeleton-migration-report.md');
		expect(report).toContain('| module.component.ts:5 | to review | standalone: false, import SkeletonTextComponent in the NgModule; from a previous run |');
		expect(report).toContain('| overridden.component.html:1 | to review | overridden.component.scss overrides the skeleton, check that it still applies; from a previous run |');
		expect(report).toContain('| not-converted.component.html:1 | not converted |');
	});
});
