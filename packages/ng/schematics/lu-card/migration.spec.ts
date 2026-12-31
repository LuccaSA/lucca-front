import { HostTree } from '@angular-devkit/schematics';
import * as path from 'path';
import { createTreeFromFolder, expectTree, runSchematic } from '../lib';

const collectionPath = path.normalize(path.join(__dirname, '..', 'collection.json'));
const testsRoot = path.join(__dirname, 'tests');

describe('lu-card Migration', () => {
	it('should convert the cards it fully understands and report the others', async () => {
		// Arrange
		const tree = createTreeFromFolder(path.join(testsRoot, 'input'));
		const expectedTree = createTreeFromFolder(path.join(testsRoot, 'output'));

		// Act
		await runSchematic('collection', collectionPath, 'lu-card', { skipInstall: true }, tree);

		// Assert
		expectTree(tree).toMatchTree(expectedTree);
	});

	it('should change nothing on a second run', async () => {
		// Arrange
		const files = ['/converted.component.html', '/converted.component.ts', '/not-converted.component.html', '/not-converted.component.ts', '/mixed.component.ts', '/inline.component.ts', '/aliased.component.ts'];
		const tree = createTreeFromFolder(path.join(testsRoot, 'output'));
		const before = files.map((file) => tree.readText(file));

		// Act
		await runSchematic('collection', collectionPath, 'lu-card', { skipInstall: true }, tree);

		// Assert
		expect(files.map((file) => tree.readText(file))).toEqual(before);
	});

	it('should keep what is left to review in the report on a second run', async () => {
		// Arrange
		const tree = createTreeFromFolder(path.join(testsRoot, 'output'));

		// Act
		await runSchematic('collection', collectionPath, 'lu-card', { skipInstall: true }, tree);

		// Assert
		const report = tree.readText('/lu-card-migration-report.md');
		expect(report).toContain('| module.component.ts:5 | to review | standalone: false, import CardComponent, CardActionDirective in the NgModule; from a previous run |');
		expect(report).toContain('| overridden.component.html:1 | to review | overridden.component.scss styles the resource card, check that it still applies; from a previous run |');
		expect(report).toContain('| not-converted.component.html:1 | not converted |');
	});

	it('should leave build outputs untouched', async () => {
		// Arrange
		const component = `import { Component } from '@angular/core';\n@Component({ selector: 'app-built', template: \`<lu-resource-card><a href="/home" luResourceCardAction>Home</a></lu-resource-card>\`, imports: [] })\nexport class BuiltComponent {}\n`;
		const tree = new HostTree();
		tree.create('/dist/built.component.ts', component);

		// Act
		await runSchematic('collection', collectionPath, 'lu-card', { skipInstall: true }, tree);

		// Assert
		expect(tree.readText('/dist/built.component.ts')).toBe(component);
		expect(tree.exists('/lu-card-migration-report.md')).toBe(false);
	});
});
