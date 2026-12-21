import { Tree } from '@angular-devkit/schematics';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import type { TmplAstElement } from '@angular/compiler';
import { applyToUpdateRecorder } from '@schematics/angular/utility/change';
import { posix } from 'path';
import {
	createSourceFile,
	Expression,
	isArrayLiteralExpression,
	isCallExpression,
	isDecorator,
	isIdentifier,
	isImportDeclaration,
	isNamedImports,
	isObjectLiteralExpression,
	isPropertyAssignment,
	isStringLiteralLike,
	ScriptTarget,
	SourceFile,
} from 'typescript';
import {
	applyUpdates,
	createVisitor,
	extractNgTemplates,
	extractNgTemplatesIncludingHtml,
	HtmlAst,
	insertAngularImportIfNeeded,
	insertTSImportIfNeeded,
	isInterestingNode,
	TemplateNode,
	updateContent,
} from '../lib';

export type LinkStatus = 'converted' | 'to review' | 'not converted';

export interface LinkReportEntry {
	file: string;
	line: number;
	status: LinkStatus;
	reasons: string[];
}

const symbol = 'LinkComponent';
const entrypoint = '@lucca-front/ng/link';

/** Modifiers of `.link` and the input of `luLink` that sets them. */
const modifiers: Record<string, string> = { 'mod-decorationHover': 'decorationHover', 'mod-neutral': 'neutral', 'mod-hiddenIcon': 'hiddenIcon', 'is-disabled': 'disabled' };

/** Attributes `luLink` binds on its host: a value written in the template would be overwritten, or would overwrite it. */
const hostAttributes = /^(target|rel|role|\[(attr\.)?(target|rel|role)\])$/;
/** Directives and properties that replace the content of the element: `luLink` renders its own. */
const contentSetters = /^(translate|\[translate\]|\[innerHTML\]|\[innerText\]|\[textContent\]|\[translateParams\])$/;
/** They look for `RouterLink` itself, which `luLink` only extends. */
const routerLinkConsumers = /^(routerLinkActive|\[routerLinkActive\]|routerLinkActiveOptions|\[routerLinkActiveOptions\]|ariaCurrentWhenActive|\[ariaCurrentWhenActive\])$/;
const classBinding = /^\[(class|ngClass|attr\.class)\]$/;
const externalIcon = /(icon-arrowExternal|icon=["']arrowExternal["']|\[icon\]=["']'arrowExternal'["'])/;

interface TemplateContext {
	/** Path of the file holding the template, as written in the report. */
	file: string;
	/** Content of that file, used to turn offsets into line numbers. */
	fileContent: string;
	/** Offset of the template inside that file. */
	offset: number;
	/** Whether a link was converted in this template. */
	converted: boolean;
	entries: LinkReportEntry[];
}

/** Attribute as written in the template. */
interface RawAttribute {
	name: string;
	value: string;
	source: string;
	/** Offset from the start of the tag. */
	index: number;
}

/** `templates` holds the external templates already migrated, and whether they need `LinkComponent`: several components can share one. */
export function migrateComponent(path: string, content: string, tree: Tree, entries: LinkReportEntry[], templates: Map<string, boolean>): string {
	const sourceFile = createSourceFile(path, content, ScriptTarget.ESNext);
	const files = new Set([path]);
	let needsImport = false;

	// External templates are rewritten in place, they are not part of the component file.
	extractNgTemplatesIncludingHtml(sourceFile, tree, path)
		.filter((template) => template.filePath !== path)
		.forEach((template) => {
			const file = posix.normalize(template.filePath);
			files.add(file);

			if (!templates.has(file)) {
				const context: TemplateContext = { file, fileContent: template.content, offset: 0, converted: false, entries };
				const migrated = migrateTemplate(template.content, context);
				templates.set(file, context.converted);

				if (migrated !== template.content) {
					tree.overwrite(file, migrated);
				}
			}

			needsImport ||= templates.get(file)!;
		});

	const result = applyUpdates(
		content,
		extractNgTemplates(sourceFile).map((template) => {
			const context: TemplateContext = { file: path, fileContent: content, offset: template.offsetStart, converted: false, entries };
			const newContent = migrateTemplate(template.content, context);
			needsImport ||= context.converted;
			return { position: template.offsetStart, oldContent: template.content, newContent };
		}),
	);

	if (!needsImport) {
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
		addNote(`${styles.join(', ')} styles .link, check that it still applies`);
	}

	if (/standalone\s*:\s*false/.test(content)) {
		addNote(`standalone: false, import ${symbol} in the NgModule`);
		return result;
	}

	if ((content.match(/@Component\s*\(/g) ?? []).length > 1) {
		addNote(`several components in ${path.replace(/^\//, '')}, import ${symbol} by hand`);
		return result;
	}

	if (hasOpaqueImports(sourceFile)) {
		addNote(`imports is not an array, add ${symbol} to it by hand`);
		return result;
	}

	tree.overwrite(path, result);

	const updatedSourceFile = createSourceFile(path, result, ScriptTarget.ESNext);
	const recorder = tree.beginUpdate(path);
	// An existing import may give the symbol another name: the component imports that one.
	applyToUpdateRecorder(recorder, [insertTSImportIfNeeded(updatedSourceFile, path, symbol, entrypoint), ...insertAngularImportIfNeeded(updatedSourceFile, path, getLocalName(updatedSourceFile))]);
	tree.commitUpdate(recorder);

	return tree.readText(path);
}

function migrateTemplate(template: string, context: TemplateContext): string {
	if (!template.includes('link')) {
		return template;
	}

	// The new attributes hold double quotes.
	const quoted = /["']/.test(context.fileContent.charAt(context.offset - 1));

	return updateContent(template, (updates) => {
		const parents = new Map<TemplateNode, TemplateNode | undefined>();

		new HtmlAst(template).visitNodes((node, parent) => {
			// Parents are visited first: the whole ancestor chain is known when a link is reached.
			parents.set(node, parent);

			if (!isInterestingNode(node) || !getClasses(node).includes('link')) {
				return;
			}

			const attributes = getAttributes(template, node);

			// Already migrated: the class is redundant, `luLink` sets it.
			if (attributes.some(({ name }) => /^\[?luLink\]?$/.test(name))) {
				return;
			}

			const activeAncestor = getAncestors(node, parents).some((ancestor) => getAttributes(template, ancestor).some(({ name }) => routerLinkConsumers.test(name)));
			const migration = migrateLink(template, node, attributes, { quoted, activeAncestor });
			const start = context.offset + node.startSourceSpan.start.offset;
			const entry = { file: context.file.replace(/^\//, ''), line: context.fileContent.slice(0, start).split('\n').length };

			if ('blockers' in migration) {
				context.entries.push({ ...entry, status: 'not converted', reasons: migration.blockers });
				return;
			}

			context.entries.push({ ...entry, status: migration.notes.length > 0 ? 'to review' : 'converted', reasons: migration.notes });
			context.converted = true;
			updates.push(...migration.updates);
		});
	});
}

type LinkMigration = { blockers: string[] } | { updates: Array<{ position: number; oldContent: string; newContent: string }>; notes: string[] };

/** A link is converted only when every part of it is understood: anything else is reported and left untouched. */
function migrateLink(template: string, element: TmplAstElement, attributes: RawAttribute[], { quoted, activeAncestor }: { quoted: boolean; activeAncestor: boolean }): LinkMigration {
	const blockers: string[] = [];
	const notes: string[] = [];
	const inputs: string[] = [];
	const keptClasses: string[] = [];
	const keptAttributes: string[] = [];
	const classes = getClasses(element).filter((cls) => cls !== 'link');
	const inner = element.endSourceSpan ? template.slice(element.startSourceSpan.end.offset, element.endSourceSpan.start.offset) : '';
	const hasHref = attributes.some(({ name }) => /^(href|\[href\]|\[attr\.href\]|routerLink|\[routerLink\])$/.test(name));
	const isBlank = attributes.some(({ name, value }) => name === 'target' && value === '_blank');

	if (!['a', 'button'].includes(element.name)) {
		return { blockers: [`${element.name}.link, luLink only applies to a and button`] };
	}

	if (quoted) {
		blockers.push('inline template between quotes, use backticks');
	}

	// RouterLinkActive looks for RouterLink in its descendants, and luLink only extends it.
	if (activeAncestor) {
		blockers.push('routerLinkActive on an ancestor does not see the router link of luLink');
	}

	if (element.name === 'a' && !hasHref) {
		blockers.push('a without href, it cannot be focused: use a button');
	}

	if (/<(a|button)\b|\bluButton\b/.test(inner)) {
		blockers.push('interactive content inside the link');
	}

	const external = isBlank && externalIcon.test(inner);
	const content = getContent(inner, external);

	if (content === null) {
		blockers.push('unexpected markup around .link-text or the external icon: a condition, a directive or another attribute on it would be lost');
	}

	if (isBlank && !external) {
		blockers.push('target="_blank" without the external icon: add external by hand, it shows the icon that announces the new tab');
	}

	for (const cls of classes) {
		if (cls in modifiers) {
			inputs.push(modifiers[cls]);
		} else if (/^(pr-)?u-textDecoration/.test(cls)) {
			blockers.push(`class ${cls}, luLink underlines .link-text, which it does not reach`);
		} else if (cls === 'mod-icon') {
			// No style of its own: `luLink` sets it on external links only.
		} else if (/^(mod|is|palette)-/.test(cls)) {
			blockers.push(`class ${cls}, luLink has no equivalent`);
		} else {
			keptClasses.push(cls);
		}
	}

	if (classes.includes('is-disabled') && element.name === 'a') {
		notes.push('is-disabled now removes the href: the link can no longer be followed');
	}

	for (const attribute of attributes) {
		const { name, value, source } = attribute;

		if (name === 'class') {
			continue;
		} else if (classBinding.test(name) || name === '[class.link]') {
			blockers.push(`${name} on the link, its classes are unknown`);
		} else if (contentSetters.test(name)) {
			blockers.push(`${name} sets the content, luLink renders its own`);
		} else if (routerLinkConsumers.test(name)) {
			blockers.push(`${name} does not see the router link of luLink`);
		} else if (name === '[disabled]' && element.name === 'button') {
			blockers.push('[disabled] would go to luLink, the button would no longer be disabled natively');
		} else if (/^(href|routerLink|\[(href|routerLink|attr\.href)\])$/.test(name) && /^\s*(''|"")?\s*$/.test(value)) {
			// luLink only keeps a destination that is not empty: the link would lose its href.
			blockers.push(`empty ${name}, luLink would drop it`);
		} else if (name.startsWith('#') || name.startsWith('ref-')) {
			blockers.push(`template reference ${name} would point to LinkComponent instead of the element`);
		} else if (name === 'routerLink') {
			inputs.unshift(`luLink="${value}"`);
		} else if (name === '[routerLink]') {
			inputs.unshift(`[luLink]=${source.slice(source.indexOf('=') + 1).trim()}`);
		} else if (name === '[attr.href]') {
			keptAttributes.push(`[href]=${source.slice(source.indexOf('=') + 1).trim()}`);
		} else if (hostAttributes.test(name)) {
			// `luLink` sets target and rel on external links, and removes them otherwise. A blank target is reported above.
			if (name === 'rel' && isBlank && value.split(/\s+/).some((token) => token && !['noopener', 'noreferrer'].includes(token))) {
				blockers.push(`rel="${value}", luLink only sets noopener noreferrer`);
			} else if (!(isBlank && ['target', 'rel'].includes(name))) {
				blockers.push(`${name} on the link, luLink sets it itself`);
			}
		} else {
			keptAttributes.push(source);
		}
	}

	if (blockers.length > 0) {
		return { blockers: [...new Set(blockers)] };
	}

	if (external) {
		inputs.push('external');
	}

	if (!inputs.some((input) => /^\[?luLink/.test(input))) {
		inputs.unshift('luLink');
	}

	const tagEnd = element.startSourceSpan.end.offset;
	const selfClosing = template.slice(element.startSourceSpan.start.offset, tagEnd).endsWith('/>');
	const tag = `<${[element.name, ...inputs, ...(keptClasses.length > 0 ? [`class="${keptClasses.join(' ')}"`] : []), ...keptAttributes].join(' ')}${selfClosing ? ' />' : '>'}`;
	const updates = [{ position: element.startSourceSpan.start.offset, oldContent: template.slice(element.startSourceSpan.start.offset, tagEnd), newContent: tag }];

	if (content !== inner && element.endSourceSpan) {
		updates.push({ position: tagEnd, oldContent: inner, newContent: content! });
	}

	return { updates, notes };
}

/**
 * Content of the link once `luLink` renders `.link-text` and the external icon itself.
 * `null` when the markup around them is not the documented one.
 */
function getContent(inner: string, external: boolean): string | null {
	let content = inner;

	if (external) {
		// Only the documented markup goes: a condition, a tooltip or a size on it would be lost with it.
		const withoutIcon = [
			{ element: /<span\b([^>]*\bicon-arrowExternal\b[^>]*)>\s*<\/span\s*>/, allowed: /^(aria-hidden="true"|class="lucca-icon icon-arrowExternal")$/ },
			{ element: /<lu-icon\b([^>]*arrowExternal[^>]*?)(?:\/>|>\s*<\/lu-icon\s*>)/, allowed: /^(icon="arrowExternal"|\[icon\]="'arrowExternal'"|alt="[^"]*"|\[alt\]="[^"]*")$/ },
			{ element: /<span\b([^>]*class="(?:pr-)?u-mask"[^>]*)>[^<]*<\/span\s*>/, allowed: /^class="(pr-)?u-mask"$/ },
			{ element: /<span\b([^>]*class="link-icon"[^>]*)>\s*<\/span\s*>/, allowed: /^class="link-icon"$/ },
		].reduce<string | null>((html, { element, allowed }) => {
			const match = html?.match(element);
			if (!html || !match) {
				return html;
			}
			const attributes = [...match[1].matchAll(/[^\s=]+(?:\s*=\s*("[^"]*"|'[^']*'))?/g)].map(([attribute]) => attribute);
			return attributes.every((attribute) => allowed.test(attribute)) ? html.replace(match[0], '') : null;
		}, content);

		if (withoutIcon === null || externalIcon.test(withoutIcon)) {
			return null;
		}
		content = withoutIcon;
	}

	if (content.includes('link-icon')) {
		return null;
	}

	if (content.includes('link-text')) {
		const match = content.match(/^(\s*)<span class="link-text">([\s\S]*?)<\/span>(\s*)$/);
		if (!match || match[2].includes('<span')) {
			return null;
		}
		// The whitespace around `.link-text` was dropped by Angular: it would now end up inside the new one.
		content = match[2];
	}

	// Whitespace before the icon would be rendered as a space at the end of `.link-text`, before the one luLink adds.
	return external ? content.trimEnd() : content;
}

/** Style sheets of the component, inline `styles` included, that target the link classes. */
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
		// `.link` itself still matches: luLink sets the class. What is inside the link changes.
		.flatMap((source, index) => (/\.link-(text|icon)(?![\w-])|--components-link-|\.link(?![\w-])[^{,]*?\s*[\s>+~]\s*[.\w[*:]/.test(source) && !/^\s*(\/\/|@use|@forward|@import)/.test(source) ? [{ line: index + 1, source: source.trim() }] : []));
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

function getLocalName(sourceFile: SourceFile): string {
	const specifier = sourceFile.statements
		.filter(isImportDeclaration)
		.filter((declaration) => isStringLiteralLike(declaration.moduleSpecifier) && declaration.moduleSpecifier.text === entrypoint)
		.flatMap((declaration) => (declaration.importClause?.namedBindings && isNamedImports(declaration.importClause.namedBindings) ? declaration.importClause.namedBindings.elements : []))
		.find((element) => (element.propertyName ?? element.name).text === symbol);

	return specifier?.name.text ?? symbol;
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

function getClasses(element: TmplAstElement): string[] {
	return (
		element.attributes
			.find((attribute) => attribute.name === 'class')
			?.value.split(/\s+/)
			.filter(Boolean) ?? []
	);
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

