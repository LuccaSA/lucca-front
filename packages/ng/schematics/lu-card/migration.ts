import { Tree } from '@angular-devkit/schematics';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import type { TmplAstElement } from '@angular/compiler';
import { applyToUpdateRecorder } from '@schematics/angular/utility/change';
import { posix } from 'path';
import {
	ArrayLiteralExpression,
	createSourceFile,
	Expression,
	ImportDeclaration,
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
	NamedImports,
	Node,
	ScriptTarget,
	SourceFile,
} from 'typescript';
import {
	applyUpdates,
	createVisitor,
	currentSchematicContext,
	extractNgTemplates,
	extractNgTemplatesIncludingHtml,
	FileUpdate,
	HtmlAst,
	insertAngularImportIfNeeded,
	insertTSImportIfNeeded,
	isInterestingNode,
	TemplateNode,
	updateContent,
} from '../lib';

export type CardStatus = 'converted' | 'to review' | 'not converted';

export interface CardReportEntry {
	file: string;
	line: number;
	status: CardStatus;
	reasons: string[];
}

const entrypoint = '@lucca-front/ng/card';
const oldEntrypoint = '@lucca-front/ng/resource-card';

const card = 'lu-resource-card';
const wrapper = 'lu-resource-card-wrapper';
const action = 'luResourceCardAction';

/** Symbols of `@lucca-front/ng/resource-card` that the components import, and what still needs them in a template. */
const oldSymbols: Record<string, RegExp> = {
	ResourceCardComponent: /<lu-resource-card(?![\w-])/,
	ResourceCardWrapperComponent: /<lu-resource-card-wrapper(?![\w-])/,
	ResourceCardButtonComponent: /\bluResourceCardAction\b/,
	ResourceCardLinkComponent: /\bluResourceCardAction\b/,
};

/** Drag and drop goes through `cdkDrag` and `luReorder` with lu-card: it is left to the team. */
const dragAndDrop = /^\[?\(?(draggable|cdkDrag\w*|cdkDropList\w*|luReorder\w*)\)?\]?$/;

interface TemplateContext {
	/** Path of the file holding the template, as written in the report. */
	file: string;
	/** Content of that file, used to turn offsets into line numbers. */
	fileContent: string;
	/** Offset of the template inside that file. */
	offset: number;
	/** What this template now needs from `@lucca-front/ng/card`. */
	needs: Set<string>;
	entries: CardReportEntry[];
}

/** Attribute as written in the template. */
interface RawAttribute {
	name: string;
	value: string;
	source: string;
	/** Offset from the start of the tag. */
	index: number;
}

interface Analysis {
	node: TmplAstElement;
	blockers: string[];
	notes: string[];
	updates: FileUpdate[];
}

/** `templates` holds the external templates already migrated, and what they need: several components can share one. */
export function migrateComponent(path: string, content: string, tree: Tree, entries: CardReportEntry[], templates: Map<string, Set<string>>): string {
	const sourceFile = createSourceFile(path, content, ScriptTarget.ESNext);
	const files = new Set([path]);
	const needs = new Set<string>();
	const migratedTemplates: string[] = [];

	// External templates are rewritten in place, they are not part of the component file.
	extractNgTemplatesIncludingHtml(sourceFile, tree, path)
		.filter((template) => template.filePath !== path)
		.forEach((template) => {
			const file = posix.normalize(template.filePath);
			files.add(file);

			if (!templates.has(file)) {
				const context: TemplateContext = { file, fileContent: template.content, offset: 0, needs: new Set(), entries };
				const migrated = migrateTemplate(template.content, context);
				templates.set(file, context.needs);

				if (migrated !== template.content) {
					tree.overwrite(file, migrated);
				}
			}

			templates.get(file)!.forEach((symbol) => needs.add(symbol));
			migratedTemplates.push(tree.readText(file));
		});

	const result = applyUpdates(
		content,
		extractNgTemplates(sourceFile).map((template) => {
			const context: TemplateContext = { file: path, fileContent: content, offset: template.offsetStart, needs, entries };
			const newContent = migrateTemplate(template.content, context);
			migratedTemplates.push(newContent);
			return { position: template.offsetStart, oldContent: template.content, newContent };
		}),
	);

	if (needs.size === 0) {
		return result;
	}

	const addNote = (note: string) =>
		entries
			.filter((entry) => entry.status !== 'not converted' && files.has(`/${entry.file}`))
			.forEach((entry) => {
				entry.status = 'to review';
				entry.reasons.push(note);
			});

	const styles = getOverridingStyles(path, sourceFile, tree);

	if (styles.length > 0) {
		addNote(`${styles.join(', ')} styles the resource card, check that it still applies`);
	}

	const symbols = [...needs].join(', ');

	if (/standalone\s*:\s*false/.test(content)) {
		addNote(`standalone: false, import ${symbols} in the NgModule`);
		return result;
	}

	if ((content.match(/@Component\s*\(/g) ?? []).length > 1) {
		addNote(`several components in ${path.replace(/^\//, '')}, import ${symbols} by hand`);
		return result;
	}

	if (hasUnnamedImport(sourceFile, entrypoint)) {
		addNote(`${entrypoint} is imported without named imports, import ${symbols} by hand`);
		return result;
	}

	if (hasOpaqueImports(sourceFile)) {
		addNote(`imports is not an array, add ${symbols} to it by hand`);
		return result;
	}

	tree.overwrite(path, result);

	// Imports are inserted one symbol at a time: every insertion shifts the offsets the next one relies on.
	for (const symbol of needs) {
		const updatedSourceFile = createSourceFile(path, tree.readText(path), ScriptTarget.ESNext);
		const recorder = tree.beginUpdate(path);
		// An existing import may give the symbol another name: the component imports that one.
		applyToUpdateRecorder(recorder, [insertTSImportIfNeeded(updatedSourceFile, path, symbol, entrypoint), ...insertAngularImportIfNeeded(updatedSourceFile, path, getLocalName(updatedSourceFile, entrypoint, symbol))]);
		tree.commitUpdate(recorder);
	}

	// The deprecated symbols go once no template of the component uses them.
	const remaining = migratedTemplates.join('\n');
	for (const [symbol, usage] of Object.entries(oldSymbols)) {
		if (usage.test(remaining)) {
			continue;
		}

		const removed = removeSymbol(tree.readText(path), path, symbol);
		if (removed === null) {
			addNote(`${symbol} is still used in ${path.replace(/^\//, '')}, outside the imports`);
		} else {
			tree.overwrite(path, removed);
		}
	}

	return tree.readText(path);
}

function migrateTemplate(template: string, context: TemplateContext): string {
	if (!template.includes('resource-card') && !template.includes(action)) {
		return template;
	}

	return updateContent(template, (updates) => {
		const parents = new Map<TemplateNode, TemplateNode | undefined>();
		const cards: Analysis[] = [];
		const wrappers = new Map<TmplAstElement, Analysis>();
		const actions: TmplAstElement[] = [];

		new HtmlAst(template).visitNodes((node, parent) => {
			// Parents are visited first: the whole ancestor chain is known when a card is reached.
			parents.set(node, parent);

			if (!isInterestingNode(node)) {
				return;
			}

			if (node.name === wrapper) {
				wrappers.set(node, analyzeWrapper(template, node));
			} else if (node.name === card) {
				cards.push(analyzeCard(template, node));
			} else if (getAttributes(template, node).some(({ name }) => name === action)) {
				actions.push(node);
			}
		});

		const wrapperOf = (node: TmplAstElement) => getAncestors(node, parents).find((ancestor) => ancestor.name === wrapper);

		// A wrapper and its cards go together: lu-card only takes the list item role, and only reads the size of lu-card-wrapper.
		for (const analysis of cards) {
			const parentWrapper = wrapperOf(analysis.node);
			if (parentWrapper) {
				// Only a static true value is known: `grid="false"` and interpolations may not enable it.
				const grid = getAttributes(template, parentWrapper).some(({ name, value }) => name === 'grid' && ['', 'true'].includes(value));
				analysis.blockers = analysis.blockers.filter((blocker) => !(grid && blocker === gridBlocker));
			}

			if (analysis.blockers.length > 0 && parentWrapper) {
				wrappers.get(parentWrapper)!.blockers.push('a card in it is not converted');
			}
		}

		for (const analysis of cards) {
			const parentWrapper = wrapperOf(analysis.node);
			if (parentWrapper && wrappers.get(parentWrapper)!.blockers.length > 0 && analysis.blockers.length === 0) {
				analysis.blockers.push('its lu-resource-card-wrapper is not converted');
			}
		}

		for (const analysis of [...wrappers.values(), ...cards]) {
			report(analysis, context);

			if (analysis.blockers.length === 0) {
				updates.push(...analysis.updates);
				context.needs.add(analysis.node.name === wrapper ? 'CardWrapperComponent' : 'CardComponent');
				if (analysis.node.name === card) {
					context.needs.add('CardActionDirective');
				}
			}
		}

		// An action is migrated with its card: one projected from elsewhere cannot be.
		for (const node of actions) {
			if (!getAncestors(node, parents).some((ancestor) => ancestor.name === card)) {
				report({ node, blockers: [`${action} outside a lu-resource-card, migrate it with its card`], notes: [], updates: [] }, context);
			}
		}
	});
}

function report({ node, blockers, notes }: Analysis, context: TemplateContext): void {
	const start = context.offset + node.startSourceSpan.start.offset;
	const entry = { file: context.file.replace(/^\//, ''), line: context.fileContent.slice(0, start).split('\n').length };

	if (blockers.length > 0) {
		context.entries.push({ ...entry, status: 'not converted', reasons: [...new Set(blockers)] });
	} else {
		context.entries.push({ ...entry, status: notes.length > 0 ? 'to review' : 'converted', reasons: notes });
	}
}

const gridBlocker = 'grid on a card outside a grid wrapper, lu-card has no equivalent';

/** A card is converted only when every part of it is understood: anything else is reported and left untouched. */
function analyzeCard(template: string, node: TmplAstElement): Analysis {
	const blockers: string[] = [];
	const updates: FileUpdate[] = [...renameTag(template, node, 'lu-card')];

	for (const attribute of getAttributes(template, node)) {
		const { name, value } = attribute;

		if (dragAndDrop.test(name)) {
			blockers.push(`${name}, drag and drop goes through cdkDrag and luReorder with lu-card`);
		} else if (name === 'grid' && ['', 'true'].includes(value)) {
			// The layout of a card in a grid wrapper: lu-card takes it from lu-card-wrapper.
			blockers.push(gridBlocker);
			updates.push(removeAttribute(template, node, attribute));
		} else if (name === 'grid' && value === 'false') {
			updates.push(removeAttribute(template, node, attribute));
		} else if (name === '[grid]' || name === 'grid') {
			blockers.push(`${name} on a card, lu-card takes its layout from lu-card-wrapper`);
		} else if (name === 'class' && /\bresourceCard/.test(value)) {
			blockers.push(`class="${value}", the resourceCard classes are no longer set`);
		} else if (/^(\[(class|ngClass|attr\.class)\])$/.test(name)) {
			blockers.push(`${name} on the card, its classes are unknown`);
		} else if (/^(role|\[attr\.role\])$/.test(name)) {
			blockers.push(`${name} on the card, lu-card sets the list item role in a wrapper`);
		} else if (name.startsWith('#') || name.startsWith('ref-')) {
			blockers.push(`template reference ${name} would point to CardComponent instead of ResourceCardComponent`);
		}
	}

	const actions: TmplAstElement[] = [];

	for (const child of node.children) {
		const blocker = analyzeCardChild(template, child, actions, updates);
		if (blocker) {
			blockers.push(blocker);
		}
	}

	if (actions.length === 0) {
		blockers.push(`no ${action} in the title, lu-card needs a link or a button`);
	} else if (actions.length > 1) {
		blockers.push(`several ${action}, lu-card takes only one`);
	}

	return { node, blockers, notes: [], updates };
}

/** Where a child of the card goes in lu-card. Returns why it cannot go anywhere. */
function analyzeCardChild(template: string, child: TemplateNode, actions: TmplAstElement[], updates: FileUpdate[]): string | null {
	const compiler = currentSchematicContext.angularCompiler;

	if (child instanceof compiler.TmplAstText) {
		return child.value.trim() ? 'text in the title, lu-card only keeps the action there' : null;
	}

	if (child instanceof compiler.TmplAstBoundText) {
		return 'text in the title, lu-card only keeps the action there';
	}

	// `*ngIf` and the like wrap the element in a template: the attributes are those of the element.
	const element = child instanceof compiler.TmplAstTemplate && child.tagName && child.tagName !== 'ng-template' ? child.children.find(isInterestingNode) : child;

	if (!isInterestingNode(element)) {
		return 'control flow or projected content in the card, check where its content goes';
	}

	const attributes = getAttributes(template, element);
	const names = attributes.map(({ name }) => name);

	if (names.includes(action)) {
		actions.push(element);
		if (!['a', 'button'].includes(element.name)) {
			return `${action} on ${element.name}, luCardAction only applies to a and button`;
		}
		if (element.name === 'a' && names.some((name) => /^\[?disabled\]?$/.test(name))) {
			return 'disabled on the link, remove its href instead: luCardAction has no disabled input';
		}
		const reference = names.find((name) => name.startsWith('#') || name.startsWith('ref-'));
		if (reference) {
			return `template reference ${reference} on the action would point to the element instead of ResourceCard${element.name === 'a' ? 'Link' : 'Button'}Component`;
		}
		const disabled = attributes.find(({ name }) => name === 'disabled');
		if (disabled && disabled.value.includes('{{')) {
			return 'interpolated disabled on the action, the native attribute disables the button whatever its value';
		}
		if (disabled?.value === 'false') {
			// The old input read it as false: the native attribute would disable the button.
			updates.push(removeAttribute(template, element, disabled));
		}
		updates.push(renameAttribute(template, element, attributes.find(({ name }) => name === action)!, 'luCardAction'));
		return null;
	}

	if (names.includes('resourceCardIllustration')) {
		updates.push(renameAttribute(template, element, attributes.find(({ name }) => name === 'resourceCardIllustration')!, 'cardHeaderStartSlot'));
		return null;
	}

	if (names.includes('resourceCardContent')) {
		// An ng-container that only selected the slot has nothing left to do.
		if (element.name === 'ng-container' && attributes.length === 1 && element.endSourceSpan) {
			const { startSourceSpan, endSourceSpan } = element;
			updates.push(
				{ position: startSourceSpan.start.offset, oldContent: template.slice(startSourceSpan.start.offset, startSourceSpan.end.offset), newContent: '' },
				{ position: endSourceSpan.start.offset, oldContent: template.slice(endSourceSpan.start.offset, endSourceSpan.end.offset), newContent: '' },
			);
		} else {
			updates.push(removeAttribute(template, element, attributes.find(({ name }) => name === 'resourceCardContent')!));
		}
		return null;
	}

	if (names.includes('resourceCardInfos')) {
		return 'resourceCardInfos, lu-card has no place for infos next to the title';
	}

	if (names.includes('resourceCardAction')) {
		return 'resourceCardAction, lu-card has no place for an action next to the title';
	}

	return `${element.name} in the title, lu-card only keeps the action there`;
}

function analyzeWrapper(template: string, node: TmplAstElement): Analysis {
	const blockers: string[] = [];

	for (const { name, value } of getAttributes(template, node)) {
		if (dragAndDrop.test(name)) {
			blockers.push(`${name}, drag and drop goes through cdkDrag and luReorder with lu-card`);
		} else if (name === 'class' && /\bresourceCard/.test(value)) {
			blockers.push(`class="${value}", the resourceCard classes are no longer set`);
		} else if (/^(\[(class|ngClass|attr\.class)\])$/.test(name)) {
			blockers.push(`${name} on the wrapper, its classes are unknown`);
		} else if (/^(role|\[attr\.role\])$/.test(name)) {
			blockers.push(`${name} on the wrapper, lu-card-wrapper sets the list role`);
		} else if (name.startsWith('#') || name.startsWith('ref-')) {
			blockers.push(`template reference ${name} would point to CardWrapperComponent instead of ResourceCardWrapperComponent`);
		}
	}

	const others = findNonCards(node.children);
	if (others.length > 0) {
		blockers.push(`${others.join(', ')} in the wrapper, lu-card-wrapper lists cards only`);
	}

	return { node, blockers, notes: [], updates: renameTag(template, node, 'lu-card-wrapper') };
}

/** What a wrapper renders besides cards, control flow and `ng-container` aside. */
function findNonCards(nodes: TemplateNode[]): string[] {
	const compiler = currentSchematicContext.angularCompiler;

	return nodes.flatMap((node): string[] => {
		if (node instanceof compiler.TmplAstText) {
			return node.value.trim() ? ['text'] : [];
		}
		if (node instanceof compiler.TmplAstBoundText) {
			return ['text'];
		}
		if (node instanceof compiler.TmplAstIfBlock) {
			return node.branches.flatMap((branch: { children: TemplateNode[] }) => findNonCards(branch.children));
		}
		if (node instanceof compiler.TmplAstForLoopBlock) {
			return [...findNonCards(node.children), ...(node.empty ? findNonCards(node.empty.children) : [])];
		}
		if (node instanceof compiler.TmplAstSwitchBlock) {
			const groups = ('groups' in node ? node.groups : node.cases) as Array<{ children: TemplateNode[] }>;
			return groups.flatMap((group) => findNonCards(group.children));
		}
		// An outlet renders content the template does not show.
		if (isOutlet(node)) {
			return ['ngTemplateOutlet or ngComponentOutlet'];
		}
		if (node instanceof compiler.TmplAstTemplate && node.tagName && node.tagName !== 'ng-template') {
			return findNonCards(node.children);
		}
		if (isInterestingNode(node)) {
			if (node.name === card) {
				return [];
			}
			if (node.name === 'ng-container') {
				return findNonCards(node.children);
			}
			return [node.name];
		}
		if (node instanceof compiler.TmplAstTemplate) {
			return ['ng-template'];
		}
		if (node instanceof compiler.TmplAstContent) {
			return ['ng-content'];
		}
		if (node instanceof compiler.TmplAstDeferredBlock) {
			return ['@defer'];
		}
		// `@let` renders nothing.
		return node instanceof compiler.TmplAstLetDeclaration ? [] : ['unknown content'];
	});
}

function isOutlet(node: TemplateNode): boolean {
	const { attributes = [], inputs = [], templateAttrs = [] } = node as { attributes?: Array<{ name: string }>; inputs?: Array<{ name: string }>; templateAttrs?: Array<{ name: string }> };
	return [...attributes, ...inputs, ...templateAttrs].some(({ name }) => /^ng(Template|Component)Outlet$/.test(name));
}

function renameTag(template: string, node: TmplAstElement, name: string): FileUpdate[] {
	const start = node.startSourceSpan.start.offset;
	const updates = [{ position: start + 1, oldContent: node.name, newContent: name }];

	if (node.endSourceSpan && node.endSourceSpan.start.offset !== node.startSourceSpan.start.offset) {
		const end = node.endSourceSpan.start.offset;
		updates.push({ position: end + 2, oldContent: template.slice(end + 2, end + 2 + node.name.length), newContent: name });
	}

	return updates;
}

function renameAttribute(template: string, node: TmplAstElement, attribute: RawAttribute, name: string): FileUpdate {
	return { position: node.startSourceSpan.start.offset + attribute.index, oldContent: attribute.name, newContent: name };
}

function removeAttribute(template: string, node: TmplAstElement, attribute: RawAttribute): FileUpdate {
	let position = node.startSourceSpan.start.offset + attribute.index;
	const end = position + attribute.source.length;

	while (position > 0 && /[ \t]/.test(template[position - 1])) {
		position--;
	}

	return { position, oldContent: template.slice(position, end), newContent: '' };
}

/** Style sheets of the component, inline `styles` included, that target the resource card classes. */
function getOverridingStyles(path: string, sourceFile: SourceFile, tree: Tree): string[] {
	const files = [...sourceFile.getFullText().matchAll(/['"`]([^'"`\n]+\.(?:scss|sass))['"`]/g)]
		.map(([, url]) => posix.join(posix.dirname(path), url))
		.filter((file) => tree.exists(file) && findStyleOverrides(tree.readText(file)).length > 0)
		.map((file) => posix.basename(file));
	const inline = getComponentProperties(sourceFile, 'styles').some((styles) => findStyleOverrides(styles.getText(sourceFile)).length > 0);

	return inline ? [...files, 'styles'] : files;
}

export function findStyleOverrides(styles: string): Array<{ line: number; source: string }> {
	return styles
		.split('\n')
		.flatMap((source, index) => (/\.resourceCard|lu-resource-card|--components-resourceCard/.test(source) && !/^\s*(\/\/|\/\*|\*|@use|@forward|@import)/.test(source) ? [{ line: index + 1, source: source.trim() }] : []));
}

/** Initializers of a metadata property, in every @Component of the file. */
function getComponentProperties(sourceFile: SourceFile, name: string): Expression[] {
	const initializers: Expression[] = [];

	sourceFile.forEachChild(
		createVisitor(isDecorator, (decorator) => {
			const call = decorator.expression;
			const metadata = isCallExpression(call) && isIdentifier(call.expression) && call.expression.text === 'Component' ? call.arguments[0] : undefined;

			if (metadata && isObjectLiteralExpression(metadata)) {
				metadata.properties
					.filter(isPropertyAssignment)
					.filter((property) => isIdentifier(property.name) && property.name.text === name)
					.forEach((property) => initializers.push(property.initializer));
			}
		}),
	);

	return initializers;
}

/** `imports: SHARED_IMPORTS` cannot be completed: the new component would be out of the compilation scope. */
function hasOpaqueImports(sourceFile: SourceFile): boolean {
	return getComponentProperties(sourceFile, 'imports').some((imports) => !isArrayLiteralExpression(imports));
}

function getImportDeclarations(sourceFile: SourceFile, module: string): ImportDeclaration[] {
	return sourceFile.statements.filter(isImportDeclaration).filter((declaration) => isStringLiteralLike(declaration.moduleSpecifier) && declaration.moduleSpecifier.text === module);
}

/** The declaration importing `symbol` from `module`, and its specifier: a file may import an entrypoint more than once. */
function findImport(sourceFile: SourceFile, module: string, symbol: string): { declaration: ImportDeclaration; specifier: ImportSpecifier } | undefined {
	for (const declaration of getImportDeclarations(sourceFile, module)) {
		const bindings = declaration.importClause?.namedBindings;
		const specifier = bindings && isNamedImports(bindings) ? bindings.elements.find((element) => (element.propertyName ?? element.name).text === symbol) : undefined;
		if (specifier) {
			return { declaration, specifier };
		}
	}
	return undefined;
}

/** `import * as Cards` or `import '…'`: the import helpers only complete named imports. */
function hasUnnamedImport(sourceFile: SourceFile, module: string): boolean {
	return getImportDeclarations(sourceFile, module).some((declaration) => !declaration.importClause?.namedBindings || !isNamedImports(declaration.importClause.namedBindings));
}

function getLocalName(sourceFile: SourceFile, module: string, symbol: string): string {
	return findImport(sourceFile, module, symbol)?.specifier.name.text ?? symbol;
}

/**
 * The file without the import of `symbol` from the resource card entrypoint, and without it in the component imports.
 * `null` when the code still uses it elsewhere.
 */
function removeSymbol(content: string, path: string, symbol: string): string | null {
	const sourceFile = createSourceFile(path, content, ScriptTarget.ESNext, true);
	const found = findImport(sourceFile, oldEntrypoint, symbol);

	if (!found) {
		return content;
	}

	const { declaration, specifier } = found;
	const bindings = declaration.importClause!.namedBindings as NamedImports;

	const local = specifier.name.text;
	const usages: Node[] = [];
	const visit = (node: Node) => {
		if (isIdentifier(node) && node.text === local) {
			usages.push(node);
		}
		node.forEachChild(visit);
	};
	sourceFile.forEachChild(visit);

	const inImports = getComponentProperties(sourceFile, 'imports')
		.filter(isArrayLiteralExpression)
		.flatMap((imports: ArrayLiteralExpression) => imports.elements.filter((element) => isIdentifier(element) && element.text === local).map((element) => ({ imports, element })));

	// The import specifier and the component imports: anything more is a use in the code.
	if (usages.length > 1 + inImports.length) {
		return null;
	}

	const updates = inImports.map(({ imports, element }) => removeListItem(content, imports.elements, element));
	const elements = bindings.elements;

	if (elements.length === 1) {
		let end = declaration.getEnd();
		while (/[ \t]/.test(content[end] ?? '')) {
			end++;
		}
		if (content[end] === '\n') {
			end++;
		}
		updates.push({ position: declaration.getStart(), oldContent: content.slice(declaration.getStart(), end), newContent: '' });
	} else {
		updates.push(removeListItem(content, elements, specifier));
	}

	return applyUpdates(content, updates);
}

/** Removes an item of a comma-separated list, with the separator that goes with it. */
function removeListItem(content: string, items: readonly Node[], item: Node): FileUpdate {
	const index = items.indexOf(item);
	const [start, end] = index < items.length - 1 ? [item.getStart(), items[index + 1].getStart()] : index > 0 ? [items[index - 1].getEnd(), item.getEnd()] : [item.getStart(), item.getEnd()];

	return { position: start, oldContent: content.slice(start, end), newContent: '' };
}

function getAncestors(node: TemplateNode, parents: Map<TemplateNode, TemplateNode | undefined>): TmplAstElement[] {
	const ancestors: TmplAstElement[] = [];
	for (let ancestor = parents.get(node); ancestor; ancestor = parents.get(ancestor)) {
		if (isInterestingNode(ancestor)) {
			ancestors.push(ancestor);
		}
	}
	return ancestors;
}

/** Attributes read from the source: the AST splits two-way bindings and moves structural directives to a parent node. */
function getAttributes(template: string, element: TmplAstElement): RawAttribute[] {
	const tag = template.slice(element.startSourceSpan.start.offset, element.startSourceSpan.end.offset).replace(/\/?>$/, '');
	const nameLength = tag.match(/^<[^\s/>]+/)![0].length;

	return [...tag.slice(nameLength).matchAll(/([^\s=]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'>]+))?/g)].map((match) => ({
		name: match[1],
		value: (match[2] ?? '').replace(/^(["'])([\s\S]*)\1$/, '$2'),
		source: match[0],
		index: nameLength + match.index,
	}));
}
