import { Tree } from '@angular-devkit/schematics';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import type { TmplAstElement } from '@angular/compiler';
import { applyToUpdateRecorder } from '@schematics/angular/utility/change';
import {
	ArrowFunction,
	ClassDeclaration,
	createSourceFile,
	FunctionExpression,
	getDecorators,
	isArrayLiteralExpression,
	isArrowFunction,
	isBindingElement,
	isCallExpression,
	isClassDeclaration,
	isFunctionExpression,
	isIdentifier,
	isImportDeclaration,
	isMethodDeclaration,
	isNamedImports,
	isObjectBindingPattern,
	isObjectLiteralExpression,
	isPropertyAccessExpression,
	isPropertyAssignment,
	isPropertyDeclaration,
	isStringLiteralLike,
	isTypeReferenceNode,
	MethodDeclaration,
	Node as TsNode,
	ParameterDeclaration,
	ScriptTarget,
	SourceFile,
	SyntaxKind,
} from 'typescript';
import {
	currentSchematicContext,
	extractNgTemplatesIncludingHtml,
	FileUpdate,
	HtmlAst,
	HtmlAstVisitor,
	insertAngularImportIfNeeded,
	insertTSImportIfNeeded,
	updateAngularTemplate,
	updateContent,
} from '../lib';

const reorderEntrypoint = '@lucca-front/ng/reorder';

const cdkDragDropEntrypoint = '@angular/cdk/drag-drop';

const todoComment = '<!-- TODO: add luReorderItemLabel -->';

const handleTodoComment = '<!-- TODO: add <lu-reorder-handle /> -->';

/** Classes of the former handle that would style `lu-reorder-handle` as a button, whereas it renders its own `luButton`. */
const buttonClassPattern = /^(button|mod-.+|is-.+|palette-.+)$/;

/** Lucca Front items that already render a `lu-reorder-handle` once their list has `luReorder`. */
function hasBuiltInHandle(item: TmplAstElement): boolean {
	return ['lu-resource-card', 'lu-sortable-list-item'].includes(item.name) || hasAttribute(item, 'luDataTableRow');
}

/** Properties of `CdkDragDrop` that `ReorderEvent` also provides: a handler reading anything else cannot be migrated. */
const reorderEventProperties = ['previousIndex', 'currentIndex', 'previousContainer', 'container'];

/** A `(cdkDropListDropped)` handler, written as a plain call to a component method: `drop($event)`, `drop($event, list)`… */
interface HandlerCall {
	methodName: string;
	/** Position of `$event` in the call, `-1` when the handler does not receive it. */
	eventIndex: number;
}

type HandlerAnalysis = { migratable: true; call: HandlerCall; retype: boolean } | { migratable: false; reason: string };

interface MigrationState {
	/** Handlers whose `CdkDragDrop` parameter becomes a `ReorderEvent`, by method name. */
	retypedHandlers: Map<string, number>;
	symbolsToImport: Set<string>;
	/** Whether a `cdkDragHandle` element was replaced with `lu-reorder-handle`, so `CdkDragHandle` may no longer be used. */
	handlesReplaced: boolean;
}

export function migrateComponent(path: string, content: string, tree: Tree): string {
	const sourceFile = createSourceFile(path, content, ScriptTarget.ESNext, true);
	const templates = extractNgTemplatesIncludingHtml(sourceFile, tree, path);

	if (!templates.some((template) => template.content.includes('cdkDropListDropped'))) {
		return content;
	}

	const components = getComponentClasses(sourceFile);

	// Templates cannot be matched to their class when a file declares several components.
	if (components.length !== 1) {
		currentSchematicContext.warn(`${path}: this file declares several components, migrate its cdkDropList lists to luReorder manually.`);
		return content;
	}

	const component = components[0];
	const state: MigrationState = { retypedHandlers: new Map(), symbolsToImport: new Set(), handlesReplaced: false };

	// External templates are rewritten in place, they are not part of the component file.
	templates
		.filter((template) => template.filePath !== path)
		.forEach((template) => {
			const migrated = migrateTemplate(template.filePath, template.content, component, state);

			if (migrated !== template.content) {
				tree.overwrite(template.filePath, migrated);
			}
		});

	let result = updateAngularTemplate(path, content, (template) => migrateTemplate(path, template, component, state));

	if (state.symbolsToImport.size === 0) {
		return result;
	}

	if (state.retypedHandlers.size > 0) {
		result = retypeHandlers(path, result, state.retypedHandlers);
		result = removeUnusedCdkImport(path, result, 'CdkDragDrop');
		state.symbolsToImport.add('ReorderEvent');
	}

	const standalone = !isStandaloneFalse(component);

	// `lu-reorder-handle` replaces `cdkDragHandle`: its import goes away once no template of the component uses it.
	if (state.handlesReplaced) {
		const migratedTemplates = extractNgTemplatesIncludingHtml(createSourceFile(path, result, ScriptTarget.ESNext, true), tree, path);

		if (!migratedTemplates.some((template) => template.content.includes('cdkDragHandle'))) {
			if (standalone) {
				result = removeComponentImport(path, result, 'CdkDragHandle');
			}
			result = removeUnusedCdkImport(path, result, 'CdkDragHandle');
		}
	}

	// Imports are inserted one symbol at a time: every insertion shifts the offsets the next one relies on.
	tree.overwrite(path, result);

	// Each TS import is inserted before the existing ones: going backwards keeps them sorted.
	// The directives of a non-standalone component are imported by its NgModule, not by the component file.
	['ReorderItemLabelDirective', 'ReorderHandleComponent', 'ReorderEvent', 'ReorderDirective']
		.filter((symbol) => state.symbolsToImport.has(symbol) && (standalone || symbol === 'ReorderEvent'))
		.forEach((symbol) => {
			const updatedSourceFile = createSourceFile(path, tree.readText(path), ScriptTarget.ESNext, true);
			const recorder = tree.beginUpdate(path);
			applyToUpdateRecorder(recorder, [insertTSImportIfNeeded(updatedSourceFile, path, symbol, reorderEntrypoint)]);
			tree.commitUpdate(recorder);
		});

	const angularSymbols = ['ReorderDirective', 'ReorderItemLabelDirective', 'ReorderHandleComponent'].filter((symbol) => state.symbolsToImport.has(symbol));

	if (!standalone) {
		const symbolList = angularSymbols.length > 1 ? `${angularSymbols.slice(0, -1).join(', ')} and ${angularSymbols.at(-1)}` : angularSymbols[0];
		currentSchematicContext.warn(`${path}: this component is not standalone, add ${symbolList} to the imports of its NgModule.`);
	} else {
		angularSymbols.forEach((symbol) => {
			const updatedSourceFile = createSourceFile(path, tree.readText(path), ScriptTarget.ESNext, true);
			const recorder = tree.beginUpdate(path);
			applyToUpdateRecorder(recorder, insertAngularImportIfNeeded(updatedSourceFile, path, symbol));
			tree.commitUpdate(recorder);
		});
	}

	return tree.readText(path);
}

/**
 * Adds `luReorder` next to `cdkDropList` and moves its `(cdkDropListDropped)` handler to `(luReorder)`, which also emits
 * for the moves made with the keyboard or the handle menu. A list is left untouched when its handler might read
 * a `CdkDragDrop` property that `ReorderEvent` does not provide.
 */
function migrateTemplate(path: string, template: string, component: ClassDeclaration, state: MigrationState): string {
	if (!template.includes('cdkDropListDropped')) {
		return template;
	}

	return updateContent(template, (updates) => {
		const htmlAst = new HtmlAst(template);
		const lists: TmplAstElement[] = [];
		const commentedItems = new Set<number>();

		htmlAst.visitElements(/.*/, (element) => {
			if (hasAttribute(element, 'cdkDropList')) {
				lists.push(element);
			}
		});

		const candidates = lists.flatMap((list) => {
			const dropped = list.outputs.find((output) => output.name === 'cdkDropListDropped');
			const cdkDropList = list.attributes.find((attribute) => attribute.name === 'cdkDropList');

			if (!dropped || !cdkDropList) {
				return [];
			}

			const listSnippet = getOpeningTagSnippet(template, list);

			if (hasBinding(list, 'luReorder')) {
				currentSchematicContext.warn(
					`${path}: ${listSnippet} already has luReorder but still listens to (cdkDropListDropped): move its handler to (luReorder), which also emits for the moves made with the keyboard or the handle menu.`,
				);
				return [];
			}

			const handler = dropped.handler instanceof currentSchematicContext.angularCompiler.ASTWithSource ? (dropped.handler.source ?? '') : '';
			return [{ list, dropped, cdkDropList, listSnippet, analysis: analyzeHandler(component, handler) }];
		});

		// A handler is retyped once for all its lists: it cannot be when they pass `$event` at different positions
		const eventIndexes = new Map<string, Set<number>>();
		candidates.forEach(({ analysis }) => {
			if (analysis.migratable && analysis.retype) {
				eventIndexes.set(analysis.call.methodName, (eventIndexes.get(analysis.call.methodName) ?? new Set()).add(analysis.call.eventIndex));
			}
		});

		candidates.forEach(({ list, dropped, cdkDropList, listSnippet, analysis }) => {
			if (!analysis.migratable) {
				currentSchematicContext.warn(`${path}: ${listSnippet} was not migrated to luReorder, ${analysis.reason}.`);
				return;
			}

			if (analysis.retype && (eventIndexes.get(analysis.call.methodName)?.size ?? 0) > 1) {
				currentSchematicContext.warn(
					`${path}: ${listSnippet} was not migrated to luReorder, ${analysis.call.methodName}() receives $event at different positions in its lists.`,
				);
				return;
			}

			const droppedStart = dropped.sourceSpan.start.offset;
			const droppedName = droppedStart + template.slice(droppedStart, dropped.sourceSpan.end.offset).indexOf('cdkDropListDropped');

			updates.push({ position: cdkDropList.sourceSpan.end.offset, oldContent: '', newContent: ' luReorder' }, { position: droppedName, oldContent: 'cdkDropListDropped', newContent: 'luReorder' });

			if (analysis.retype) {
				state.retypedHandlers.set(analysis.call.methodName, analysis.call.eventIndex);
			}

			state.symbolsToImport.add('ReorderDirective');
			currentSchematicContext.logSuccess(`Adding luReorder on ${listSnippet} in ${path}`);

			const { unlabelledItems, replacedHandles, keptHandles, itemsWithoutHandle } = migrateItems(template, list, lists, updates, commentedItems, state);

			if (unlabelledItems.length > 0) {
				currentSchematicContext.warn(
					`${path}: give an accessible name to the items of ${listSnippet} with luReorderItemLabel (and import ReorderItemLabelDirective), they are marked with a TODO comment: ${unlabelledItems.join(', ')}`,
				);
			}

			if (replacedHandles.length > 0) {
				currentSchematicContext.warn(
					`${path}: the drag handles of ${listSnippet} were replaced with <lu-reorder-handle />, which renders its own button and icon: check that nothing was lost from their content or bindings: ${replacedHandles.join(', ')}`,
				);
			}

			if (keptHandles.length > 0) {
				currentSchematicContext.warn(
					`${path}: the drag handles of ${listSnippet} carry a template reference that the template may use, they were kept: replace them with <lu-reorder-handle /> (and import ReorderHandleComponent), their items are marked with a TODO comment: ${keptHandles.join(', ')}`,
				);
			}

			if (itemsWithoutHandle.length > 0) {
				currentSchematicContext.warn(
					`${path}: add a <lu-reorder-handle /> to the items of ${listSnippet} (and import ReorderHandleComponent), so they can be moved without dragging, they are marked with a TODO comment: ${itemsWithoutHandle.join(', ')}`,
				);
			}
		});
	});
}

/**
 * Items have no generic way to get a label: the ones without `luReorderItemLabel` are marked with a TODO comment.
 * Their `cdkDragHandle` elements are replaced with `lu-reorder-handle`, and the items without a handle are marked with a TODO comment,
 * unless they are Lucca Front items that render their own handle. A handle carrying a template reference (`#tooltip`) is kept,
 * and its item marked with a TODO comment: the rest of the template may use the reference.
 * Returns the snippets of the items and handles to check, for the log.
 */
function migrateItems(
	template: string,
	list: TmplAstElement,
	lists: TmplAstElement[],
	updates: FileUpdate[],
	commentedItems: Set<number>,
	state: MigrationState,
): { unlabelledItems: string[]; replacedHandles: string[]; keptHandles: string[]; itemsWithoutHandle: string[] } {
	const nestedLists = lists.filter((other) => other !== list && isWithin(other, list));
	const unlabelledItems: string[] = [];
	const replacedHandles: string[] = [];
	const keptHandles: string[] = [];
	const itemsWithoutHandle: string[] = [];

	new HtmlAstVisitor(list.children).visitElements(/.*/, (item) => {
		// Items of a nested list belong to that list, which is migrated on its own.
		if (!hasAttribute(item, 'cdkDrag') || nestedLists.some((nested) => isWithin(item, nested))) {
			return;
		}

		const position = item.sourceSpan.start.offset;

		if (commentedItems.has(position)) {
			return;
		}

		commentedItems.add(position);
		const todos: string[] = [];

		if (hasBinding(item, 'luReorderItemLabel')) {
			state.symbolsToImport.add('ReorderItemLabelDirective');
		} else {
			todos.push(todoComment);
			unlabelledItems.push(getOpeningTagSnippet(template, item));
		}

		const handles: TmplAstElement[] = [];
		let hasReorderHandle = false;

		new HtmlAstVisitor(item.children).visitElements(/.*/, (element) => {
			if (nestedLists.some((nested) => isWithin(element, nested))) {
				return;
			}

			if (element.name === 'lu-reorder-handle') {
				hasReorderHandle = true;
			} else if (hasAttribute(element, 'cdkDragHandle') && !handles.some((handle) => isWithin(element, handle))) {
				handles.push(element);
			}
		});

		const [referencedHandles, replaceableHandles] = partition(handles, hasReference);

		replaceableHandles.forEach((handle) => {
			replacedHandles.push(getOpeningTagSnippet(template, handle));
			updates.push({ position: handle.sourceSpan.start.offset, oldContent: template.slice(handle.sourceSpan.start.offset, getEnd(handle)), newContent: getReorderHandle(handle) });
		});

		if (replaceableHandles.length > 0) {
			state.symbolsToImport.add('ReorderHandleComponent');
			state.handlesReplaced = true;
		}

		if (referencedHandles.length > 0) {
			keptHandles.push(...referencedHandles.map((handle) => getOpeningTagSnippet(template, handle)));
			todos.push(handleTodoComment);
		} else if (handles.length === 0 && !hasReorderHandle && !hasBuiltInHandle(item)) {
			todos.push(handleTodoComment);
			itemsWithoutHandle.push(getOpeningTagSnippet(template, item));
		}

		if (todos.length > 0) {
			const lineBreak = getLineBreak(template, position);
			updates.push({ position, oldContent: '', newContent: todos.map((todo) => `${todo}${lineBreak}`).join('') });
		}
	});

	return { unlabelledItems, replacedHandles, keptHandles, itemsWithoutHandle };
}

/** `lu-reorder-handle` keeps the static classes of the former handle, except the button ones: it renders its own `luButton`. */
function getReorderHandle(handle: TmplAstElement): string {
	const classes = (handle.attributes.find((attribute) => attribute.name === 'class')?.value ?? '')
		.split(/\s+/)
		.filter((className) => className && className !== 'cdk-drag-handle' && !buttonClassPattern.test(className));

	return classes.length > 0 ? `<lu-reorder-handle class="${classes.join(' ')}" />` : '<lu-reorder-handle />';
}

/**
 * The template is only migrated when the handler is a component method whose `$event` parameter is typed `CdkDragDrop`
 * and only reads the properties `ReorderEvent` shares with it: anything else is left for a manual migration.
 */
function analyzeHandler(component: ClassDeclaration, handler: string): HandlerAnalysis {
	const call = parseHandlerCall(handler);

	if (!call) {
		return { migratable: false, reason: `its (cdkDropListDropped) handler "${handler.trim()}" is not a single method call` };
	}

	// The event is not read: both outputs can be bound to the same handler.
	if (call.eventIndex === -1) {
		return { migratable: true, call, retype: false };
	}

	const parameter = findHandlerParameter(component, call);

	if (!parameter) {
		return { migratable: false, reason: `${call.methodName}() is not a method of the component taking $event as parameter` };
	}

	const type = parameter.type;

	if (!type || !isTypeReferenceNode(type) || !isIdentifier(type.typeName) || type.typeName.text !== 'CdkDragDrop' || (type.typeArguments?.length ?? 0) > 2) {
		return { migratable: false, reason: `the $event parameter of ${call.methodName}() is not typed CdkDragDrop<T> or CdkDragDrop<T, O>` };
	}

	const unsupportedReads = getUnsupportedReads(parameter);

	if (unsupportedReads.length > 0) {
		return { migratable: false, reason: `${call.methodName}() reads ${unsupportedReads.join(', ')}, which ReorderEvent does not provide` };
	}

	return { migratable: true, call, retype: true };
}

function parseHandlerCall(handler: string): HandlerCall | null {
	const match = /^\s*([A-Za-z_$][\w$]*)\s*\(([^()]*)\)\s*;?\s*$/.exec(handler);

	if (!match) {
		return null;
	}

	const args = match[2].trim() ? match[2].split(',').map((arg) => arg.trim()) : [];
	const eventIndex = args.indexOf('$event');

	// `$event` has to be passed as is, and only once, for its reads to be tracked in the method.
	if (args.some((arg, index) => arg.includes('$event') && index !== eventIndex)) {
		return null;
	}

	return { methodName: match[1], eventIndex };
}

function findHandlerParameter(component: ClassDeclaration, call: HandlerCall): ParameterDeclaration | null {
	const members = component.members.filter((member) => (isMethodDeclaration(member) || isPropertyDeclaration(member)) && isIdentifier(member.name) && member.name.text === call.methodName);

	// Overloads would all need to be retyped.
	if (members.length !== 1) {
		return null;
	}

	const member = members[0];
	let implementation: MethodDeclaration | ArrowFunction | FunctionExpression | undefined;

	if (isMethodDeclaration(member)) {
		implementation = member;
	} else if (isPropertyDeclaration(member) && member.initializer && (isArrowFunction(member.initializer) || isFunctionExpression(member.initializer))) {
		implementation = member.initializer;
	}

	if (!implementation?.body) {
		return null;
	}

	return implementation.parameters[call.eventIndex] ?? null;
}

/**
 * Lists the reads of the event other than `event.previousIndex`, `event.currentIndex`, `event.previousContainer`
 * and `event.container` (and their own properties, like `event.container.data`). Any other use of the event, such as
 * passing it to another function, is reported as well.
 */
function getUnsupportedReads(parameter: ParameterDeclaration): string[] {
	const name = parameter.name;

	if (isObjectBindingPattern(name)) {
		return name.elements.filter((element) => !isBindingElement(element) || element.dotDotDotToken || !isSupportedProperty(element.propertyName ?? element.name)).map((element) => element.getText());
	}

	const body = (parameter.parent as MethodDeclaration | ArrowFunction | FunctionExpression).body;

	if (!isIdentifier(name) || !body) {
		return [parameter.getText()];
	}

	const reads: string[] = [];
	const visit = (node: TsNode): void => {
		if (isIdentifier(node) && node.text === name.text && !isPropertyName(node)) {
			const parent = node.parent;
			const isSupportedRead = isPropertyAccessExpression(parent) && parent.expression === node && isSupportedProperty(parent.name);

			if (!isSupportedRead) {
				reads.push(isPropertyAccessExpression(parent) && parent.expression === node ? parent.getText() : name.text);
			}
		}

		node.forEachChild(visit);
	};

	visit(body);

	return [...new Set(reads)];
}

function isSupportedProperty(node: TsNode): boolean {
	return isIdentifier(node) && reorderEventProperties.includes(node.text);
}

/** Whether the identifier names a property (`this.event`, `{ event: … }`) rather than referencing a variable. */
function isPropertyName(node: TsNode): boolean {
	const parent = node.parent;
	return (isPropertyAccessExpression(parent) && parent.name === node) || (isPropertyAssignment(parent) && parent.name === node);
}

function retypeHandlers(path: string, content: string, handlers: Map<string, number>): string {
	const sourceFile = createSourceFile(path, content, ScriptTarget.ESNext, true);
	const [component] = getComponentClasses(sourceFile);

	return updateContent(content, (updates) => {
		handlers.forEach((eventIndex, methodName) => {
			const type = findHandlerParameter(component, { methodName, eventIndex })?.type;

			if (type && isTypeReferenceNode(type)) {
				updates.push({ position: type.typeName.getStart(sourceFile), oldContent: 'CdkDragDrop', newContent: 'ReorderEvent' });
				currentSchematicContext.logSuccess(`Replacing CdkDragDrop with ReorderEvent in ${methodName}() in ${path}`);
			}
		});
	});
}

/** Removes a symbol of `@angular/cdk/drag-drop` from the TS imports once nothing else in the file refers to it. */
function removeUnusedCdkImport(path: string, content: string, symbol: string): string {
	const sourceFile = createSourceFile(path, content, ScriptTarget.ESNext, true);
	let isUsed = false;

	const visit = (node: TsNode): void => {
		if (isImportDeclaration(node)) {
			return;
		}

		if (isIdentifier(node) && node.text === symbol) {
			isUsed = true;
		}

		node.forEachChild(visit);
	};

	visit(sourceFile);

	if (isUsed) {
		return content;
	}

	const declaration = sourceFile.statements.filter(isImportDeclaration).find((statement) => isStringLiteralLike(statement.moduleSpecifier) && statement.moduleSpecifier.text === cdkDragDropEntrypoint);
	const namedBindings = declaration?.importClause?.namedBindings;

	if (!declaration || !namedBindings || !isNamedImports(namedBindings)) {
		return content;
	}

	const elements = namedBindings.elements;
	const index = elements.findIndex((element) => !element.propertyName && element.name.text === symbol);

	if (index === -1) {
		return content;
	}

	if (elements.length === 1 && !declaration.importClause?.name) {
		const start = declaration.getStart(sourceFile);
		let end = declaration.getEnd();
		end += content.startsWith('\r\n', end) ? 2 : content.startsWith('\n', end) ? 1 : 0;
		return removeRange(content, start, end);
	}

	return removeListElement(content, sourceFile, elements, index);
}

/** Removes a symbol from the `imports` of the `@Component` decorator. */
function removeComponentImport(path: string, content: string, symbol: string): string {
	const sourceFile = createSourceFile(path, content, ScriptTarget.ESNext, true);
	const [component] = getComponentClasses(sourceFile);
	const argument = component ? getComponentDecoratorArgument(component) : undefined;

	if (!argument || !isObjectLiteralExpression(argument)) {
		return content;
	}

	const imports = argument.properties.filter(isPropertyAssignment).find((property) => isIdentifier(property.name) && property.name.text === 'imports')?.initializer;

	if (!imports || !isArrayLiteralExpression(imports)) {
		return content;
	}

	const index = imports.elements.findIndex((element) => isIdentifier(element) && element.text === symbol);

	return index === -1 ? content : removeListElement(content, sourceFile, imports.elements, index);
}

/** Removes an element of a comma-separated list, with the separator that goes with it. */
function removeListElement(content: string, sourceFile: SourceFile, elements: readonly TsNode[], index: number): string {
	if (elements.length === 1) {
		return removeRange(content, elements[0].getStart(sourceFile), elements[0].getEnd());
	}

	return index < elements.length - 1
		? removeRange(content, elements[index].getStart(sourceFile), elements[index + 1].getStart(sourceFile))
		: removeRange(content, elements[index - 1].getEnd(), elements[index].getEnd());
}

function removeRange(content: string, start: number, end: number): string {
	return updateContent(content, (updates) => updates.push({ position: start, oldContent: content.slice(start, end), newContent: '' }));
}

function getComponentClasses(sourceFile: SourceFile): ClassDeclaration[] {
	return sourceFile.statements.filter(isClassDeclaration).filter((declaration) => !!getComponentDecoratorArgument(declaration));
}

function getComponentDecoratorArgument(declaration: ClassDeclaration): TsNode | undefined {
	return (getDecorators(declaration) ?? [])
		.map((decorator) => decorator.expression)
		.filter(isCallExpression)
		.find((expression) => isIdentifier(expression.expression) && expression.expression.text === 'Component')?.arguments[0];
}

function isStandaloneFalse(component: ClassDeclaration): boolean {
	const argument = getComponentDecoratorArgument(component);

	return (
		!!argument &&
		isObjectLiteralExpression(argument) &&
		argument.properties.some(
			(property) => isPropertyAssignment(property) && isIdentifier(property.name) && property.name.text === 'standalone' && property.initializer.kind === SyntaxKind.FalseKeyword,
		)
	);
}

function hasAttribute(element: TmplAstElement, name: string): boolean {
	return element.attributes.some((attribute) => attribute.name === name);
}

/** Whether the element carries `name` as a static attribute, an input or an output. */
function hasBinding(element: TmplAstElement, name: string): boolean {
	return [...element.attributes, ...element.inputs, ...element.outputs].some((binding) => binding.name === name);
}

/** Whether the element, or one of its descendants, declares a template reference (`#name`). */
function hasReference(element: TmplAstElement): boolean {
	const { angularCompiler } = currentSchematicContext;
	let found = false;
	new HtmlAstVisitor(element).visitNodes((node) => {
		found ||= (node instanceof angularCompiler.TmplAstElement || node instanceof angularCompiler.TmplAstTemplate) && node.references.length > 0;
	});
	return found;
}

function partition<T>(items: T[], predicate: (item: T) => boolean): [T[], T[]] {
	return [items.filter(predicate), items.filter((item) => !predicate(item))];
}

function isWithin(inner: TmplAstElement, outer: TmplAstElement): boolean {
	return inner.sourceSpan.start.offset > outer.sourceSpan.start.offset && getEnd(inner) <= getEnd(outer);
}

function getEnd(element: TmplAstElement): number {
	return (element.endSourceSpan ?? element.sourceSpan).end.offset;
}

/** Opening tag of the element on a single line, to point to it in the logs. */
function getOpeningTagSnippet(template: string, element: TmplAstElement): string {
	const tag = template.slice(element.startSourceSpan.start.offset, element.startSourceSpan.end.offset).replace(/\s+/g, ' ');
	return tag.length > 100 ? `${tag.slice(0, 97)}...` : tag;
}

/** What follows the TODO comment: a line break keeping the indentation of the element when it starts its own line. */
function getLineBreak(template: string, position: number): string {
	const lineStart = template.lastIndexOf('\n', position - 1) + 1;
	const prefix = template.slice(lineStart, position);
	return /^\s*$/.test(prefix) ? `\n${prefix}` : ' ';
}
