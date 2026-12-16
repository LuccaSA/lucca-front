import { Tree } from '@angular-devkit/schematics';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import type { TmplAstElement } from '@angular/compiler';
import {
	ArrayLiteralExpression,
	createSourceFile,
	Decorator,
	ImportDeclaration,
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
	ScriptTarget,
	SourceFile,
} from 'typescript';
import { applyUpdates, currentSchematicContext, extractNgTemplatesIncludingHtml, FileUpdate, HtmlAst, isInterestingNode, removeAttributeUpdate, TemplateNode } from '../lib';

export const RESOURCE_CARD_ENTRYPOINT = '@lucca-front/ng/resource-card';
export const CARD_ENTRYPOINT = '@lucca-front/ng/card';

/** ResourceCard classes and the Card class replacing each of them. */
const symbolMapping: Record<string, string> = {
	ResourceCardComponent: 'CardComponent',
	ResourceCardWrapperComponent: 'CardWrapperComponent',
	ResourceCardButtonComponent: 'CardActionDirective',
	ResourceCardLinkComponent: 'CardActionDirective',
};

export type CardResult = 'converted' | 'converted, check display' | 'not converted';

export interface CardReportEntry {
	file: string;
	line: number;
	result: CardResult;
	reason: string;
}

/** A template of a component, with what the migration found in it. */
export interface TemplateInfo {
	/** Path of the file holding the template (the component itself or its `templateUrl`). */
	filePath: string;
	/** Offset of the template in that file: 0 for a `templateUrl`. */
	offset: number;
	content: string;
	/** Content of the file holding the template, to turn offsets into line numbers. */
	fileContent: string;
	/** True for an inline template, rewritten with its component file. */
	inline: boolean;
	cards: CardInfo[];
	wrappers: WrapperInfo[];
}

export interface CardInfo {
	element: TmplAstElement;
	template: TemplateInfo;
	component: ComponentInfo;
	wrapper: WrapperInfo | null;
	/** Why the card has no equivalent in Card: empty when it can be converted. */
	blockers: string[];
	/** Set when a wrapper holding the card stays a ResourceCard wrapper. */
	keptBy: WrapperInfo | null;
}

export interface WrapperInfo {
	element: TmplAstElement;
	template: TemplateInfo;
	draggable: boolean;
	/** True when the TypeScript of its component cannot be updated safely. */
	blocked: boolean;
	/** Tags of the custom components inside the wrapper, outside its cards: they may render cards. */
	customTags: Set<string>;
	cards: CardInfo[];
	converted: boolean;
	/** True when no card was found for the wrapper: its content is projected or rendered by an unknown component. */
	unknown: boolean;
	/** True when the wrapper holds an `<ng-content />`: the cards placed in its component's tag are its cards. */
	projects: boolean;
}

/** What a component places inside the tag of another component: it is projected there, maybe into a wrapper. */
export interface ProjectedContent {
	cards: CardInfo[];
	/** Tags of the custom components placed there: they may render cards. */
	customTags: Set<string>;
}

export interface ComponentInfo {
	path: string;
	content: string;
	selectors: string[];
	standalone: boolean;
	templates: TemplateInfo[];
	/** Tags of the custom components outside any wrapper: they may render cards placed in a wrapper of this component's parent. */
	customTags: Set<string>;
	/** Content placed inside the tags of custom components, by tag. */
	projected: Map<string, ProjectedContent>;
}

const compiler = () => currentSchematicContext.angularCompiler;

const isElement = (node: unknown): node is TmplAstElement => isInterestingNode(node);

function attributeNames(element: TmplAstElement): string[] {
	return [...element.attributes, ...element.inputs, ...element.outputs, ...(element.references ?? [])].map((attribute: { name: string }) => attribute.name);
}

function hasAttribute(element: TmplAstElement, name: string): boolean {
	return [...element.attributes, ...element.inputs].some((attribute: { name: string }) => attribute.name === name);
}

/** Children as Angular projects them: control flow blocks and plain `ng-container`s are transparent. */
function children(node: TemplateNode): TemplateNode[] {
	const c = compiler();
	if (node instanceof c.TmplAstIfBlock) {
		return node.branches.flatMap((branch: { children: TemplateNode[] }) => branch.children);
	}
	if (node instanceof c.TmplAstForLoopBlock) {
		return [...node.children, ...(node.empty?.children ?? [])];
	}
	if (node instanceof c.TmplAstSwitchBlock) {
		// `cases` until Angular 21, `groups` since.
		const block = node as unknown as { groups?: { children: TemplateNode[] }[]; cases?: { children: TemplateNode[] }[] };
		const groups = block.groups ?? block.cases ?? [];
		return groups.flatMap((group) => group.children);
	}
	if (node instanceof c.TmplAstDeferredBlock) {
		return [node.children, node.placeholder?.children, node.loading?.children, node.error?.children].flat().filter(Boolean) as TemplateNode[];
	}
	return 'children' in node && Array.isArray(node.children) ? node.children : [];
}

/**
 * The nodes projected into the card, with blocks flattened. A plain `ng-container` is kept as is: it projects into the default content, so in Card
 * anything inside it, an action included, ends up in the content.
 */
function projectedNodes(nodes: TemplateNode[]): TemplateNode[] {
	const c = compiler();
	return nodes.flatMap((node) => {
		if (node instanceof c.TmplAstTemplate) {
			// `*ngIf` on an element: the element itself is what gets projected. A bare `<ng-template>` is not rendered.
			return node.tagName && node.tagName !== 'ng-template' ? projectedNodes(node.children) : [];
		}
		if (isElement(node)) {
			return [node];
		}
		if (node instanceof c.TmplAstText || node instanceof c.TmplAstBoundText || node instanceof c.TmplAstContent) {
			return [node];
		}
		return projectedNodes(children(node));
	});
}

function hasProjectAs(element: TmplAstElement, slot?: string): boolean {
	return element.attributes.some((attribute: { name: string; value: string }) => attribute.name === 'ngProjectAs' && (!slot || attribute.value.includes(slot)));
}

/** Checks a card against every case where Card has no equivalent. */
function analyzeCard(element: TmplAstElement, wrapper: WrapperInfo | null): { blockers: string[] } {
	const c = compiler();
	const blockers: string[] = [];
	let action: TmplAstElement | null = null;
	let otherContent = false;

	for (const node of projectedNodes(element.children)) {
		if (node instanceof c.TmplAstText) {
			otherContent ||= node.value.trim().length > 0;
			continue;
		}
		if (!isElement(node)) {
			// Interpolation or `<ng-content />`: content of the title.
			otherContent = true;
			continue;
		}
		if (hasAttribute(node, 'resourceCardInfos')) {
			blockers.push('infos');
		} else if (hasAttribute(node, 'resourceCardAction') || hasProjectAs(node, 'resourceCardAction')) {
			blockers.push('side action');
		} else if (hasAttribute(node, 'resourceCardIllustration') || hasAttribute(node, 'resourceCardContent')) {
			continue;
		} else if (hasAttribute(node, 'luResourceCardAction')) {
			action = node;
			if (hasAttribute(node, 'disabled')) {
				blockers.push('disabled action');
			}
		} else {
			otherContent = true;
		}
	}

	if (!action) {
		blockers.push('title without action');
	} else if (otherContent) {
		blockers.push('other content in the title');
	}
	if (hasAttribute(element, 'grid')) {
		blockers.push('grid on the card');
	}
	if (hasAttribute(element, 'draggable') || hasAttribute(element, 'cdkDrag') || wrapper?.draggable) {
		blockers.push('drag and drop');
	}

	return { blockers: [...new Set(blockers)] };
}

/** Element selectors of a component, such as `app-goal-card` in `selector: 'app-goal-card'`. */
function getSelectors(decorator: Decorator): string[] {
	const argument = isCallExpression(decorator.expression) ? decorator.expression.arguments[0] : undefined;
	if (!argument || !isObjectLiteralExpression(argument)) {
		return [];
	}
	const selector = argument.properties.filter(isPropertyAssignment).find((property) => isIdentifier(property.name) && property.name.text === 'selector')?.initializer;
	return selector && isStringLiteralLike(selector)
		? selector.text
				.split(',')
				.map((part) => part.trim())
				.filter((part) => /^[a-z][\w-]*$/.test(part))
		: [];
}

function getComponentDecorators(sourceFile: SourceFile): Decorator[] {
	const found: Decorator[] = [];
	const visit = (node: Node) => {
		if (isDecorator(node) && isCallExpression(node.expression) && isIdentifier(node.expression.expression) && node.expression.expression.text === 'Component') {
			found.push(node);
		}
		node.forEachChild(visit);
	};
	visit(sourceFile);
	return found;
}

function getComponentDecorator(sourceFile: SourceFile): Decorator | null {
	return getComponentDecorators(sourceFile)[0] ?? null;
}

/** Why the TypeScript of a component cannot be updated safely: its cards and wrappers are then left as they are. */
function componentBlocker(sourceFile: SourceFile): string | null {
	// Templates and imports would have to be matched to their own decorator.
	if (getComponentDecorators(sourceFile).length > 1) {
		return 'several components in the file';
	}
	// The imports are rewritten with the exported names.
	const aliased = [RESOURCE_CARD_ENTRYPOINT, CARD_ENTRYPOINT].some((module) => {
		const bindings = findImport(sourceFile, module)?.importClause?.namedBindings;
		return bindings && isNamedImports(bindings) && bindings.elements.some((element) => element.propertyName);
	});
	if (aliased) {
		return 'aliased import';
	}
	// `imports: SHARED_IMPORTS`: the Card classes cannot be added to the component.
	const argument = getComponentDecorator(sourceFile)?.expression;
	const metadata = argument && isCallExpression(argument) ? argument.arguments[0] : undefined;
	const imports = metadata && isObjectLiteralExpression(metadata) ? metadata.properties.find((property) => property.name && isIdentifier(property.name) && property.name.text === 'imports') : undefined;
	if (imports && !(isPropertyAssignment(imports) && isArrayLiteralExpression(imports.initializer))) {
		return 'imports not an array';
	}
	// `viewChild(ResourceCardComponent)`: its import would be removed, and the query would no longer find the card.
	let usedInCode = false;
	const visit = (node: Node) => {
		if (usedInCode || isImportDeclaration(node) || node === imports) {
			return;
		}
		usedInCode = isIdentifier(node) && !!symbolMapping[node.text];
		node.forEachChild(visit);
	};
	visit(sourceFile);
	return usedInCode ? 'ResourceCard used in the code' : null;
}

function visitTemplate(nodes: TemplateNode[], cb: (node: TemplateNode, parent?: TemplateNode) => void, parent?: TemplateNode): void {
	for (const node of nodes) {
		cb(node, parent);
		visitTemplate(children(node), cb, node);
	}
}

/** First pass: finds the cards and wrappers of a component and what blocks each card. */
export function analyzeComponent(path: string, content: string, tree: Tree): ComponentInfo | null {
	if (!content.includes('@Component')) {
		return null;
	}
	const sourceFile = createSourceFile(path, content, ScriptTarget.ESNext, true);
	const decorator = getComponentDecorator(sourceFile);
	if (!decorator) {
		return null;
	}

	const blocker = componentBlocker(sourceFile);
	const component: ComponentInfo = {
		path,
		content,
		selectors: getSelectors(decorator),
		standalone: !/standalone\s*:\s*false/.test(decorator.getText(sourceFile)),
		templates: [],
		customTags: new Set(),
		projected: new Map(),
	};
	const projectedInto = (host: string): ProjectedContent => {
		const content = component.projected.get(host) ?? { cards: [], customTags: new Set<string>() };
		component.projected.set(host, content);
		return content;
	};

	for (const template of extractNgTemplatesIncludingHtml(sourceFile, tree, path)) {
		const inline = template.filePath === path;
		const info: TemplateInfo = { filePath: template.filePath, offset: template.offsetStart, content: template.content, fileContent: inline ? content : template.content, inline, cards: [], wrappers: [] };
		component.templates.push(info);
		const parents = new Map<TemplateNode, TemplateNode | undefined>();
		const ancestor = (node: TemplateNode, name: string): TmplAstElement | null => {
			for (let parent = parents.get(node); parent; parent = parents.get(parent)) {
				if (isElement(parent) && parent.name === name) {
					return parent;
				}
			}
			return null;
		};
		/** The closest custom component around a node: what the node is projected into. */
		const host = (node: TemplateNode): string | null => {
			for (let parent = parents.get(node); parent; parent = parents.get(parent)) {
				if (isElement(parent) && isCustomTag(parent.name)) {
					return parent.name;
				}
			}
			return null;
		};
		const wrappers = new Map<TmplAstElement, WrapperInfo>();

		// Not HtmlAst.visitNodes(): it skips the `@placeholder`, `@loading` and `@error` blocks of a `@defer`, which children() visits.
		visitTemplate(new HtmlAst(template.content).nodes, (node, parent) => {
			parents.set(node, parent);
			if (node instanceof compiler().TmplAstContent) {
				const wrapperElement = ancestor(node, 'lu-resource-card-wrapper');
				const wrapper = wrapperElement ? wrappers.get(wrapperElement) : undefined;
				if (wrapper) {
					wrapper.projects = true;
				}
				return;
			}
			if (!isElement(node)) {
				return;
			}

			if (node.name === 'lu-resource-card-wrapper') {
				const wrapper: WrapperInfo = {
					element: node,
					template: info,
					draggable: hasAttribute(node, 'draggable'),
					blocked: !!blocker,
					customTags: new Set(),
					cards: [],
					converted: false,
					unknown: false,
					projects: false,
				};
				wrappers.set(node, wrapper);
				info.wrappers.push(wrapper);
				return;
			}

			const wrapperElement = ancestor(node, 'lu-resource-card-wrapper');
			const wrapper = wrapperElement ? (wrappers.get(wrapperElement) ?? null) : null;

			if (node.name === 'lu-resource-card') {
				const { blockers } = analyzeCard(node, wrapper);
				const card: CardInfo = { element: node, template: info, component, wrapper, keptBy: null, blockers: blocker ? [...blockers, blocker] : blockers };
				info.cards.push(card);
				wrapper?.cards.push(card);
				const projectedHost = host(node);
				if (projectedHost) {
					projectedInto(projectedHost).cards.push(card);
				}
				return;
			}

			// A custom component outside any card may render cards: they belong to the wrapper around it.
			if (isCustomTag(node.name) && !ancestor(node, 'lu-resource-card')) {
				(wrapper ? wrapper.customTags : component.customTags).add(node.name);
				const projectedHost = host(node);
				if (projectedHost) {
					projectedInto(projectedHost).customTags.add(node.name);
				}
			}
		});
	}

	// Every component is kept, even without cards: a tag that matches none of their selectors is unknown to the migration.
	return component;
}

function isCustomTag(name: string): boolean {
	return name.includes('-') && !/^(lu|ng)-/.test(name);
}

/**
 * Applies the wrapper rule: a wrapper and all its cards, including the cards rendered by the components inside it, are converted together or not at all.
 */
export function resolveWrappers(components: ComponentInfo[]): void {
	const bySelector = new Map<string, ComponentInfo>();
	components.forEach((component) => component.selectors.forEach((selector) => bySelector.set(selector, component)));

	const cardsRenderedBy = (tag: string, seen: Set<ComponentInfo>): CardInfo[] => {
		const component = bySelector.get(tag);
		if (!component || seen.has(component)) {
			return [];
		}
		seen.add(component);
		const ownCards = component.templates.flatMap((template) => template.cards.filter((card) => !card.wrapper));
		return [...ownCards, ...[...component.customTags].flatMap((childTag) => cardsRenderedBy(childTag, seen))];
	};

	// A wrapper with an `<ng-content />` also holds what other components place inside the tag of its component.
	const projectedCards = (component: ComponentInfo): CardInfo[] =>
		components.flatMap((other) =>
			component.selectors.flatMap((selector) => {
				const content = other.projected.get(selector);
				return content ? [...content.cards, ...[...content.customTags].flatMap((tag) => cardsRenderedBy(tag, new Set()))] : [];
			}),
		);

	const groups = components.flatMap((component) =>
		component.templates
			.flatMap((template) => template.wrappers)
			.map((wrapper) => ({
				wrapper,
				cards: [...new Set([...wrapper.cards, ...[...wrapper.customTags].flatMap((tag) => cardsRenderedBy(tag, new Set())), ...(wrapper.projects ? projectedCards(component) : [])])],
			})),
	);

	groups.forEach(({ wrapper, cards }) => {
		// A component of a library, or one the migration could not read, may render ResourceCards in the wrapper.
		wrapper.unknown = cards.length === 0 || [...wrapper.customTags].some((tag) => !bySelector.has(tag));
		wrapper.converted = !wrapper.draggable && !wrapper.blocked && !wrapper.unknown;
	});

	// A card kept by one wrapper keeps every wrapper it belongs to: repeat until nothing changes.
	for (let changed = true; changed; ) {
		changed = false;
		for (const group of groups) {
			const blocked = !group.wrapper.converted || group.cards.some((card) => card.blockers.length > 0 || card.keptBy);
			if (!blocked) {
				continue;
			}
			if (group.wrapper.converted) {
				group.wrapper.converted = false;
				changed = true;
			}
			for (const card of group.cards) {
				if (card.blockers.length === 0 && !card.keptBy) {
					card.keptBy = group.wrapper;
					changed = true;
				}
			}
		}
	}
}

export function lineOf(fileContent: string, offset: number): number {
	return fileContent.slice(0, offset).split('\n').length;
}

function lineStart(text: string, offset: number): number {
	return text.lastIndexOf('\n', offset - 1) + 1;
}

/** Removes a node, along with its line when it is alone on it. */
function removeNodeUpdate(template: string, start: number, end: number): FileUpdate {
	const from = lineStart(template, start);
	const lineEnd = template.indexOf('\n', end);
	const before = template.slice(from, start);
	const after = template.slice(end, lineEnd === -1 ? template.length : lineEnd);
	if (!before.trim() && !after.trim()) {
		const to = lineEnd === -1 ? template.length : lineEnd + 1;
		return { position: from, oldContent: template.slice(from, to), newContent: '' };
	}
	return { position: start, oldContent: template.slice(start, end), newContent: '' };
}

function renameTagUpdates(template: string, element: TmplAstElement, newName: string): FileUpdate[] {
	const updates: FileUpdate[] = [{ position: element.startSourceSpan.start.offset + 1, oldContent: element.name, newContent: newName }];
	const end = element.endSourceSpan;
	if (end && end.start.offset !== element.startSourceSpan.start.offset) {
		updates.push({ position: end.start.offset + 2, oldContent: element.name, newContent: newName });
	}

	return updates;
}

function renameAttributeUpdate(template: string, element: TmplAstElement, oldName: string, newName: string): FileUpdate | null {
	const attribute = element.attributes.find((attr: { name: string }) => attr.name === oldName);
	if (!attribute) {
		return null;
	}
	const position = attribute.keySpan?.start.offset ?? attribute.sourceSpan.start.offset;
	return { position, oldContent: oldName, newContent: newName };
}

/** A Bubble icon alone with its icon: it becomes the `bubbleIcon` input of the card. */
function getLoneBubbleIcon(illustration: TmplAstElement): TmplAstElement | null {
	const c = compiler();
	const isLone = (element: TmplAstElement) => element.name === 'lu-bubble-icon' && attributeNames(element).every((name) => name === 'icon' || name === 'resourceCardIllustration') && hasAttribute(element, 'icon');

	if (illustration.name === 'ng-container') {
		const nodes = illustration.children.filter((node: TemplateNode) => !(node instanceof c.TmplAstText && !node.value.trim()));
		return nodes.length === 1 && isElement(nodes[0]) && isLone(nodes[0]) ? nodes[0] : null;
	}
	return isLone(illustration) ? illustration : null;
}

/** The `icon` attribute of the Bubble icon as written (`icon="…"`, `[icon]='…'`, `icon="{{ … }}"`), renamed to `bubbleIcon`. */
function bubbleIconAttribute(template: string, bubble: TmplAstElement): string {
	// getLoneBubbleIcon() only keeps Bubble icons with an `icon`.
	const attribute = [...bubble.attributes, ...bubble.inputs].find((attr: { name: string }) => attr.name === 'icon');
	const start = attribute.sourceSpan.start.offset;
	const key = attribute.keySpan?.start.offset ?? start;
	return ` ${template.slice(start, key)}bubbleIcon${template.slice(key + 'icon'.length, attribute.sourceSpan.end.offset)}`;
}

/**
 * The Bubble icon that becomes the `bubbleIcon` input: only from an illustration placed directly in the card. Inside a block or under a structural
 * directive, moving it would drop its condition or take it out of the scope of its variables.
 */
function hoistedBubbleIcon(card: TmplAstElement, illustration: TmplAstElement): TmplAstElement | null {
	return card.children.includes(illustration) ? getLoneBubbleIcon(illustration) : null;
}

/** End of the last attribute of the start tag, where a new attribute goes. */
function endOfAttributes(element: TmplAstElement): number {
	const spans = [...element.attributes, ...element.inputs, ...element.outputs, ...(element.references ?? [])].map((attribute: { sourceSpan: { end: { offset: number } } }) => attribute.sourceSpan.end.offset);
	return Math.max(element.startSourceSpan.start.offset + 1 + element.name.length, ...spans);
}

/** Removes a slot attribute, static or bound, with the whitespace before it. */
function removeSlotUpdate(template: string, element: TmplAstElement, slot: string): FileUpdate {
	const attribute = [...element.attributes, ...element.inputs].find((attr: { name: string }) => attr.name === slot);
	return attribute ? removeAttributeUpdate(template, attribute) : { position: 0, oldContent: '', newContent: '' };
}

/** Template updates turning a card into a Card. */
function convertCardUpdates(template: string, card: CardInfo): FileUpdate[] {
	const element = card.element;
	const updates: FileUpdate[] = [...renameTagUpdates(template, element, 'lu-card')];
	const nodes = projectedNodes(element.children).filter(isElement);

	for (const node of nodes) {
		if (hasAttribute(node, 'luResourceCardAction')) {
			const update = renameAttributeUpdate(template, node, 'luResourceCardAction', 'luCardAction');
			if (update) {
				updates.push(update);
			}
		} else if (hasAttribute(node, 'resourceCardContent')) {
			updates.push(removeSlotUpdate(template, node, 'resourceCardContent'));
		} else if (hasAttribute(node, 'resourceCardIllustration')) {
			const bubble = hoistedBubbleIcon(element, node);
			if (bubble) {
				updates.push(removeNodeUpdate(template, node.sourceSpan.start.offset, node.sourceSpan.end.offset));
				updates.push({ position: endOfAttributes(element), oldContent: '', newContent: bubbleIconAttribute(template, bubble) });
			} else {
				const update = renameAttributeUpdate(template, node, 'resourceCardIllustration', 'cardHeaderStartSlot');
				if (update) {
					updates.push(update);
				}
			}
		}
	}

	return updates;
}

export interface TemplateMigration {
	content: string;
	usesCard: boolean;
	usesCardWrapper: boolean;
	/** True when the template still holds a ResourceCard element. */
	keepsResourceCard: boolean;
	/** True when a Bubble icon became the `bubbleIcon` input. */
	movedBubbleIcon: boolean;
}

/** Second pass: rewrites the converted cards and wrappers of a template. */
export function migrateTemplate(template: TemplateInfo): TemplateMigration {
	const updates: FileUpdate[] = [];
	const converted = template.cards.filter((card) => card.blockers.length === 0 && !card.keptBy);
	const wrappers = template.wrappers.filter((wrapper) => wrapper.converted);

	converted.forEach((card) => updates.push(...convertCardUpdates(template.content, card)));
	wrappers.forEach((wrapper) => updates.push(...renameTagUpdates(template.content, wrapper.element, 'lu-card-wrapper')));

	const content = applyUpdates(template.content, updates);
	return {
		content,
		usesCard: converted.length > 0,
		usesCardWrapper: wrappers.length > 0,
		keepsResourceCard: converted.length < template.cards.length || wrappers.length < template.wrappers.length,
		movedBubbleIcon: converted.some((card) => projectedNodes(card.element.children).some((node) => isElement(node) && hasAttribute(node, 'resourceCardIllustration') && hoistedBubbleIcon(card.element, node))),
	};
}

function findImport(sourceFile: SourceFile, module: string): ImportDeclaration | undefined {
	return sourceFile.statements.filter(isImportDeclaration).find((statement) => isStringLiteralLike(statement.moduleSpecifier) && statement.moduleSpecifier.text === module);
}

function importedNames(declaration: ImportDeclaration | undefined): string[] {
	const bindings = declaration?.importClause?.namedBindings;
	return bindings && isNamedImports(bindings) ? bindings.elements.map((element) => element.name.text) : [];
}

function findImportsArray(sourceFile: SourceFile): ArrayLiteralExpression | undefined {
	const decorator = getComponentDecorator(sourceFile);
	const argument = decorator && isCallExpression(decorator.expression) ? decorator.expression.arguments[0] : undefined;
	if (!argument || !isObjectLiteralExpression(argument)) {
		return undefined;
	}
	const imports = argument.properties.filter(isPropertyAssignment).find((property) => isIdentifier(property.name) && property.name.text === 'imports')?.initializer;
	return imports && isArrayLiteralExpression(imports) ? imports : undefined;
}

/** Removes an element of an array literal or a named import, with the separator next to it. */
function removeListItemUpdate(content: string, items: readonly Node[], index: number, sourceFile: SourceFile): FileUpdate {
	const item = items[index];
	const start = item.getStart(sourceFile);
	if (index < items.length - 1) {
		const next = items[index + 1].getStart(sourceFile);
		return { position: start, oldContent: content.slice(start, next), newContent: '' };
	}
	const previousEnd = index > 0 ? items[index - 1].getEnd() : start;
	return { position: previousEnd, oldContent: content.slice(previousEnd, item.getEnd()), newContent: '' };
}

const sortNames = (names: Iterable<string>) => [...new Set(names)].sort();

/**
 * Updates the TypeScript imports of a component: the Card classes replace the ResourceCard ones when no ResourceCard is left in its templates, and are added next to them otherwise.
 */
export function updateComponentImports(path: string, content: string, needed: string[], keepsResourceCard: boolean, removeBubbleIcon: boolean): string {
	let sourceFile = createSourceFile(path, content, ScriptTarget.ESNext, true);
	const updates: FileUpdate[] = [];
	const resourceCardImport = findImport(sourceFile, RESOURCE_CARD_ENTRYPOINT);
	const cardImport = findImport(sourceFile, CARD_ENTRYPOINT);
	const array = findImportsArray(sourceFile);
	const arrayNames = array ? array.elements.map((element) => (isIdentifier(element) ? element.text : '')) : [];

	if (!keepsResourceCard) {
		// The import from resource-card becomes the import from card, unless it also brings types and constants that stay.
		const kept = importedNames(resourceCardImport).filter((name) => !symbolMapping[name]);
		const cardNames = sortNames([...importedNames(cardImport), ...needed]);
		if (resourceCardImport && kept.length === 0 && !cardImport) {
			updates.push({ position: resourceCardImport.getStart(sourceFile), oldContent: resourceCardImport.getText(sourceFile), newContent: `import { ${cardNames.join(', ')} } from '${CARD_ENTRYPOINT}';` });
		} else {
			if (resourceCardImport) {
				updates.push(
					kept.length
						? { position: resourceCardImport.getStart(sourceFile), oldContent: resourceCardImport.getText(sourceFile), newContent: `import { ${kept.join(', ')} } from '${RESOURCE_CARD_ENTRYPOINT}';` }
						: removeNodeUpdate(content, resourceCardImport.getStart(sourceFile), resourceCardImport.getEnd()),
				);
			}
			updates.push(...cardImportUpdates(sourceFile, cardImport, resourceCardImport, cardNames));
		}

		// Each ResourceCard class is replaced in place in the component `imports`.
		if (array) {
			const seen = new Set(arrayNames.filter((name) => !symbolMapping[name]));
			const removed: number[] = [];
			array.elements.forEach((element, index) => {
				const mapped = symbolMapping[arrayNames[index]];
				if (!mapped) {
					return;
				}
				if (seen.has(mapped) || !needed.includes(mapped)) {
					removed.push(index);
				} else {
					seen.add(mapped);
					updates.push({ position: element.getStart(sourceFile), oldContent: element.getText(sourceFile), newContent: mapped });
				}
			});
			removed.forEach((index) => updates.push(removeListItemUpdate(content, array.elements, index, sourceFile)));
			const missing = needed.filter((name) => !seen.has(name));
			if (missing.length) {
				updates.push(appendToArrayUpdate(sourceFile, array, missing));
			}
		}
	} else {
		updates.push(...cardImportUpdates(sourceFile, cardImport, resourceCardImport, sortNames([...importedNames(cardImport), ...needed])));
		const missing = needed.filter((name) => !arrayNames.includes(name));
		if (array && missing.length) {
			updates.push(appendToArrayUpdate(sourceFile, array, missing));
		}
	}

	content = applyUpdates(content, updates);

	if (removeBubbleIcon) {
		sourceFile = createSourceFile(path, content, ScriptTarget.ESNext, true);
		content = applyUpdates(content, removeSymbolUpdates(content, sourceFile, 'BubbleIconComponent'));
	}

	return content;
}

function cardImportUpdates(sourceFile: SourceFile, cardImport: ImportDeclaration | undefined, after: ImportDeclaration | undefined, names: string[]): FileUpdate[] {
	const statement = `import { ${names.join(', ')} } from '${CARD_ENTRYPOINT}';`;
	if (cardImport) {
		return [{ position: cardImport.getStart(sourceFile), oldContent: cardImport.getText(sourceFile), newContent: statement }];
	}
	const anchor = after ?? sourceFile.statements.filter(isImportDeclaration).pop();
	return [{ position: anchor ? anchor.getEnd() : 0, oldContent: '', newContent: anchor ? `\n${statement}` : `${statement}\n` }];
}

function appendToArrayUpdate(sourceFile: SourceFile, array: ArrayLiteralExpression, names: string[]): FileUpdate {
	const last = array.elements[array.elements.length - 1];
	return last ? { position: last.getEnd(), oldContent: '', newContent: `, ${names.join(', ')}` } : { position: array.getStart(sourceFile) + 1, oldContent: '', newContent: names.join(', ') };
}

/** Removes a class from the component `imports` and from its TypeScript import. */
function removeSymbolUpdates(content: string, sourceFile: SourceFile, symbol: string): FileUpdate[] {
	const updates: FileUpdate[] = [];
	const array = findImportsArray(sourceFile);
	const index = array?.elements.findIndex((element) => isIdentifier(element) && element.text === symbol) ?? -1;
	if (array && index >= 0) {
		updates.push(removeListItemUpdate(content, array.elements, index, sourceFile));
	}
	const declaration = sourceFile.statements.filter(isImportDeclaration).find((statement) => importedNames(statement).includes(symbol));
	const bindings = declaration?.importClause?.namedBindings;
	if (declaration && bindings && isNamedImports(bindings)) {
		if (bindings.elements.length === 1) {
			updates.push(removeNodeUpdate(content, declaration.getStart(sourceFile), declaration.getEnd()));
		} else {
			updates.push(
				removeListItemUpdate(
					content,
					bindings.elements,
					bindings.elements.findIndex((element) => element.name.text === symbol),
					sourceFile,
				),
			);
		}
	}
	return updates;
}

export const RESOURCE_CARD_TYPES = ['ResourceCardHeadingLevel', 'RESOURCE_CARD_HEADING_LEVEL', 'ResourceCardSize', 'RESOURCE_CARD_SIZE'];

/** Lines using a ResourceCard type or constant, outside import declarations. */
export function findTypeUsages(path: string, content: string): { line: number; symbol: string }[] {
	if (!RESOURCE_CARD_TYPES.some((symbol) => content.includes(symbol))) {
		return [];
	}
	const sourceFile = createSourceFile(path, content, ScriptTarget.ESNext, true);
	const usages = new Map<number, string>();
	const visit = (node: Node) => {
		if (isImportDeclaration(node)) {
			return;
		}
		if (isIdentifier(node) && RESOURCE_CARD_TYPES.includes(node.text)) {
			const line = lineOf(content, node.getStart(sourceFile));
			if (!usages.has(line)) {
				usages.set(line, node.text);
			}
		}
		node.forEachChild(visit);
	};
	visit(sourceFile);
	return [...usages].map(([line, symbol]) => ({ line, symbol }));
}
