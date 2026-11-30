import { InsertChange } from '@schematics/angular/utility/change';
import { createSourceFile, ScriptTarget } from 'typescript';
import { insertAngularImportIfNeeded } from './angular-component-ast';
import { extractNgTemplates } from './angular-template';

function apply(content: string, symbolName: string | string[]): string {
	const sourceFile = createSourceFile('test.component.ts', content, ScriptTarget.ESNext, true);
	return (insertAngularImportIfNeeded(sourceFile, 'test.component.ts', symbolName) as InsertChange[])
		.sort((a, b) => b.pos - a.pos)
		.reduce((result, change) => result.slice(0, change.pos) + change.toAdd + result.slice(change.pos), content);
}

describe('extractNgTemplates', () => {
	it.each([
		['no space', 'template:`<p>Hello</p>`'],
		['one space', 'template: `<p>Hello</p>`'],
		['several spaces', 'template:   `<p>Hello</p>`'],
		['a line break', "template:\n\t\t'<p>Hello</p>'"],
	])('should point at the first character of an inline template after %s', (_, property) => {
		const content = `@Component({ selector: 'app-test', ${property} })\nexport class TestComponent {}`;

		const [template] = extractNgTemplates('test.component.ts', content);

		expect(content.slice(template.offsetStart, template.offsetStart + template.content.length)).toBe('<p>Hello</p>');
	});
});

describe('insertAngularImportIfNeeded', () => {
	beforeEach(() => {
		vi.spyOn(console, 'warn').mockImplementation(() => undefined);
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('should add the symbol to existing imports', () => {
		expect(apply(`@Component({ selector: 'a', imports: [Other] })\nclass A {}`, 'Added')).toBe(`@Component({ selector: 'a', imports: [Other, Added] })\nclass A {}`);
	});

	it('should not add a symbol that is already imported', () => {
		expect(apply(`@Component({ selector: 'a', imports: [Added] })\nclass A {}`, 'Added')).toBe(`@Component({ selector: 'a', imports: [Added] })\nclass A {}`);
	});

	it('should add the symbol to every standalone component of the file that does not import it yet', () => {
		const content = `@Component({ selector: 'a', imports: [Other] })\nclass A {}\n@Component({ selector: 'b', imports: [Added] })\nclass B {}\n@Component({ selector: 'c', imports: [] })\nclass C {}`;

		expect(apply(content, 'Added')).toBe(
			`@Component({ selector: 'a', imports: [Other, Added] })\nclass A {}\n@Component({ selector: 'b', imports: [Added] })\nclass B {}\n@Component({ selector: 'c', imports: [Added] })\nclass C {}`,
		);
	});

	it.each([
		['empty imports', `@Component({ selector: 'a', imports: [] })\nclass A {}`, `@Component({ selector: 'a', imports: [Added, Other] })\nclass A {}`],
		['existing imports', `@Component({ selector: 'a', imports: [Added] })\nclass A {}`, `@Component({ selector: 'a', imports: [Added, Other] })\nclass A {}`],
		['no imports', `@Component({ selector: 'a' })\nclass A {}`, `@Component({\n\timports: [Added, Other], selector: 'a' })\nclass A {}`],
	])('should add several symbols in a single insertion, with %s', (_, content, expected) => {
		expect(apply(content, ['Added', 'Other'])).toBe(expected);
	});

	it('should report a non-standalone component instead of adding imports to it', () => {
		const content = `@Component({ selector: 'a', standalone: false })\nclass A {}`;

		expect(apply(content, 'Added')).toBe(content);
		expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('NgModule'));
	});
});
