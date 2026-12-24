import { Tree } from '@angular-devkit/schematics';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import type { TmplAstBoundAttribute, TmplAstElement, TmplAstTextAttribute } from '@angular/compiler';
import { posix } from 'path';
import {
	ArrayLiteralExpression,
	createSourceFile,
	forEachChild,
	Identifier,
	ImportSpecifier,
	isArrayLiteralExpression,
	isCallExpression,
	isDecorator,
	isIdentifier,
	isImportDeclaration,
	isNamedImports,
	isObjectLiteralExpression,
	isPropertyAssignment,
	isStringLiteralLike,
	Node,
	NodeArray,
	ScriptTarget,
	SourceFile,
} from 'typescript';
import { createVisitor, extractNgTemplates } from './angular-template';
import { applyUpdates, FileUpdate } from './file-update';
import { HtmlAst, HtmlAstVisitor, removeAttributeUpdate, TemplateNode } from './html-ast';
import { currentSchematicContext } from './lf-schematic-context';
import { isIgnoredPath, migrateFile } from './schematics';
import { replaceStringLiterals } from './typescript-ast';

/**
 * Describes how to migrate a deprecated HTML input attribute on a given element selector:
 * - `""` (empty string): remove the attribute entirely (handles both `attr` and `[attr]="..."`)
 * - `"newName"` (non-empty string): rename the attribute key (value is preserved)
 * - `Record<string, string>`: replace the attribute value(s) while keeping the key
 *   (e.g., `{ "fullpage": "fullPage" }`)
 */
export type AttributeMigration = string | Record<string, string>;

/** An API left untouched: it is listed in the migration report, with how to migrate it by hand. */
export interface DeprecatedReportEntry {
	/** Path of the file, without its leading slash. */
	file: string;
	line: number;
	api: string;
	reason: string;
}

/** Entrypoints of Lucca Front: an identifier imported from elsewhere is not the deprecated API. */
const luccaFrontModule = /^@lucca-front\/|^@lucca\/prisme(\/|$)/;

export interface DeprecatedMappings {
	/**
	 * Mapping of deprecated NgModule names to their replacement standalone component/directive names.
	 * A single name: the identifier is renamed everywhere it appears in `.ts` files; the import path is kept unchanged.
	 * Several names, each with its selector (`| name` for a pipe): the module is replaced by them in its named import and in
	 * the `imports` and `exports` arrays, without duplicates, when it is imported from Lucca Front. In the `imports` of a
	 * component whose template can be read, only the symbols its template uses are added. A file that uses the module
	 * elsewhere is left untouched and reported.
	 * @example { "LuDateSelectInputModule": "LuDateSelectInputComponent", "LuTooltipModule": { "LuTooltipTriggerDirective": "[luTooltip]" } }
	 */
	modules: Record<string, string | Readonly<Record<string, string>>>;

	/**
	 * Deprecated NgModules that cannot be replaced by imports (providers, no equivalent): each import from Lucca Front
	 * is left untouched and reported, with the given way to migrate it.
	 * @example { "LuModalModule": "provide provideLuModal() and LuDialogService instead" }
	 */
	reportedModules?: Record<string, string>;

	/**
	 * Mapping of deprecated type/interface names to their replacement names.
	 * The identifier is renamed everywhere it appears in `.ts` files; the import path is kept unchanged.
	 * @example { "ILuTranslation": "LuTranslation" }
	 */
	types: Record<string, string>;

	/**
	 * Like `types`, for names too common to be renamed everywhere: only in the files that import them from Lucca Front.
	 * @example { "Hx": "EmptyStateHeadingLevel" }
	 */
	importedTypes?: Record<string, string>;

	/**
	 * Mapping of HTML element selectors to their deprecated input/output attribute migrations.
	 * Applied to `.html` files and inline templates in `.ts` files, on the attributes of each matching element only.
	 *
	 * Key: HTML element name (e.g., `"lu-divider"`, `"button"`, `"lu-loading"`).
	 * Value: map of `{ attributeName: migration }` where migration is:
	 *   - `""` (empty string) → remove the attribute (both static `attr` and bound `[attr]="..."`)
	 *   - `"newName"` (non-empty string) → rename the attribute key (value is preserved); an element that already
	 *     sets `newName` is left untouched and reported
	 *   - `{ "oldValue": "newValue" }` → replace the attribute value(s)
	 *
	 * @example
	 * ```typescript
	 * {
	 *   "lu-divider":            { "withRole": "" },
	 *   "button":                { "delete": "critical" },
	 *   "lu-loading":            { "type": { "fullpage": "fullPage" } },
	 *   "lu-single-file-upload": { "illustration": { "paper": "invoice" } },
	 *   "lu-highlight-data":     { "icon": { "manifying-glass": "magnifying-glass" } },
	 * }
	 * ```
	 *
	 * **Not supported (manual migration required):**
	 * - `lu-empty-state-section` icon → illustration/action (conditional logic based on value)
	 * - CoreSelectInputComponent `.grouping` → `.groupingSignal` (requires call-site transformation)
	 */
	inputsOutputs: Record<string, Record<string, AttributeMigration>>;
}

/** Names already listed in each `imports` / `exports` array, and imported by the file (keyed by the source file). */
type ListedNames = Map<Node, Set<string>>;

export class DeprecatedMapper {
	/** APIs left untouched, with how to migrate them by hand. */
	readonly entries: DeprecatedReportEntry[] = [];
	/** Migrated APIs, and the files where each one was migrated. */
	readonly migrated = new Map<string, Set<string>>();

	private renames: Record<string, string>;
	private hasTemplateMigrations: boolean;

	constructor(
		private tree: Tree,
		private mappings: DeprecatedMappings,
	) {
		this.renames = Object.create(null) as Record<string, string>;
		for (const [name, replacement] of Object.entries(mappings.modules)) {
			if (typeof replacement === 'string') {
				this.renames[name] = replacement;
			}
		}
		Object.assign(this.renames, mappings.types);
		this.hasTemplateMigrations = Object.keys(mappings.inputsOutputs).length > 0;
	}

	run() {
		this.tree.visit((path, entry) => {
			if (isIgnoredPath(path, this.tree) || !entry) {
				return;
			}

			if (path.endsWith('.ts') && !path.endsWith('.d.ts')) {
				migrateFile(path, entry, this.tree, (content) => this.migrateTsFile(path, content));
			} else if (path.endsWith('.html') && this.hasTemplateMigrations) {
				migrateFile(path, entry, this.tree, (content) => this.migrateTemplate(path, content));
			}
		});
	}

	/** Both migrations work on the original content, so that reported lines match the file before the migration. */
	private migrateTsFile(fileName: string, content: string): string {
		const sourceFile = createSourceFile(fileName, content, ScriptTarget.ESNext, true);
		const updates = this.migrateTsIdentifiers(sourceFile);

		if (this.hasTemplateMigrations) {
			for (const template of extractNgTemplates(sourceFile)) {
				const firstLine = sourceFile.getLineAndCharacterOfPosition(template.offsetStart).line;
				updates.push({ position: template.offsetStart, oldContent: template.content, newContent: this.migrateTemplate(fileName, template.content, firstLine) });
			}
		}

		return applyUpdates(content, updates);
	}

	private migrateTsIdentifiers(sourceFile: SourceFile): FileUpdate[] {
		const updates: FileUpdate[] = [];
		const identifiers = new Map<string, Identifier[]>();

		forEachChild(
			sourceFile,
			createVisitor(isIdentifier, (node) => {
				identifiers.set(node.text, [...(identifiers.get(node.text) ?? []), node]);
			}),
		);

		const imported = getLuccaFrontImports(sourceFile);
		const listed: ListedNames = new Map();
		const removed = new Map<NodeArray<Node>, Set<Node>>();

		for (const [name, nodes] of identifiers) {
			const rename = this.finalName(name, imported);
			const replacements = this.mappings.modules[name];

			if (rename !== name) {
				nodes.forEach((node) => updates.push({ position: node.getStart(sourceFile), oldContent: name, newContent: rename }));
				this.markMigrated(`${name} → ${rename}`, sourceFile.fileName);
			} else if (typeof replacements === 'object' && imported.has(name)) {
				this.replaceModule(sourceFile, name, replacements, imported, nodes, listed, updates, removed);
			} else if (this.mappings.reportedModules?.[name] && imported.has(name)) {
				this.report(sourceFile.fileName, this.lineOf(sourceFile, imported.get(name)!), name, this.mappings.reportedModules[name]);
			}
		}

		removed.forEach((elements, list) => updates.push(...removeListElements(sourceFile, list, elements)));
		return updates;
	}

	/** The name an identifier has once single-name modules and types are renamed. */
	private finalName(name: string, imported: Map<string, ImportSpecifier>): string {
		return this.renames[name] ?? (imported.has(name) ? this.mappings.importedTypes?.[name] : undefined) ?? name;
	}

	/**
	 * Replaces a module by its standalone symbols, only where it is a named import or an element of `imports` or `exports`.
	 * A symbol already listed, or already imported by the file, is not added again; an element left with nothing to add is
	 * removed, once all the modules of the file are migrated.
	 */
	private replaceModule(
		sourceFile: SourceFile,
		name: string,
		symbols: Readonly<Record<string, string>>,
		imported: Map<string, ImportSpecifier>,
		nodes: Identifier[],
		listed: ListedNames,
		updates: FileUpdate[],
		removed: Map<NodeArray<Node>, Set<Node>>,
	): void {
		const specifier = imported.get(name)!;
		const all = Object.keys(symbols);
		const list = all.join(', ');

		if (specifier.propertyName) {
			this.report(sourceFile.fileName, this.lineOf(sourceFile, specifier), name, `imported as ${specifier.name.text}, replace it with the ones you use among ${list} by hand`);
			return;
		}

		const usages = nodes.filter((node) => node !== specifier.name);
		const elsewhere = usages.filter((node) => !isImportsElement(node));

		if (elsewhere.length > 0) {
			elsewhere.forEach((node) => this.report(sourceFile.fileName, this.lineOf(sourceFile, node), name, `used outside an imports or exports array, replace it with the ones you use among ${list} by hand`));
			return;
		}

		const add = (owner: Node, names: () => string[], wanted: string[]): string[] => {
			if (!listed.has(owner)) {
				listed.set(owner, new Set(names().map((listedName) => this.finalName(listedName, imported))));
			}
			const set = listed.get(owner)!;
			const added = wanted.filter((symbol) => !set.has(symbol));
			added.forEach((symbol) => set.add(symbol));
			return added;
		};
		const replace = (elements: NodeArray<Node>, element: Node, nameNode: Identifier, names: string[]) => {
			if (names.length > 0) {
				updates.push({ position: nameNode.getStart(sourceFile), oldContent: name, newContent: names.join(', ') });
			} else {
				removed.set(elements, (removed.get(elements) ?? new Set()).add(element));
			}
		};

		const needed = new Set<string>();
		for (const node of usages) {
			const array = node.parent as ArrayLiteralExpression;
			const wanted = this.usedSymbols(sourceFile, array, symbols) ?? all;
			wanted.forEach((symbol) => needed.add(symbol));
			replace(array.elements, node, node, add(array, () => array.elements.filter(isIdentifier).map((element) => element.text), wanted));
		}

		const importAdded = add(sourceFile, () => getImportedNames(sourceFile), usages.length > 0 ? all.filter((symbol) => needed.has(symbol)) : all);
		replace(specifier.parent.elements, specifier, specifier.name, importAdded);
		this.markMigrated(`${name} → its standalone symbols`, sourceFile.fileName);
	}

	/**
	 * The symbols used by the template of the component whose `imports` hold the array, or `undefined` when the array
	 * does not belong to a component, or its template cannot be read: all the symbols are then kept.
	 */
	private usedSymbols(sourceFile: SourceFile, array: ArrayLiteralExpression, symbols: Readonly<Record<string, string>>): string[] | undefined {
		const template = this.componentTemplate(sourceFile, array);
		if (template === undefined) {
			return undefined;
		}

		const compiler = currentSchematicContext.angularCompiler;
		const used = new Set<string>();
		const matcher = new compiler.SelectorMatcher<string>();

		for (const [symbol, selector] of Object.entries(symbols)) {
			if (selector.startsWith('|')) {
				if (new RegExp(`(?<!\\|)\\|\\s*${selector.slice(1).trim()}\\b`).test(template)) {
					used.add(symbol);
				}
			} else {
				matcher.addSelectables(compiler.CssSelector.parse(selector), symbol);
			}
		}

		visitTemplateNodes(new HtmlAst(template).nodes, (node) => {
			if (node instanceof compiler.TmplAstElement || node instanceof compiler.TmplAstTemplate) {
				matcher.match(compiler.createCssSelectorFromNode(node), (_, symbol) => used.add(symbol));
			}
		});

		return Object.keys(symbols).filter((symbol) => used.has(symbol));
	}

	/** The template of the `@Component` whose `imports` hold the array: inline, or read from its `templateUrl`. */
	private componentTemplate(sourceFile: SourceFile, array: ArrayLiteralExpression): string | undefined {
		const property = array.parent;
		const metadata = property.parent;
		const call = metadata?.parent;

		if (
			!isPropertyAssignment(property) ||
			!isIdentifier(property.name) ||
			property.name.text !== 'imports' ||
			!isObjectLiteralExpression(metadata) ||
			!isCallExpression(call) ||
			!isIdentifier(call.expression) ||
			call.expression.text !== 'Component' ||
			!isDecorator(call.parent)
		) {
			return undefined;
		}

		for (const prop of metadata.properties) {
			if (!isPropertyAssignment(prop) || !isIdentifier(prop.name) || !isStringLiteralLike(prop.initializer)) {
				continue;
			}
			if (prop.name.text === 'template') {
				return prop.initializer.text;
			}
			if (prop.name.text === 'templateUrl') {
				return this.tree.read(posix.join(posix.dirname(sourceFile.fileName), prop.initializer.text))?.toString('utf-8');
			}
		}

		return undefined;
	}

	private lineOf(sourceFile: SourceFile, node: Node): number {
		return sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;
	}

	private report(fileName: string, line: number, api: string, reason: string): void {
		this.entries.push({ file: fileName.replace(/^\//, ''), line, api, reason });
	}

	private markMigrated(api: string, fileName: string): void {
		this.migrated.set(api, (this.migrated.get(api) ?? new Set()).add(fileName.replace(/^\//, '')));
	}

	/**
	 * Applies all `inputsOutputs` migrations to a template string, on the attributes of each matching element only.
	 * Works on both standalone `.html` content and inline template strings extracted from `.ts` files, `firstLine` being
	 * the line where an inline template starts.
	 */
	private migrateTemplate(fileName: string, template: string, firstLine = 0): string {
		const updates: FileUpdate[] = [];
		const nodes = new HtmlAst(template).nodes;
		const compiler = currentSchematicContext.angularCompiler;

		for (const [selector, inputs] of Object.entries(this.mappings.inputsOutputs)) {
			visitTemplateNodes(nodes, (element) => {
				if (!(element instanceof compiler.TmplAstElement) || element.name !== selector) {
					return;
				}
				for (const [inputName, migration] of Object.entries(inputs)) {
					const attributes: TmplAstTextAttribute[] = element.attributes.filter((attribute: TmplAstTextAttribute) => attribute.name === inputName);
					const bindings: TmplAstBoundAttribute[] = element.inputs.filter((input: TmplAstBoundAttribute) => input.name === inputName);
					const found = [...attributes, ...bindings];

					if (found.length === 0) {
						continue;
					}

					if (typeof migration === 'string' && migration !== '' && hasInput(element, migration)) {
						const line = firstLine + found[0].sourceSpan.start.line + 1;
						this.report(fileName, line, `${selector} ${inputName}`, `${migration} is also set: keep one of them by hand`);
						continue;
					}

					const attributeUpdates = migrateAttribute(template, migration, attributes, bindings);
					if (attributeUpdates.length > 0) {
						updates.push(...attributeUpdates);
						const change = migration === '' ? 'removed' : typeof migration === 'string' ? `→ ${migration}` : Object.entries(migration).map(([from, to]) => `${from} → ${to}`).join(', ');
						this.markMigrated(`${selector} ${inputName} ${change}`, fileName);
					}
				}
			});
		}

		return applyUpdates(template, updates);
	}
}

/** The updates migrating the given attributes and bindings of an element. */
function migrateAttribute(template: string, migration: AttributeMigration, attributes: TmplAstTextAttribute[], bindings: TmplAstBoundAttribute[]): FileUpdate[] {
	if (migration === '') {
		return [...attributes, ...bindings].map((attribute) => removeAttributeUpdate(template, attribute));
	}

	if (typeof migration === 'string') {
		return [...attributes, ...bindings].filter((attribute) => attribute.keySpan).map((attribute) => ({ position: attribute.keySpan!.start.offset, oldContent: attribute.name, newContent: migration }));
	}

	const compiler = currentSchematicContext.angularCompiler;
	return [
		...attributes.filter((attribute) => attribute.valueSpan && attribute.value in migration).map((attribute) => ({ position: attribute.valueSpan!.start.offset, oldContent: attribute.value, newContent: migration[attribute.value] })),
		...bindings.flatMap((binding) => {
			const value = binding.value;
			if (!binding.valueSpan || !(value instanceof compiler.ASTWithSource)) {
				return [];
			}
			const start = binding.valueSpan.start.offset;
			return replaceStringLiterals(createSourceFile('', value.source || '', ScriptTarget.ESNext), migration).map((update) => ({ ...update, position: start + update.position }));
		}),
	];
}

/**
 * Visits all the nodes of a template, the ones `HtmlAstVisitor` skips included: the @placeholder, @loading and @error
 * blocks of a @defer, and the fallback content of an `<ng-content>`.
 */
function visitTemplateNodes(nodes: TemplateNode[], cb: (node: TemplateNode) => void): void {
	const compiler = currentSchematicContext.angularCompiler;

	new HtmlAstVisitor(nodes).visitNodes((node) => {
		cb(node);
		if (node instanceof compiler.TmplAstDeferredBlock) {
			[node.placeholder, node.loading, node.error].forEach((block) => block && visitTemplateNodes(block.children, cb));
		} else if (node instanceof compiler.TmplAstContent) {
			visitTemplateNodes(node.children, cb);
		}
	});
}

function hasInput(element: TmplAstElement, name: string): boolean {
	return element.attributes.some((attribute: TmplAstTextAttribute) => attribute.name === name) || element.inputs.some((input: TmplAstBoundAttribute) => input.name === name);
}

/** Named imports from Lucca Front entrypoints, by the name they are exported under. */
function getLuccaFrontImports(sourceFile: SourceFile): Map<string, ImportSpecifier> {
	const imports = new Map<string, ImportSpecifier>();

	for (const statement of sourceFile.statements) {
		const bindings = isImportDeclaration(statement) && isStringLiteralLike(statement.moduleSpecifier) && luccaFrontModule.test(statement.moduleSpecifier.text) ? statement.importClause?.namedBindings : undefined;
		if (bindings && isNamedImports(bindings)) {
			bindings.elements.forEach((element) => imports.set((element.propertyName ?? element.name).text, element));
		}
	}

	return imports;
}

/** Local names of all the named imports of a file, whatever they are imported from. */
function getImportedNames(sourceFile: SourceFile): string[] {
	return sourceFile.statements.flatMap((statement) => {
		const bindings = isImportDeclaration(statement) ? statement.importClause?.namedBindings : undefined;
		return bindings && isNamedImports(bindings) ? bindings.elements.map((element) => element.name.text) : [];
	});
}

/** Whether the identifier is an element of an `imports` or `exports` array (NgModule, component, TestBed…). */
function isImportsElement(node: Identifier): boolean {
	const array = node.parent;
	return isArrayLiteralExpression(array) && isPropertyAssignment(array.parent) && isIdentifier(array.parent.name) && ['imports', 'exports'].includes(array.parent.name.text);
}

/**
 * Removes elements of a list, with the commas that separate them from their neighbours, or the whole import declaration
 * when all its named imports are removed.
 */
function removeListElements(sourceFile: SourceFile, elements: NodeArray<Node>, removed: Set<Node>): FileUpdate[] {
	const content = sourceFile.text;
	const update = (start: number, end: number): FileUpdate => ({ position: start, oldContent: content.slice(start, end), newContent: '' });

	if (removed.size === elements.length) {
		const declaration = elements[0].parent;
		if (isNamedImports(declaration)) {
			const statement = declaration.parent.parent;
			const end = content[statement.getEnd()] === '\n' ? statement.getEnd() + 1 : statement.getEnd();
			return [update(statement.getStart(sourceFile), end)];
		}
		return [update(elements[0].getStart(sourceFile), elements[elements.length - 1].getEnd())];
	}

	// Each run of removed neighbours goes with the comma after it, or the one before it at the end of the list.
	const updates: FileUpdate[] = [];
	for (let first = 0; first < elements.length; first++) {
		if (!removed.has(elements[first])) {
			continue;
		}
		let last = first;
		while (last + 1 < elements.length && removed.has(elements[last + 1])) {
			last++;
		}
		updates.push(
			last < elements.length - 1
				? update(elements[first].getStart(sourceFile), elements[last + 1].getStart(sourceFile))
				: update(elements[first - 1].getEnd(), elements[last].getEnd()),
		);
		first = last;
	}
	return updates;
}
