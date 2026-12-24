import * as fs from 'fs';
import * as path from 'path';
import { createTreeFromFiles, expectTree, runSchematic } from '../lib';

const collectionPath = path.normalize(path.join(__dirname, '..', 'collection.json'));
const testsRoot = path.join(__dirname, 'tests');
const files = fs.readdirSync(testsRoot);

describe('Deprecated Resolver Migration', () => {
	it('should rename deprecated module, type identifiers and inputOutput ', async () => {
		// Arrange
		const tree = createTreeFromFiles(testsRoot, files, '.input.');
		const expectedTree = createTreeFromFiles(testsRoot, files, '.output.');

		// Act
		try {
			await runSchematic('collection', collectionPath, 'deprecated-resolver', { skipInstall: true }, tree);
		} catch (error) {
			// eslint-disable-next-line no-console
			console.log(error);
		}

		// Assert
		expectTree(tree).toMatchTree(expectedTree);
	});

	it('should change nothing on a second run, and keep only the APIs left to migrate in the report', async () => {
		const tree = createTreeFromFiles(testsRoot, files, '.input.');
		await runSchematic('collection', collectionPath, 'deprecated-resolver', { skipInstall: true }, tree);
		const sources = files.filter((file) => file.includes('.input.')).map((file) => file.replace('.input.', '.'));
		const before = sources.map((file) => tree.readText(file));

		await runSchematic('collection', collectionPath, 'deprecated-resolver', { skipInstall: true }, tree);

		expect(sources.map((file) => tree.readText(file))).toEqual(before);
		const report = tree.readText('deprecated-resolver-migration-report.md');
		expect(report).toContain('| reported.ts:3 | LuModalModule |');
		expect(report).not.toContain('## Migrated');
	});
});
