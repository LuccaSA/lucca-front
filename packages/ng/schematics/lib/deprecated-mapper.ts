import { Tree } from '@angular-devkit/schematics';
import {
	ArrayLiteralExpression,
	createSourceFile,
	forEachChild,
	Identifier,
	ImportSpecifier,
	isArrayLiteralExpression,
	isIdentifier,
	isImportDeclaration,
	isNamedImports,
	isPropertyAssignment,
	isStringLiteralLike,
	NamedImports,
	Node,
	ScriptTarget,
	SourceFile,
} from 'typescript';
import { createVisitor, replaceComponentInput, replaceComponentInputName, updateAngularTemplate } from './angular-template';
import { applyUpdates, FileUpdate, updateContent } from './file-update';
import { HtmlAst, HtmlAstVisitor, removeAttributeUpdate } from './html-ast';
import { isIgnoredPath, migrateFile } from './schematics';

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
	 * Several names: the module is replaced by all of them in its named import and in the `imports` and `exports` arrays,
	 * without duplicates, when it is imported from Lucca Front; a file that uses it elsewhere is left untouched and reported.
	 * @example { "LuDateSelectInputModule": "LuDateSelectInputComponent", "LuTooltipModule": ["LuTooltipTriggerDirective", "LuTooltipPanelComponent"] }
	 */
	modules: Record<string, string | readonly string[]>;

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
	 * Applied to `.html` files and inline templates in `.ts` files.
	 *
	 * Key: HTML element name (e.g., `"lu-divider"`, `"button"`, `"lu-loading"`).
	 * Value: map of `{ attributeName: migration }` where migration is:
	 *   - `""` (empty string) → remove the attribute (both static `attr` and bound `[attr]="..."`)
	 *   - `"newName"` (non-empty string) → rename the attribute key (value is preserved)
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

	private migrateTsFile(fileName: string, content: string): string {
		// 1. Rename TypeScript identifiers (modules & types mappings)
		let result = this.migrateTsIdentifiers(fileName, content);

		// 2. Apply inputsOutputs migrations to any inline Angular template
		if (this.hasTemplateMigrations) {
			result = updateAngularTemplate(fileName, result, (template) => this.migrateTemplate(fileName, template));
		}

		return result;
	}

	private migrateTsIdentifiers(fileName: string, content: string): string {
		const sourceFile = createSourceFile(fileName, content, ScriptTarget.ESNext, true);
		const updates: FileUpdate[] = [];
		const identifiers = new Map<string, Identifier[]>();

		forEachChild(
			sourceFile,
			createVisitor(isIdentifier, (node) => {
				identifiers.set(node.text, [...(identifiers.get(node.text) ?? []), node]);
			}),
		);

		const imported = getLuccaFrontImports(sourceFile);
		// Names already listed in each imports array or named import, the ones added by this migration included.
		const lists = new Map<NamedImports | ArrayLiteralExpression, Set<string>>();

		for (const [name, nodes] of identifiers) {
			const rename = this.renames[name] ?? (imported.has(name) ? this.mappings.importedTypes?.[name] : undefined);
			const replacements = this.mappings.modules[name];

			if (rename !== undefined && rename !== name) {
				nodes.forEach((node) => updates.push({ position: node.getStart(sourceFile), oldContent: name, newContent: rename }));
				this.markMigrated(`${name} → ${rename}`, fileName);
			} else if (Array.isArray(replacements) && imported.has(name)) {
				this.replaceModule(sourceFile, name, replacements, imported.get(name)!, nodes, lists, updates);
			} else if (this.mappings.reportedModules?.[name] && imported.has(name)) {
				this.report(sourceFile, imported.get(name)!, name, this.mappings.reportedModules[name]);
			}
		}

		return applyUpdates(content, updates);
	}

	/** Replaces a module by its standalone symbols, only where it is a named import or an element of `imports` or `exports`. */
	private replaceModule(sourceFile: SourceFile, name: string, symbols: readonly string[], specifier: ImportSpecifier, nodes: Identifier[], lists: Map<NamedImports | ArrayLiteralExpression, Set<string>>, updates: FileUpdate[]): void {
		const list = symbols.join(', ');

		if (specifier.propertyName) {
			this.report(sourceFile, specifier, name, `imported as ${specifier.name.text}, replace it with ${list} by hand`);
			return;
		}

		const usages = nodes.filter((node) => node !== specifier.name);
		const elsewhere = usages.filter((node) => !isImportsElement(node));

		if (elsewhere.length > 0) {
			elsewhere.forEach((node) => this.report(sourceFile, node, name, `used outside an imports or exports array, replace it with ${list} by hand`));
			return;
		}

		const moduleUpdates = [specifier.name, ...usages].map((node) => {
			const owner = node === specifier.name ? specifier.parent : (node.parent as ArrayLiteralExpression);
			const elements: readonly Node[] = owner.elements;

			if (!lists.has(owner)) {
				lists.set(owner, new Set(elements.map((element) => (isIdentifier(element) ? element.text : (element as ImportSpecifier).name.text))));
			}

			const listed = lists.get(owner)!;
			const added = symbols.filter((symbol) => !listed.has(symbol));
			added.forEach((symbol) => listed.add(symbol));

			const element = node === specifier.name ? specifier : node;
			return added.length > 0 ? { position: node.getStart(sourceFile), oldContent: name, newContent: added.join(', ') } : removeListElement(sourceFile, elements, element);
		});

		// Two removed neighbours would overlap: such a file is left to migrate by hand.
		const all = [...updates, ...moduleUpdates].sort((a, b) => a.position - b.position);
		if (all.some((update, index) => index > 0 && all[index - 1].position + all[index - 1].oldContent.length > update.position)) {
			this.report(sourceFile, specifier, name, `replace it with ${list} by hand`);
			return;
		}

		updates.push(...moduleUpdates);
		this.markMigrated(`${name} → ${list}`, sourceFile.fileName);
	}

	private report(sourceFile: SourceFile, node: Node, api: string, reason: string): void {
		const line = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;
		this.entries.push({ file: sourceFile.fileName.replace(/^\//, ''), line, api, reason });
	}

	private markMigrated(api: string, fileName: string): void {
		this.migrated.set(api, (this.migrated.get(api) ?? new Set()).add(fileName.replace(/^\//, '')));
	}

	/**
	 * Applies all `inputsOutputs` migrations to a template string.
	 * Works on both standalone `.html` content and inline template strings extracted from `.ts` files.
	 */
	private migrateTemplate(fileName: string, template: string): string {
		let result = template;

		for (const [selector, inputs] of Object.entries(this.mappings.inputsOutputs)) {
			for (const [inputName, migration] of Object.entries(inputs)) {
				const before = result;
				if (migration === '') {
					result = this.removeAttribute(result, selector, inputName);
				} else if (typeof migration === 'string') {
					result = replaceComponentInputName(selector, inputName, migration, result);
				} else {
					result = replaceComponentInput(selector, inputName, migration, result);
				}

				if (result !== before) {
					const change = migration === '' ? 'removed' : typeof migration === 'string' ? `→ ${migration}` : Object.entries(migration).map(([from, to]) => `${from} → ${to}`).join(', ');
					this.markMigrated(`${selector} ${inputName} ${change}`, fileName);
				}
			}
		}

		return result;
	}

	/**
	 * Removes all occurrences of a static or bound attribute on elements matching the given selector.
	 *
	 * Handles:
	 * - Static boolean: `<lu-divider withRole>`
	 * - Static with value: `<lu-divider withRole="true">`
	 * - One-way bound: `<lu-divider [withRole]="expr">`
	 *
	 * The preceding whitespace is included in the removal to keep the markup clean.
	 */
	private removeAttribute(template: string, selector: string, attrName: string): string {
		return updateContent(template, (updates) => {
			const htmlAst = new HtmlAst(template);

			htmlAst.visitElements(selector, (el) => {
				const elAst = new HtmlAstVisitor(el);

				// Static text attribute: `attrName` (boolean) or `attrName="value"`
				elAst.visitAttribute(attrName, (attr) => {
					updates.push(removeAttributeUpdate(template, attr));
				});

				// Bound attribute: `[attrName]="expr"`
				elAst.visitBoundAttribute(attrName, (attr) => {
					updates.push(removeAttributeUpdate(template, attr));
				});
			});
		});
	}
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

/** Whether the identifier is an element of an `imports` or `exports` array (NgModule, component, TestBed…). */
function isImportsElement(node: Identifier): boolean {
	const array = node.parent;
	return isArrayLiteralExpression(array) && isPropertyAssignment(array.parent) && isIdentifier(array.parent.name) && ['imports', 'exports'].includes(array.parent.name.text);
}

/** Removes an element of a list, with the comma that separates it from its neighbour. */
function removeListElement(sourceFile: SourceFile, elements: readonly Node[], element: Node): FileUpdate {
	const index = elements.indexOf(element);
	const content = sourceFile.text;
	const start = index > 0 && index === elements.length - 1 ? elements[index - 1].getEnd() : element.getStart(sourceFile);
	const end = index < elements.length - 1 ? elements[index + 1].getStart(sourceFile) : element.getEnd();

	return { position: start, oldContent: content.slice(start, end), newContent: '' };
}
