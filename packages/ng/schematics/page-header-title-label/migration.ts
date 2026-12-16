// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import type { TmplAstElement } from '@angular/compiler';
import { applyUpdates, extractNgTemplates, FileUpdate, HtmlAst, HtmlAstVisitor, TemplateNode, updateContent } from '../lib';
import { currentSchematicContext } from '../lib/lf-schematic-context';

const TITLE_ROW = 'pageHeader-content-title';
const LABEL = 'pageHeader-content-title-label';
const CONTENT = 'pageHeader-content-title-content';
const ACTIONS = 'pageHeader-content-title-actions';

export const titleLabelTodo = (quote = '"'): string => `TODO lucca-front: wrap the page title in <div class=${quote}${LABEL}${quote}>, so that a long title wraps next to the back button.`;

/** How the template is written: the quote of the attributes, and whether a line break can be added. */
interface TemplateFormat {
	quote: string;
	multiline: boolean;
}

const HTML_FORMAT: TemplateFormat = { quote: '"', multiline: true };

/**
 * In every `.pageHeader-content-title` written by hand:
 * - wraps the heading in a `div.pageHeader-content-title-label` and gives it the `pageHeader-content-title-content` class;
 * - gives the `pageHeader-content-title-actions` class to the `div` without class next to the heading.
 * When the heading cannot be found (inside a block, several headings…), a TODO marks the row.
 */
export function migratePageHeaderTemplate(template: string, format: TemplateFormat = HTML_FORMAT): string {
	const updates: FileUpdate[] = [];

	new HtmlAst(template).visitNodes((node) => {
		// A heading carrying the row class has no title to wrap.
		if (node instanceof currentSchematicContext.angularCompiler.TmplAstElement && classesOf(node).includes(TITLE_ROW) && !isHeading(node)) {
			updates.push(...migrateTitleRow(template, node, format));
		}
	});

	return applyUpdates(template, updates);
}

function migrateTitleRow(template: string, row: TmplAstElement, format: TemplateFormat): FileUpdate[] {
	const compiler = currentSchematicContext.angularCompiler;
	const children = (row.children as TemplateNode[]).filter((child) => !(child instanceof compiler.TmplAstText && !child.value.trim()));
	const elements = children.filter((child): child is TmplAstElement => child instanceof compiler.TmplAstElement);

	// Already migrated.
	if (elements.some((element) => classesOf(element).includes(LABEL)) || branchTitles(children, (element) => classesOf(element).includes(LABEL)).length) {
		return [];
	}

	const titles = elements.filter(isTitle);

	// The title is in control flow blocks (`@if`…): they render no element, so the container goes in each branch.
	const titlesInBlocks = titles.length ? [] : branchTitles(children, isTitle);
	if (titlesInBlocks.length) {
		return titlesInBlocks.flatMap(({ title, block, branch }) => [
			wrapTitle(template, block, title, format),
			// The actions follow the title in its branch, or the block in the row.
			...actionsUpdates(branch, title, format),
			...actionsUpdates(children, block, format),
		]);
	}

	if (titles.length !== 1) {
		// A row without any title (filters, pagination…) has nothing to wrap.
		if (!titles.length && !containsTitle(row)) {
			return [];
		}
		currentSchematicContext.warn(`[${TITLE_ROW}] The page title could not be found: a TODO marks the row.`);
		return [todoUpdate(template, row, format)];
	}

	const [title] = titles;
	return [wrapTitle(template, row, title, format), ...actionsUpdates(children, title, format)];
}

/** Gives its class to the div without class that follows the title (or its block) among the given nodes: it holds the actions. */
function actionsUpdates(nodes: TemplateNode[], after: TemplateNode, format: TemplateFormat): FileUpdate[] {
	const compiler = currentSchematicContext.angularCompiler;
	const actions = nodes.find(
		(node): node is TmplAstElement => node instanceof compiler.TmplAstElement && node.name === 'div' && !hasClassBinding(node) && node.sourceSpan.start.offset > after.sourceSpan.start.offset,
	);
	return actions ? [attributeUpdate(actions, 'class', ACTIONS, format)] : [];
}

/** Adds `name="value"` right after the tag name, with the quote of the template. */
function attributeUpdate(element: TmplAstElement, name: string, value: string, format: TemplateFormat): FileUpdate {
	return { position: element.startSourceSpan.start.offset + '<'.length + element.name.length, oldContent: '', newContent: ` ${name}=${format.quote}${value}${format.quote}` };
}

/**
 * The titles standing at the top level of the branches of the control flow blocks among the given nodes,
 * when each branch holds one title at most. Empty otherwise.
 */
function branchTitles(nodes: TemplateNode[], match: (element: TmplAstElement) => boolean): { title: TmplAstElement; block: TemplateNode; branch: TemplateNode[] }[] {
	const compiler = currentSchematicContext.angularCompiler;
	const found: { title: TmplAstElement; block: TemplateNode; branch: TemplateNode[] }[] = [];
	for (const block of nodes) {
		for (const branch of blockBranches(block) ?? []) {
			const matches = branch.filter((child): child is TmplAstElement => child instanceof compiler.TmplAstElement && match(child));
			if (matches.length > 1) {
				return [];
			}
			found.push(...matches.map((title) => ({ title, block, branch })));
		}
	}
	return found;
}

function blockBranches(node: TemplateNode): TemplateNode[][] | null {
	const compiler = currentSchematicContext.angularCompiler;
	if (node instanceof compiler.TmplAstIfBlock) {
		return node.branches.map((branch) => branch.children);
	}
	if (node instanceof compiler.TmplAstSwitchBlock) {
		const groups = ('groups' in node ? node.groups : (node as { cases: unknown[] }).cases) as { children?: TemplateNode[] }[];
		return groups.map((group) => group.children ?? []);
	}
	if (node instanceof compiler.TmplAstDeferredBlock) {
		return [node.children, ...[node.placeholder, node.loading, node.error].filter(Boolean).map((block) => block!.children)];
	}
	return null;
}

/** Wraps the title in the container, indented one level deeper than `parent`. */
function wrapTitle(template: string, parent: TemplateNode, title: TmplAstElement, format: TemplateFormat): FileUpdate {
	const start = title.sourceSpan.start.offset;
	const end = title.sourceSpan.end.offset;
	const titleText = applyUpdates(template.slice(start, end), [contentClassUpdate(title, start, format)]);
	const open = `<div class=${format.quote}${LABEL}${format.quote}>`;

	const lineStart = template.lastIndexOf('\n', start - 1) + 1;
	const titleIndent = template.slice(lineStart, start);

	// The title shares its line with something else, or a line break cannot be added: wrap it in place.
	if (titleIndent.trim() || !format.multiline) {
		return { position: start, oldContent: template.slice(start, end), newContent: `${open}${titleText}</div>` };
	}

	const parentIndent = lineIndent(template, parent.sourceSpan.start.offset);
	const unit = titleIndent.startsWith(parentIndent) && titleIndent.length > parentIndent.length ? titleIndent.slice(parentIndent.length) : '\t';
	const reindented = titleText
		.split('\n')
		.map((line, index) => (index === 0 || !line.trim() ? line : unit + line))
		.join('\n');

	return {
		position: start,
		oldContent: template.slice(start, end),
		newContent: `${open}\n${titleIndent}${unit}${reindented}\n${titleIndent}</div>`,
	};
}

/** Adds the `pageHeader-content-title-content` class to the title, relative to its own start. */
function contentClassUpdate(title: TmplAstElement, titleStart: number, format: TemplateFormat): FileUpdate {
	if (classesOf(title).includes(CONTENT)) {
		return { position: 0, oldContent: '', newContent: '' };
	}
	const classAttribute = title.attributes.find((attr) => attr.name === 'class');
	if (classAttribute?.valueSpan) {
		const position = classAttribute.valueSpan.start.offset - titleStart;
		const value = classAttribute.value.trim();
		return { position, oldContent: classAttribute.value, newContent: value ? `${value} ${CONTENT}` : CONTENT };
	}
	const update = attributeUpdate(title, 'class', CONTENT, format);
	return { ...update, position: update.position - titleStart };
}

function todoUpdate(template: string, row: TmplAstElement, format: TemplateFormat): FileUpdate {
	const position = row.startSourceSpan.end.offset;
	const firstChild = row.children[0] as TemplateNode | undefined;
	const firstLineBreak = firstChild && template.slice(position, firstChild.sourceSpan.end.offset).match(/^\n[ \t]*/);
	const indent = firstLineBreak && format.multiline ? firstLineBreak[0] : '';
	return { position, oldContent: '', newContent: `${indent}<!-- ${titleLabelTodo(format.quote)} -->` };
}

function isHeading(element: TmplAstElement): boolean {
	return /^h[1-6]$/.test(element.name);
}

/** The title of the page: a heading, or the content class. A visually hidden heading is not the title. */
function isTitle(element: TmplAstElement): boolean {
	return (isHeading(element) || classesOf(element).includes(CONTENT)) && !classesOf(element).includes('pr-u-mask');
}

function containsTitle(node: TemplateNode): boolean {
	let found = false;
	new HtmlAstVisitor(node.children ?? []).visitNodes((child) => {
		found ||= child instanceof currentSchematicContext.angularCompiler.TmplAstElement && isTitle(child);
	});
	return found;
}

function classesOf(element: TmplAstElement): string[] {
	return element.attributes.find((attr) => attr.name === 'class')?.value.split(/\s+/) ?? [];
}

function hasClassBinding(element: TmplAstElement): boolean {
	return element.attributes.some((attr) => attr.name === 'class') || element.inputs.some((input) => input.name === 'class' || input.name === 'ngClass' || input.keySpan?.details?.startsWith('class.'));
}

function lineIndent(template: string, offset: number): string {
	const lineStart = template.lastIndexOf('\n', offset - 1) + 1;
	return template.slice(lineStart).match(/^[ \t]*/)![0];
}

export function migratePageHeaderFile(path: string, content: string): string {
	if (path.endsWith('.html')) {
		return migratePageHeaderTemplate(content);
	}
	if (!path.endsWith('.ts')) {
		return content;
	}
	// An inline template: its attributes take the quote its string literal does not use, and a line break only fits in backticks.
	return updateContent(content, (updates) => {
		for (const template of extractNgTemplates(path, content)) {
			const literalQuote = content[template.offsetStart - 1];
			const format = { quote: literalQuote === '"' ? "'" : '"', multiline: literalQuote === '`' };
			updates.push({ position: template.offsetStart, oldContent: template.content, newContent: migratePageHeaderTemplate(template.content, format) });
		}
	});
}
