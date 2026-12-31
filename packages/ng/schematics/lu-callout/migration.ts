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

export type CalloutStatus = 'converted' | 'to review' | 'not converted';

export interface CalloutReportEntry {
	file: string;
	line: number;
	status: CalloutStatus;
	reasons: string[];
}

const entrypoint = '@lucca-front/ng/callout';
const iconEntrypoint = '@lucca-front/ng/icon';

/** Values of the `palette` input of lu-callout, `none` aside. */
const palettes = ['success', 'warning', 'error', 'product', 'neutral', 'brand'];

/** Classes that keep their effect on the lu-callout element: they place it, they do not style the callout. */
const hostClass = /^((pr-)?u-margin[\w-]*|grid-column)$/;

/** Classes of the callout parts: one left in the content means the structure is not understood. */
const partClass = /^callout(-(icon|content|content-title|content-description|title|kill))?$/;

const actionsClass = 'callout-content-description-actions';

interface TemplateContext {
	/** Path of the file holding the template, as written in the report. */
	file: string;
	/** Content of that file, used to turn offsets into line numbers. */
	fileContent: string;
	/** Offset of the template inside that file. */
	offset: number;
	/** What this template now needs from `@lucca-front/ng/callout`. */
	needs: Set<string>;
	/** Whether a converted callout dropped a lu-icon: IconComponent may no longer be needed. */
	droppedIcon: boolean;
	/** Whether the template is an inline string between quotes: the new attributes hold double quotes, and escapes shift the offsets. */
	quoted: boolean;
	entries: CalloutReportEntry[];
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
	update?: FileUpdate;
	needs: Set<string>;
	droppedIcon: boolean;
}

export interface MigratedTemplate {
	needs: Set<string>;
	droppedIcon: boolean;
}

/** `templates` holds the external templates already migrated, and what they need: several components can share one. */
export function migrateComponent(path: string, content: string, tree: Tree, entries: CalloutReportEntry[], templates: Map<string, MigratedTemplate>): string {
	const sourceFile = createSourceFile(path, content, ScriptTarget.ESNext);
	const files = new Set([path]);
	const needs = new Set<string>();
	let droppedIcon = false;
	const migratedTemplates: string[] = [];

	// External templates are rewritten in place, they are not part of the component file.
	extractNgTemplatesIncludingHtml(sourceFile, tree, path)
		.filter((template) => template.filePath !== path)
		.forEach((template) => {
			const file = posix.normalize(template.filePath);
			files.add(file);

			if (!templates.has(file)) {
				const context: TemplateContext = { file, fileContent: template.content, offset: 0, needs: new Set(), droppedIcon: false, quoted: false, entries };
				const migrated = migrateTemplate(template.content, context);
				templates.set(file, { needs: context.needs, droppedIcon: context.droppedIcon });

				if (migrated !== template.content) {
					tree.overwrite(file, migrated);
				}
			}

			templates.get(file)!.needs.forEach((symbol) => needs.add(symbol));
			droppedIcon ||= templates.get(file)!.droppedIcon;
			migratedTemplates.push(tree.readText(file));
		});

	const result = applyUpdates(
		content,
		extractNgTemplates(sourceFile).map((template) => {
			const context: TemplateContext = { file: path, fileContent: content, offset: template.offsetStart, needs, droppedIcon: false, quoted: /["']/.test(content.charAt(template.offsetStart - 1)), entries };
			const newContent = migrateTemplate(template.content, context);
			droppedIcon ||= context.droppedIcon;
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
		addNote(`${styles.join(', ')} styles the callout, check that it still applies`);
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

	// The icons of the converted callouts are drawn by lu-callout: IconComponent goes once no template uses lu-icon.
	if (droppedIcon && !/<lu-icon(?![\w-])/.test(migratedTemplates.join('\n'))) {
		const removed = removeSymbol(tree.readText(path), path, iconEntrypoint, 'IconComponent');
		if (removed === null) {
			addNote(`IconComponent is still used in ${path.replace(/^\//, '')}, outside the imports`);
		} else {
			tree.overwrite(path, removed);
		}
	}

	return tree.readText(path);
}

function migrateTemplate(template: string, context: TemplateContext): string {
	if (!/\bcallout\b/.test(template)) {
		return template;
	}

	return updateContent(template, (updates) => {
		new HtmlAst(template).visitNodes((node) => {
			if (!isInterestingNode(node) || !(getClasses(node).includes('callout') || getInterpolatedClasses(template, node).includes('callout'))) {
				return;
			}

			const analysis = analyzeCallout(template, node);
			if (context.quoted) {
				analysis.blockers.push('inline template between quotes, use backticks');
			}
			report(analysis, context);

			if (analysis.blockers.length === 0 && analysis.update) {
				updates.push(analysis.update);
				analysis.needs.forEach((symbol) => context.needs.add(symbol));
				context.droppedIcon ||= analysis.droppedIcon;
			}
		});
	});
}

function report({ node, blockers, notes }: Analysis, context: TemplateContext): void {
	const start = context.offset + node.startSourceSpan.start.offset;
	const entry = { file: context.file.replace(/^\//, ''), line: context.fileContent.slice(0, start).split('\n').length };

	if (blockers.length > 0) {
		context.entries.push({ ...entry, status: 'not converted', reasons: [...new Set(blockers)] });
	} else {
		context.entries.push({ ...entry, status: notes.length > 0 ? 'to review' : 'converted', reasons: [...new Set(notes)] });
	}
}

/** A callout is converted only when every part of it is understood: anything else is reported and left untouched. */
function analyzeCallout(template: string, node: TmplAstElement): Analysis {
	const analysis: Analysis = { node, blockers: [], notes: [], needs: new Set(['CalloutComponent']), droppedIcon: false };
	const { blockers, notes } = analysis;

	if (node.name !== 'div') {
		blockers.push(`callout on a ${node.name}, lu-callout renders a div`);
	}

	if (!node.endSourceSpan || node.endSourceSpan.start.offset === node.startSourceSpan.start.offset) {
		blockers.push('empty callout, its content is set elsewhere');
		return analysis;
	}

	// Inputs of lu-callout, read from the classes and the parts of the callout.
	const inputs: string[] = [];
	const hostClasses: string[] = [];
	const kept: string[] = [];
	let classIndex = -1;

	for (const attribute of getAttributes(template, node)) {
		const { name, value } = attribute;

		if (name === 'class' && value.includes('{{')) {
			blockers.push('interpolated class, lu-callout sets its classes from its inputs');
		} else if (name === 'class') {
			classIndex = kept.length;
			for (const cls of value.split(/\s+/).filter(Boolean)) {
				const palette = cls.match(/^palette-(.+)$/)?.[1];
				if (cls === 'callout' || cls === 'mod-icon') {
					// `mod-icon` no longer has any style.
					continue;
				}
				if (palette) {
					if (!palettes.includes(palette)) {
						blockers.push(`${cls}, lu-callout has no ${palette} palette`);
					} else if (inputs.some((input) => input.startsWith('palette='))) {
						blockers.push('several palettes on the callout');
					} else {
						inputs.push(`palette="${palette}"`);
					}
				} else if (cls === 'mod-S') {
					inputs.push('size="S"');
				} else if (cls === 'mod-AI') {
					inputs.push('AI');
				} else if (hostClass.test(cls)) {
					hostClasses.push(cls);
				} else {
					blockers.push(`class ${cls} would move to lu-callout, check what it styles`);
				}
			}
		} else if (/^\[(class|ngClass|attr\.class)\]$/.test(name) || (/^\[class\./.test(name) && !/^\[class\.(pr-)?u-margin[\w-]*\]$/.test(name))) {
			blockers.push(`${name}, lu-callout sets its classes from its inputs`);
		} else if (/^\[?(hidden|attr\.hidden)\]?$/.test(name)) {
			blockers.push(`${name}, lu-callout sets hidden itself when it is closed`);
		} else if (name.startsWith('#') || name.startsWith('ref-')) {
			blockers.push(`template reference ${name} would point to CalloutComponent instead of the element`);
		} else {
			kept.push(attribute.source);
		}
	}

	// The parts of the callout: its icon, its content, a title and the text written next to them.
	const children = node.children.filter(isMeaningful);
	const icons = children.filter((child) => hasClass(child, 'callout-icon'));
	const contents = children.filter((child) => hasClass(child, 'callout-content'));

	if (children.some((child) => hasClass(child, 'callout-kill'))) {
		blockers.push('callout-kill, lu-callout hides itself when it is closed: use removable and (removedChange) by hand');
	}
	if (icons.length > 1 || contents.length > 1) {
		blockers.push('several callout-icon or callout-content in the callout');
		return analysis;
	}

	const [icon] = icons as TmplAstElement[];
	const [content] = contents as TmplAstElement[];

	if (icon) {
		const iconInputs = analyzeIcon(template, icon, blockers);
		inputs.push(...iconInputs);
		analysis.droppedIcon = iconInputs.length > 0 && hasLuIcon(icon);
	}

	// What goes into lu-callout: the inside of the description, or the loose content of the callout.
	let scope: TmplAstElement = node;
	let body: TemplateNode[] = children.filter((child) => child !== icon && !hasClass(child, 'callout-kill'));
	const removed: TemplateNode[] = icon ? [icon] : [];

	if (content) {
		if (body.length > 1) {
			blockers.push('content next to callout-content, check where it goes');
		}
		if (getAttributes(template, content).some(({ name, value }) => name !== 'class' || value.trim() !== 'callout-content')) {
			blockers.push('classes or attributes on callout-content, lu-callout renders its own');
		}
		scope = content;
		body = content.children.filter(isMeaningful);
		removed.length = 0;
	}

	const titles = body.filter((child) => hasClass(child, 'callout-content-title') || hasClass(child, 'callout-title')) as TmplAstElement[];
	if (titles.length > 1) {
		blockers.push('several titles in the callout');
	} else if (titles.length === 1) {
		const [title] = titles;
		const heading = analyzeTitle(template, title, blockers);
		if (heading !== null) {
			inputs.push(`heading="${heading}"`);
			// A native heading keeps its level: without headingLevel, lu-callout renders its title as a paragraph.
			const level = title.name.match(/^h([1-6])$/)?.[1];
			if (level) {
				inputs.push(`headingLevel="${level}"`);
			}
		}
		if (getAttributes(template, node).some(({ name }) => name === 'i18n')) {
			blockers.push('i18n on the callout, the title would leave the translated content: add i18n-heading by hand');
		}
		if (body.indexOf(title) > 0) {
			blockers.push('title after the content, lu-callout shows it first');
		}
		removed.push(title);
		body = body.filter((child) => child !== title);
	}

	// The description, when it holds the whole content: only its inside is kept.
	const descriptions = body.filter((child) => hasClass(child, 'callout-content-description')) as TmplAstElement[];
	const unwrapped: TmplAstElement[] = [];

	for (const description of descriptions) {
		if (getAttributes(template, description).some(({ name, value }) => name !== 'class' || value.trim() !== 'callout-content-description')) {
			blockers.push('classes or attributes on callout-content-description, lu-callout renders its own');
		}
		if (!description.endSourceSpan || description.endSourceSpan.start.offset === description.startSourceSpan.start.offset) {
			blockers.push('empty callout-content-description, its content is set elsewhere');
		}
	}

	if (descriptions.length > 1) {
		blockers.push('several callout-content-description, unwrapping them would merge their paragraphs');
	}

	if (descriptions.length === 1 && body.length === 1 && blockers.length === 0) {
		scope = descriptions[0];
	} else {
		unwrapped.push(...descriptions);
		if (body.some((child) => !descriptions.includes(child as TmplAstElement))) {
			notes.push(content ? 'content outside callout-content-description, check the rendering' : 'content outside callout-content, check the rendering');
		}
	}

	if (body.length === 0 && !titles.length) {
		blockers.push('callout without content');
	}

	// Everything left in the content must be understood: callout parts out of place are not.
	const innerUpdates: FileUpdate[] = [];
	const innerNodes = scope === descriptions[0] && !unwrapped.length ? scope.children : body.flatMap((child) => (unwrapped.includes(child as TmplAstElement) ? (child as TmplAstElement).children : [child]));

	walk(innerNodes, (element) => {
		const classes = getClasses(element);
		if (classes.some((cls) => partClass.test(cls))) {
			blockers.push(classes.includes('callout') ? 'a callout inside it, run the migration again once it is converted' : `${classes.find((cls) => partClass.test(cls))} out of place, check where it goes`);
		} else if (classes.includes(actionsClass)) {
			const update = analyzeActions(template, element, blockers);
			if (update) {
				innerUpdates.push(...update);
				analysis.needs.add('CalloutActionsComponent');
			}
		}
	});

	if (blockers.length > 0) {
		return analysis;
	}

	for (const part of removed) {
		innerUpdates.push(removeNode(template, part));
	}
	for (const description of unwrapped) {
		innerUpdates.push(...unwrap(template, description));
	}

	const attributes = [...kept];
	attributes.splice(classIndex < 0 ? 0 : classIndex, 0, ...inputs, ...(hostClasses.length > 0 ? [`class="${hostClasses.join(' ')}"`] : []));

	const start = scope.startSourceSpan.end.offset;
	const end = scope.endSourceSpan!.start.offset;
	const inside = applyUpdates(
		template.slice(start, end),
		// The icon and the title may lie outside the part that is kept.
		innerUpdates.filter(({ position }) => position >= start && position < end).map((update) => ({ ...update, position: update.position - start })),
	);

	// Comments only survive inside the kept content.
	const comments = (source: string) => source.split('<!--').length - 1;
	if (comments(inside) < comments(template.slice(node.startSourceSpan.start.offset, node.endSourceSpan!.end.offset))) {
		notes.push('a comment of the callout is dropped');
	}

	const element = `<lu-callout${attributes.map((attribute) => ` ${attribute}`).join('')}>${format(inside, getIndent(template, node.startSourceSpan.start.offset), detectIndentUnit(template))}</lu-callout>`;
	const position = node.startSourceSpan.start.offset;

	analysis.update = { position, oldContent: template.slice(position, node.endSourceSpan.end.offset), newContent: element };

	return analysis;
}

/** The icon inputs of lu-callout, read from `.callout-icon`. */
function analyzeIcon(template: string, wrapper: TmplAstElement, blockers: string[]): string[] {
	const children = wrapper.children.filter(isMeaningful);
	const [icon] = children;

	if (getAttributes(template, wrapper).some(({ name, value }) => !(name === 'class' && value.trim() === 'callout-icon') && name !== 'aria-hidden')) {
		blockers.push('classes or attributes on callout-icon, lu-callout renders its own');
		return [];
	}

	if (children.length !== 1 || !isInterestingNode(icon)) {
		blockers.push('callout-icon does not hold a single icon');
		return [];
	}

	const attributes = getAttributes(template, icon);

	if (icon.name === 'lu-icon') {
		const inputs: string[] = [];
		for (const { name, source } of attributes) {
			if (name === 'icon' || name === '[icon]') {
				inputs.push(source);
			} else if (name === 'alt' || name === '[alt]') {
				inputs.push(source.replace(/^(\[?)alt/, '$1iconAlt'));
			} else if (name !== 'aria-hidden') {
				blockers.push(`${name} on the icon, lu-callout draws its own lu-icon`);
				return [];
			}
		}
		if (!inputs.some((input) => /^\[?icon\]?=/.test(input))) {
			blockers.push('lu-icon without icon');
			return [];
		}
		return inputs;
	}

	const classes = getClasses(icon);
	const name = classes.find((cls) => /^icon-\w+$/.test(cls))?.replace('icon-', '');

	if (!classes.includes('lucca-icon') || !name || classes.some((cls) => !/^(lucca-icon|icon-\w+)$/.test(cls)) || attributes.some(({ name }) => !['class', 'aria-hidden'].includes(name)) || icon.children.some(isMeaningful)) {
		blockers.push('callout-icon does not hold a single icon');
		return [];
	}

	return [`icon="${name}"`];
}

/** The heading input of lu-callout, from a title made of text and interpolations only. */
function analyzeTitle(template: string, title: TmplAstElement, blockers: string[]): string | null {
	const compiler = currentSchematicContext.angularCompiler;

	if (getAttributes(template, title).some(({ name }) => name !== 'class') || getClasses(title).length !== 1) {
		blockers.push('classes or attributes on the title, lu-callout renders its own');
		return null;
	}

	if (title.children.some((child: TemplateNode) => !(child instanceof compiler.TmplAstText) && !(child instanceof compiler.TmplAstBoundText))) {
		blockers.push('markup in the title, heading only takes text: use an ng-template by hand');
		return null;
	}

	const heading = template.slice(title.startSourceSpan.end.offset, title.endSourceSpan!.start.offset).replace(/\s+/g, ' ').trim();

	if (heading.includes('"')) {
		blockers.push('double quote in the title, write the heading input by hand');
		return null;
	}

	return heading;
}

/** `.callout-content-description-actions` becomes lu-callout-actions. */
function analyzeActions(template: string, element: TmplAstElement, blockers: string[]): FileUpdate[] | null {
	const attributes = getAttributes(template, element);
	const classes = getClasses(element);

	if (element.name !== 'div' || classes.some((cls) => ![actionsClass, 'mod-inline'].includes(cls)) || attributes.some(({ name }) => /^(\[(class|ngClass|attr\.class)\]|\[class\..*\]|#.*|ref-.*)$/.test(name))) {
		blockers.push(`classes or attributes on ${actionsClass}, lu-callout-actions renders its own`);
		return null;
	}

	if (!element.endSourceSpan || element.endSourceSpan.start.offset === element.startSourceSpan.start.offset) {
		blockers.push(`empty ${actionsClass}, its content is set elsewhere`);
		return null;
	}

	const kept = attributes.filter(({ name }) => name !== 'class').map(({ source }) => source);
	const start = element.startSourceSpan;
	const end = element.endSourceSpan;

	return [
		{ position: start.start.offset, oldContent: template.slice(start.start.offset, start.end.offset), newContent: `<lu-callout-actions${[...(classes.includes('mod-inline') ? ['inline'] : []), ...kept].map((attribute) => ` ${attribute}`).join('')}>` },
		{ position: end.start.offset, oldContent: template.slice(end.start.offset, end.end.offset), newContent: '</lu-callout-actions>' },
	];
}

/** Removes an element and the indentation before it. */
function removeNode(template: string, node: TmplAstElement): FileUpdate {
	let position = node.startSourceSpan.start.offset;
	const end = node.endSourceSpan?.end.offset ?? node.startSourceSpan.end.offset;

	while (position > 0 && /\s/.test(template[position - 1])) {
		position--;
	}

	return { position, oldContent: template.slice(position, end), newContent: '' };
}

/** Removes the tags of an element, and keeps its content. */
function unwrap(template: string, element: TmplAstElement): FileUpdate[] {
	const { startSourceSpan, endSourceSpan } = element;

	return [
		{ position: startSourceSpan.start.offset, oldContent: template.slice(startSourceSpan.start.offset, startSourceSpan.end.offset), newContent: '' },
		{ position: endSourceSpan!.start.offset, oldContent: template.slice(endSourceSpan!.start.offset, endSourceSpan!.end.offset), newContent: '' },
	];
}

/** The content of lu-callout: inline when it fits on one line, indented one level below lu-callout otherwise. */
function format(content: string, indent: string, unit: string): string {
	const lines = content.split('\n');

	while (lines.length > 0 && !lines[0].trim()) {
		lines.shift();
	}
	while (lines.length > 0 && !lines[lines.length - 1].trim()) {
		lines.pop();
	}

	if (lines.length <= 1) {
		return (lines[0] ?? '').trim();
	}

	// The first line may follow the opening tag: its indentation tells nothing.
	const indents = lines
		.slice(1)
		.filter((line) => line.trim())
		.map((line) => line.match(/^[ \t]*/)![0]);
	const firstIndent = lines[0].match(/^[ \t]*/)![0];
	const common = [...indents, ...(content.trimStart() === content ? [] : [firstIndent])].reduce((shortest, current) => (current.length < shortest.length ? current : shortest));
	const strip = (line: string) => (line.startsWith(common) ? line.slice(common.length) : line.trimStart());

	return `\n${lines.map((line, index) => (line.trim() ? indent + unit + (index === 0 ? line.trimStart() : strip(line)) : '')).join('\n')}\n${indent}`;
}

/** Indentation of the line the offset is on. */
function getIndent(template: string, offset: number): string {
	const lineStart = template.lastIndexOf('\n', offset - 1) + 1;
	return template.slice(lineStart).match(/^[ \t]*/)![0];
}

function detectIndentUnit(template: string): string {
	if (/^\t/m.test(template)) {
		return '\t';
	}
	const spaces = [...template.matchAll(/^( +)\S/gm)].map(([, indent]) => indent.length);
	return ' '.repeat(spaces.length > 0 ? Math.min(...spaces) : 2);
}

/** Every element under the nodes, through control flow and templates. */
function walk(nodes: TemplateNode[], callback: (element: TmplAstElement) => void): void {
	for (const node of nodes) {
		if (isInterestingNode(node)) {
			callback(node);
		}
		const { children = [], branches = [], cases = [], groups = [], empty } = node as {
			children?: TemplateNode[];
			branches?: TemplateNode[];
			cases?: TemplateNode[];
			groups?: TemplateNode[];
			empty?: TemplateNode;
		};
		walk([...children, ...branches, ...cases, ...groups, ...(empty ? [empty] : [])], callback);
	}
}

function isMeaningful(node: TemplateNode): boolean {
	const compiler = currentSchematicContext.angularCompiler;
	return !(node instanceof compiler.TmplAstText) || node.value.trim() !== '';
}

function getClasses(node: TmplAstElement): string[] {
	return (node.attributes.find((attribute: { name: string }) => attribute.name === 'class')?.value ?? '').split(/\s+/).filter(Boolean);
}

/** Static classes of a `class` attribute that also holds interpolations: Angular turns it into a binding. */
function getInterpolatedClasses(template: string, node: TmplAstElement): string[] {
	const value = getAttributes(template, node).find(({ name, value }) => name === 'class' && value.includes('{{'))?.value ?? '';
	return value.replace(/\{\{[\s\S]*?\}\}/g, ' ').split(/\s+/).filter(Boolean);
}

function hasClass(node: TemplateNode, cls: string): boolean {
	return isInterestingNode(node) && getClasses(node).includes(cls);
}

function hasLuIcon(node: TmplAstElement): boolean {
	return node.children.some((child: TemplateNode) => isInterestingNode(child) && child.name === 'lu-icon');
}

/** Style sheets of the component, inline `styles` included, that target the callout classes. */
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
		.flatMap((source, index) => (/\.callout(?![\w])|--components-callout-/.test(source) && !/^\s*(\/\/|\/\*|\*|@use|@forward|@import)/.test(source) ? [{ line: index + 1, source: source.trim() }] : []));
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

/** `import * as Callouts` or `import '…'`: the import helpers only complete named imports. */
function hasUnnamedImport(sourceFile: SourceFile, module: string): boolean {
	return getImportDeclarations(sourceFile, module).some((declaration) => !declaration.importClause?.namedBindings || !isNamedImports(declaration.importClause.namedBindings));
}

function getLocalName(sourceFile: SourceFile, module: string, symbol: string): string {
	return findImport(sourceFile, module, symbol)?.specifier.name.text ?? symbol;
}

/**
 * The file without the import of `symbol` from `module`, and without it in the component imports.
 * `null` when the code still uses it elsewhere.
 */
function removeSymbol(content: string, path: string, module: string, symbol: string): string | null {
	const sourceFile = createSourceFile(path, content, ScriptTarget.ESNext, true);
	const found = findImport(sourceFile, module, symbol);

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
