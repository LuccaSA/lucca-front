// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import type { TmplAstElement } from '@angular/compiler';
import { addAttributeUpdate, applyUpdates, FileUpdate, HtmlAst, HtmlAstVisitor, TemplateNode, updateAngularTemplate } from '../lib';
import { currentSchematicContext } from '../lib/lf-schematic-context';

const TITLE_ROW = 'pageHeader-content-title';
const LABEL = 'pageHeader-content-title-label';
const CONTENT = 'pageHeader-content-title-content';
const ACTIONS = 'pageHeader-content-title-actions';

export const TITLE_LABEL_TODO = `TODO lucca-front: wrap the page title in <div class="${LABEL}">, so that a long title wraps next to the back button.`;

/**
 * In every `.pageHeader-content-title` written by hand:
 * - wraps the heading in a `div.pageHeader-content-title-label` and gives it the `pageHeader-content-title-content` class;
 * - gives the `pageHeader-content-title-actions` class to the `div` without class next to the heading.
 * When the heading cannot be found (inside a block, several headings…), a TODO marks the row.
 */
export function migratePageHeaderTemplate(template: string): string {
	const updates: FileUpdate[] = [];

	new HtmlAst(template).visitNodes((node) => {
		// A heading carrying the row class has no title to wrap.
		if (node instanceof currentSchematicContext.angularCompiler.TmplAstElement && classesOf(node).includes(TITLE_ROW) && !isHeading(node)) {
			updates.push(...migrateTitleRow(template, node));
		}
	});

	return applyUpdates(template, updates);
}

function migrateTitleRow(template: string, row: TmplAstElement): FileUpdate[] {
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
		return titlesInBlocks.map(({ title, block }) => wrapTitle(template, block, title));
	}

	if (titles.length !== 1) {
		// A row without any title (filters, pagination…) has nothing to wrap.
		if (!titles.length && !containsTitle(row)) {
			return [];
		}
		currentSchematicContext.warn(`[${TITLE_ROW}] The page title could not be found: a TODO marks the row.`);
		return [todoUpdate(template, row)];
	}

	const [title] = titles;
	const updates: FileUpdate[] = [wrapTitle(template, row, title)];

	// The div without class that follows the title holds its actions.
	const actions = elements.filter((element) => element !== title && element.name === 'div' && !hasClassBinding(element) && element.sourceSpan.start.offset > title.sourceSpan.start.offset);
	if (actions.length) {
		updates.push(addAttributeUpdate(actions[0], 'class', ACTIONS));
	}

	return updates;
}

/**
 * The titles standing at the top level of the branches of the control flow blocks among the given nodes,
 * when each branch holds one title at most. Empty otherwise.
 */
function branchTitles(nodes: TemplateNode[], match: (element: TmplAstElement) => boolean): { title: TmplAstElement; block: TemplateNode }[] {
	const compiler = currentSchematicContext.angularCompiler;
	const found: { title: TmplAstElement; block: TemplateNode }[] = [];
	for (const block of nodes) {
		for (const branch of blockBranches(block) ?? []) {
			const matches = branch.filter((child): child is TmplAstElement => child instanceof compiler.TmplAstElement && match(child));
			if (matches.length > 1) {
				return [];
			}
			found.push(...matches.map((title) => ({ title, block })));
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
function wrapTitle(template: string, parent: TemplateNode, title: TmplAstElement): FileUpdate {
	const start = title.sourceSpan.start.offset;
	const end = title.sourceSpan.end.offset;
	const titleText = applyUpdates(template.slice(start, end), [contentClassUpdate(title, start)]);

	const lineStart = template.lastIndexOf('\n', start - 1) + 1;
	const titleIndent = template.slice(lineStart, start);

	// The title shares its line with something else: wrap it in place.
	if (titleIndent.trim()) {
		return { position: start, oldContent: template.slice(start, end), newContent: `<div class="${LABEL}">${titleText}</div>` };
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
		newContent: `<div class="${LABEL}">\n${titleIndent}${unit}${reindented}\n${titleIndent}</div>`,
	};
}

/** Adds the `pageHeader-content-title-content` class to the title, relative to its own start. */
function contentClassUpdate(title: TmplAstElement, titleStart: number): FileUpdate {
	if (classesOf(title).includes(CONTENT)) {
		return { position: 0, oldContent: '', newContent: '' };
	}
	const classAttribute = title.attributes.find((attr) => attr.name === 'class');
	if (classAttribute?.valueSpan) {
		const position = classAttribute.valueSpan.start.offset - titleStart;
		const value = classAttribute.value.trim();
		return { position, oldContent: classAttribute.value, newContent: value ? `${value} ${CONTENT}` : CONTENT };
	}
	const update = addAttributeUpdate(title, 'class', CONTENT);
	return { ...update, position: update.position - titleStart };
}

function todoUpdate(template: string, row: TmplAstElement): FileUpdate {
	const position = row.startSourceSpan.end.offset;
	const firstChild = row.children[0] as TemplateNode | undefined;
	const firstLineBreak = firstChild && template.slice(position, firstChild.sourceSpan.end.offset).match(/^\n[ \t]*/);
	const indent = firstLineBreak ? firstLineBreak[0] : '';
	return { position, oldContent: '', newContent: `${indent}<!-- ${TITLE_LABEL_TODO} -->` };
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
	return updateAngularTemplate(path, content, migratePageHeaderTemplate);
}
