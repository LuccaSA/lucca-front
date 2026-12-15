// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import type { TmplAstElement, TmplAstTemplate } from '@angular/compiler';
import { createSourceFile, forEachChild, Identifier, isIdentifier, isImportDeclaration, isNamedImports, isStringLiteral, ScriptTarget, SourceFile } from 'typescript';
import type { Tree } from '@angular-devkit/schematics';
import { applyToUpdateRecorder } from '@schematics/angular/utility/change';
import { applyUpdates, extractNgTemplatesIncludingHtml, FileUpdate, HtmlAst, insertAngularImportIfNeeded, insertTSImportIfNeeded, TemplateNode, updateAngularTemplate } from '../lib';
import { currentSchematicContext } from '../lib/lf-schematic-context';

interface TableKind {
	/** Class of the directive set on the native table. */
	directiveClassName: string;
	/** Former tag of the component. */
	tag: string;
	/** New tag of the component. */
	wrapperTag: string;
	/** Directive set on the native table. */
	directive: string;
	/** Attribute marking the pagination projected out of the table. */
	pagination: string;
	/** Entrypoint exporting the component class. */
	entrypoint: string;
	/** Former and new names of the component class. */
	className: string;
	wrapperClassName: string;
}

export const TABLE_KINDS: TableKind[] = [
	{
		directiveClassName: 'DataTableDirective',
		tag: 'lu-data-table',
		wrapperTag: 'lu-data-table-wrapper',
		directive: 'luDataTable',
		pagination: 'dataTablePagination',
		entrypoint: '@lucca-front/ng/data-table',
		className: 'DataTableComponent',
		wrapperClassName: 'DataTableWrapperComponent',
	},
	{
		directiveClassName: 'IndexTableDirective',
		tag: 'lu-index-table',
		wrapperTag: 'lu-index-table-wrapper',
		directive: 'luIndexTable',
		pagination: 'indexTablePagination',
		entrypoint: '@lucca-front/ng/index-table',
		className: 'IndexTableComponent',
		wrapperClassName: 'IndexTableWrapperComponent',
	},
];

export const MIXED_PAGINATION_TODO = 'TODO lucca-front: this pagination shares its block with table content, so it stays in the table. Give it a block of its own to project it out of the table.';

type NodeRole = 'let' | 'pagination' | 'mixed' | 'content';

/**
 * Wraps the content of every `lu-data-table` / `lu-index-table` in a native `<table luDataTable>` / `<table luIndexTable>`
 * and renames the host to `lu-data-table-wrapper` / `lu-index-table-wrapper`.
 * The pagination and the top-level `@let` stay out of the table; `aria-*` and `role` move to the table.
 */
export function migrateTableTemplate(template: string): string {
	// A pass migrates the outermost tables only: nested ones (inside a cell) are migrated by the next passes.
	for (let pass = 0; pass < 20; pass++) {
		const updates = buildTemplateUpdates(template);
		if (!updates.length) {
			return template;
		}
		template = applyUpdates(template, updates);
	}
	return template;
}

function buildTemplateUpdates(template: string): FileUpdate[] {
	const updates: FileUpdate[] = [];
	const hosts: { element: TmplAstElement; kind: TableKind }[] = [];
	collectOutermostHosts(new HtmlAst(template).nodes, hosts);

	for (const { element, kind } of hosts) {
		const start = element.startSourceSpan.start.offset;
		const end = (element.endSourceSpan ?? element.startSourceSpan).end.offset;
		const oldContent = template.slice(start, end);
		updates.push({ position: start, oldContent, newContent: migrateHost(template, element, kind) });
	}

	return updates;
}

/**
 * Collects the outermost tables: nested ones (inside a cell) are migrated by the next passes.
 * Unlike `HtmlAst.visitElements`, it also goes through the `@placeholder`, `@loading` and `@error` blocks of a `@defer`.
 */
function collectOutermostHosts(nodes: TemplateNode[], hosts: { element: TmplAstElement; kind: TableKind }[]): void {
	const compiler = currentSchematicContext.angularCompiler;
	for (const node of nodes) {
		if (node instanceof compiler.TmplAstElement) {
			const kind = TABLE_KINDS.find((k) => k.tag === node.name);
			if (kind) {
				hosts.push({ element: node, kind });
			} else {
				collectOutermostHosts(node.children, hosts);
			}
		} else if (node instanceof compiler.TmplAstTemplate) {
			collectOutermostHosts(node.children, hosts);
		} else {
			(blockBranches(node) ?? []).forEach((branch) => collectOutermostHosts(branch, hosts));
		}
	}
}

function migrateHost(template: string, element: TmplAstElement, kind: TableKind): string {
	const openStart = element.startSourceSpan.start.offset;
	const openEnd = element.startSourceSpan.end.offset;

	// Attributes that only make sense on the table: they move from the host to the table.
	const moved = [...element.attributes, ...element.inputs].filter((attr) => isTableAttribute(attr.name, attr.keySpan?.details));
	const openTagUpdates: FileUpdate[] = moved.map((attr) => {
		let position = attr.sourceSpan.start.offset;
		while (position > openStart && /\s/.test(template[position - 1])) {
			position--;
		}
		return { position: position - openStart, oldContent: template.slice(position, attr.sourceSpan.end.offset), newContent: '' };
	});
	openTagUpdates.push({ position: 1, oldContent: kind.tag, newContent: kind.wrapperTag });
	const openTag = applyUpdates(template.slice(openStart, openEnd), openTagUpdates);
	const closeTag = `</${kind.wrapperTag}>`;
	const tableAttributes = moved.map((attr) => ` ${template.slice(attr.sourceSpan.start.offset, attr.sourceSpan.end.offset)}`).join('');
	const tableOpen = `<table ${kind.directive}${tableAttributes}>`;

	if (element.isSelfClosing || !element.endSourceSpan || element.endSourceSpan === element.startSourceSpan) {
		// `<lu-data-table />` rendered an empty table: the wrapper gets one too.
		return `${openTag.replace(/\s*\/>$/, '>')}${tableOpen}</table>${closeTag}`;
	}

	const closeStart = element.endSourceSpan.start.offset;

	const inner = template.slice(openEnd, closeStart);
	const children = (element.children as TemplateNode[]).filter((child) => !isBlankText(child));
	const roles = children.map((child) => roleOf(child, kind));

	// Single line or empty: no reindentation.
	if (!inner.includes('\n')) {
		const pieces = splitInline(template, children, roles, openEnd, closeStart, kind);
		return `${openTag}${pieces.lets}${tableOpen}${pieces.content}</table>${pieces.paginations}${closeTag}`;
	}

	// The closing tag tells the host indentation best: in an inline template, the opening tag follows `template: \``.
	const closeLine = template.slice(template.lastIndexOf('\n', closeStart - 1) + 1, closeStart);
	const hostIndent = closeLine.trim() ? lineIndent(template, openStart) : closeLine;
	const firstChildIndent = inner.split('\n').slice(1).find((line) => line.trim())?.match(/^\s*/)?.[0];
	const unit = firstChildIndent && firstChildIndent.startsWith(hostIndent) && firstChildIndent.length > hostIndent.length ? firstChildIndent.slice(hostIndent.length) : '\t';
	const childIndent = hostIndent + unit;

	// Extract the nodes that leave the table, whole lines when they stand alone on them.
	const extracted: { position: number; oldContent: string; newContent: string; role: NodeRole }[] = [];
	const lets: string[] = [];
	const paginations: string[] = [];
	children.forEach((child, index) => {
		const role = roles[index];
		const span = lineSpan(inner, child.sourceSpan.start.offset - openEnd, child.sourceSpan.end.offset - openEnd);
		if (role === 'let' || role === 'pagination') {
			const text = inner.slice(span.start, span.end).replace(/\n$/, '');
			(role === 'let' ? lets : paginations).push(span.wholeLines ? text : childIndent + text.trim());
			extracted.push({ position: span.start, oldContent: inner.slice(span.start, span.end), newContent: '', role });
		} else if (role === 'mixed') {
			const indent = span.wholeLines ? inner.slice(span.start).match(/^[ \t]*/)![0] : childIndent;
			extracted.push({ position: span.start, oldContent: '', newContent: `${indent}${mixedPaginationTodo(kind)}\n`, role });
		}
	});

	let body = applyUpdates(inner, extracted).replace(/\s*$/, '');
	if (!body.startsWith('\n')) {
		body = `\n${childIndent}${body.trimStart()}`;
	}
	const reindented = body
		.split('\n')
		.map((line) => (line.trim() ? unit + line : line))
		.join('\n');

	return [
		openTag,
		...lets.map((line) => `\n${line}`),
		`\n${childIndent}${tableOpen}`,
		body.trim() ? reindented : '',
		`\n${childIndent}</table>`,
		...paginations.map((line) => `\n${line}`),
		`\n${hostIndent}${closeTag}`,
	].join('');
}

function mixedPaginationTodo(kind: TableKind): string {
	currentSchematicContext.warn(`[${kind.tag}] A pagination shares its block with table content: it stays in the table. A TODO marks it.`);
	return `<!-- ${MIXED_PAGINATION_TODO} -->`;
}

function splitInline(template: string, children: TemplateNode[], roles: NodeRole[], openEnd: number, closeStart: number, kind: TableKind): { lets: string; content: string; paginations: string } {
	let lets = '';
	let paginations = '';
	const removals: FileUpdate[] = [];
	children.forEach((child, index) => {
		const text = template.slice(child.sourceSpan.start.offset, child.sourceSpan.end.offset);
		if (roles[index] === 'mixed') {
			removals.push({ position: child.sourceSpan.start.offset - openEnd, oldContent: '', newContent: mixedPaginationTodo(kind) });
			return;
		}
		if (roles[index] === 'let') {
			lets += text;
		} else if (roles[index] === 'pagination') {
			paginations += text;
		} else {
			return;
		}
		removals.push({ position: child.sourceSpan.start.offset - openEnd, oldContent: text, newContent: '' });
	});
	return { lets, content: applyUpdates(template.slice(openEnd, closeStart), removals), paginations };
}

function isTableAttribute(name: string, keyDetails?: string): boolean {
	const attributeName = keyDetails?.startsWith('attr.') ? keyDetails.slice('attr.'.length) : keyDetails?.startsWith('[attr.') ? keyDetails.slice('[attr.'.length, -1) : name;
	return /^aria-/.test(attributeName) || attributeName === 'role';
}

function roleOf(node: TemplateNode, kind: TableKind): NodeRole {
	const compiler = currentSchematicContext.angularCompiler;
	if (node instanceof compiler.TmplAstLetDeclaration) {
		return 'let';
	}
	if (node instanceof compiler.TmplAstElement || node instanceof compiler.TmplAstTemplate) {
		return isPagination(node, kind) ? 'pagination' : 'content';
	}
	const branches = blockBranches(node);
	if (!branches) {
		return 'content';
	}
	const branchRoles = branches.map((branch) => {
		const roots = branch.filter((child) => !isBlankText(child));
		if (!roots.length) {
			return 'empty';
		}
		if (roots.length === 1) {
			const role = roleOf(roots[0], kind);
			if (role === 'pagination') {
				return 'pagination';
			}
		}
		return roots.some((root) => containsPagination(root, kind)) ? 'mixed' : 'content';
	});
	if (branchRoles.includes('pagination') && branchRoles.every((role) => role === 'pagination' || role === 'empty')) {
		return 'pagination';
	}
	return branchRoles.some((role) => role === 'mixed' || role === 'pagination') ? 'mixed' : 'content';
}

function containsPagination(node: TemplateNode, kind: TableKind): boolean {
	const compiler = currentSchematicContext.angularCompiler;
	if ((node instanceof compiler.TmplAstElement || node instanceof compiler.TmplAstTemplate) && isPagination(node, kind)) {
		return true;
	}
	return (blockBranches(node) ?? []).some((branch) => branch.some((child) => containsPagination(child, kind)));
}

function isPagination(node: TmplAstElement | TmplAstTemplate, kind: TableKind): boolean {
	const names = [...node.attributes, ...node.inputs, ...('templateAttrs' in node ? node.templateAttrs : [])].map((attr) => attr.name);
	return names.includes(kind.pagination);
}

function blockBranches(node: TemplateNode): TemplateNode[][] | null {
	const compiler = currentSchematicContext.angularCompiler;
	if (node instanceof compiler.TmplAstIfBlock) {
		return node.branches.map((branch) => branch.children);
	}
	if (node instanceof compiler.TmplAstSwitchBlock) {
		const cases = ('groups' in node ? (node.groups as { cases?: unknown[]; children?: TemplateNode[] }[]) : (node as { cases: { children: TemplateNode[] }[] }).cases) as { children?: TemplateNode[] }[];
		return cases.map((item) => item.children ?? []);
	}
	if (node instanceof compiler.TmplAstForLoopBlock) {
		return [node.children, ...(node.empty ? [node.empty.children] : [])];
	}
	if (node instanceof compiler.TmplAstDeferredBlock) {
		return [node.children, ...[node.placeholder, node.loading, node.error].filter(Boolean).map((block) => block!.children)];
	}
	return null;
}

function isBlankText(node: TemplateNode): boolean {
	const { TmplAstText } = currentSchematicContext.angularCompiler;
	return node instanceof TmplAstText && !node.value.trim();
}

function lineIndent(template: string, offset: number): string {
	const lineStart = template.lastIndexOf('\n', offset - 1) + 1;
	return template.slice(lineStart).match(/^[ \t]*/)![0];
}

/** Expands a node span to its whole lines when nothing else stands on them. */
function lineSpan(text: string, start: number, end: number): { start: number; end: number; wholeLines: boolean } {
	const lineStart = text.lastIndexOf('\n', start - 1) + 1;
	const lineEndIndex = text.indexOf('\n', end);
	const lineEnd = lineEndIndex === -1 ? text.length : lineEndIndex;
	const before = text.slice(lineStart, start);
	const after = text.slice(end, lineEnd);
	if (!before.trim() && !after.trim() && lineStart > 0) {
		return { start: lineStart, end: lineEndIndex === -1 ? lineEnd : lineEnd + 1, wholeLines: true };
	}
	return { start, end, wholeLines: false };
}

/** Renames the tags in style sheets, TS strings, tests… everywhere the former tag is still written. */
export function renameTableTags(content: string): string {
	return TABLE_KINDS.reduce((acc, kind) => acc.replace(new RegExp(`(?<![\\w-])${kind.tag}(?![\\w-])`, 'g'), kind.wrapperTag), content);
}

/** Renames the component classes imported from Lucca Front, and their references in the file. */
export function renameTableClasses(fileName: string, content: string): string {
	const sourceFile = createSourceFile(fileName, content, ScriptTarget.ESNext, true);
	const updates: FileUpdate[] = [];

	for (const kind of TABLE_KINDS) {
		let localName: string | null = null;
		forEachChild(sourceFile, (node) => {
			if (!isImportDeclaration(node) || !isStringLiteral(node.moduleSpecifier) || node.moduleSpecifier.text !== kind.entrypoint) {
				return;
			}
			const bindings = node.importClause?.namedBindings;
			if (!bindings || !isNamedImports(bindings)) {
				return;
			}
			for (const specifier of bindings.elements) {
				const imported = specifier.propertyName ?? specifier.name;
				if (imported.text !== kind.className) {
					continue;
				}
				if (specifier.propertyName) {
					// `import { DataTableComponent as Alias }`: only the imported name changes.
					updates.push(identifierUpdate(sourceFile, specifier.propertyName as Identifier, kind.wrapperClassName));
				} else {
					localName = kind.className;
				}
			}
		});
		if (localName) {
			collectIdentifiers(sourceFile, localName).forEach((identifier) => updates.push(identifierUpdate(sourceFile, identifier, kind.wrapperClassName)));
		}
	}

	return applyUpdates(content, updates);
}

function collectIdentifiers(sourceFile: SourceFile, name: string): Identifier[] {
	const identifiers: Identifier[] = [];
	const visit = (node: import('typescript').Node): void => {
		if (isIdentifier(node) && node.text === name) {
			identifiers.push(node);
		}
		forEachChild(node, visit);
	};
	visit(sourceFile);
	return identifiers;
}

function identifierUpdate(sourceFile: SourceFile, identifier: Identifier, newName: string): FileUpdate {
	return { position: identifier.getStart(sourceFile), oldContent: identifier.text, newContent: newName };
}

export function migrateTableFile(path: string, content: string): string {
	if (path.endsWith('.html')) {
		return renameTableTags(migrateTableTemplate(content));
	}
	if (path.endsWith('.ts') && !path.endsWith('.d.ts')) {
		const withTemplates = updateAngularTemplate(path, content, migrateTableTemplate);
		return renameTableTags(renameTableClasses(path, withTemplates));
	}
	if (/\.(s?css|less)$/.test(path)) {
		return renameTableTags(content);
	}
	return content;
}

/**
 * Imports `DataTableDirective` / `IndexTableDirective` in the component of the file when its template, inline or not,
 * holds a `<table luDataTable>` / `<table luIndexTable>`. Run it once every template is migrated.
 */
export function importTableDirectives(path: string, tree: Tree): void {
	const content = tree.readText(path);
	if (!content.includes('@Component')) {
		return;
	}
	const sourceFile = createSourceFile(path, content, ScriptTarget.ESNext, true);
	let templates: string[];
	try {
		templates = extractNgTemplatesIncludingHtml(sourceFile, tree, path).map((template) => template.content);
	} catch {
		currentSchematicContext.warn(`${path}: its template could not be read, check by hand that it imports DataTableDirective / IndexTableDirective if needed.`);
		return;
	}
	const kinds = TABLE_KINDS.filter((kind) => templates.some((template) => new RegExp(`<table\\b[^>]*\\s${kind.directive}(?![\\w-])`).test(template)));
	if (!kinds.length) {
		return;
	}
	const update = tree.beginUpdate(path);
	applyToUpdateRecorder(update, [
		...kinds.map((kind) => insertTSImportIfNeeded(sourceFile, path, kind.directiveClassName, kind.entrypoint)),
		...insertAngularImportIfNeeded(
			sourceFile,
			path,
			kinds.map((kind) => kind.directiveClassName),
		),
	]);
	tree.commitUpdate(update);
}
