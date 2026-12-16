import { Tree } from '@angular-devkit/schematics';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import type { TmplAstElement } from '@angular/compiler';
import { applyToUpdateRecorder } from '@schematics/angular/utility/change';
import { posix } from 'path';
import { createSourceFile, ScriptTarget } from 'typescript';
import {
	applyUpdates,
	currentSchematicContext,
	extractNgTemplates,
	extractNgTemplatesIncludingHtml,
	HtmlAst,
	insertAngularImportIfNeeded,
	insertTSImportIfNeeded,
	isInterestingNode,
	TemplateNode,
	updateContent,
} from '../lib';

/** Selectors of the deprecated fields: an override written for them no longer applies to the new components. */
const deprecatedSelector = /\.(checkbox|switch)(-label-helper|-label|-input)?(?![\w-])/g;

export type FieldStatus = 'converted' | 'to review' | 'not converted';

export interface FieldReportEntry {
	file: string;
	line: number;
	field: FieldKind;
	status: FieldStatus;
	reasons: string[];
}

type FieldKind = 'checkbox' | 'switch';

const fieldSymbols: Record<FieldKind, string> = {
	checkbox: 'CheckboxInputComponent',
	switch: 'SwitchInputComponent',
};

const symbolEntrypoints: Record<string, string> = {
	FormFieldComponent: '@lucca-front/ng/form-field',
	CheckboxInputComponent: '@lucca-front/ng/forms',
	SwitchInputComponent: '@lucca-front/ng/forms',
};

const modelAttributes = ['[(ngModel)]', '[ngModel]'];
/** The new components throw at runtime without one of them. */
const controlAttributes = [...modelAttributes, '[formControl]', 'formControlName', '[formControlName]'];
const nameAttributes = ['name', '[name]'];
const testAttribute = /^(data-[\w-]+|\[attr\.data-[\w-]+\])$/;
const spacingClass = /^pr-u-(margin|padding)[A-Za-z]*\d*$/;
const interactiveElements = ['a', 'button', 'input', 'select', 'textarea', 'label'];

interface TemplateContext {
	/** Path of the file holding the template, as written in the report. */
	file: string;
	/** Content of that file, used to turn offsets into line numbers. */
	fileContent: string;
	/** Offset of the template inside that file. */
	offset: number;
	/** Content of the component file without the template, where an id may be used. */
	componentContent: string;
	symbols: Set<string>;
	entries: FieldReportEntry[];
}

/** Attribute as written in the template. */
interface RawAttribute {
	name: string;
	value: string;
	source: string;
}

/** `templates` holds the external templates already migrated, with the symbols each of them needs: several components can share one. */
export function migrateComponent(path: string, content: string, tree: Tree, entries: FieldReportEntry[], templates: Map<string, Set<string>>): string {
	const sourceFile = createSourceFile(path, content, ScriptTarget.ESNext);
	const symbols = new Set<string>();
	const files = new Set([path]);

	// External templates are rewritten in place, they are not part of the component file.
	extractNgTemplatesIncludingHtml(sourceFile, tree, path)
		.filter((template) => template.filePath !== path)
		.forEach((template) => {
			const file = posix.normalize(template.filePath);
			files.add(file);

			if (!templates.has(file)) {
				const templateSymbols = new Set<string>();
				const migrated = migrateTemplate(template.content, { file, fileContent: template.content, offset: 0, componentContent: content, symbols: templateSymbols, entries });
				templates.set(file, templateSymbols);

				if (migrated !== template.content) {
					tree.overwrite(file, migrated);
				}
			}

			templates.get(file)!.forEach((symbol) => symbols.add(symbol));
		});

	const inlineTemplates = extractNgTemplates(sourceFile);
	const result = applyUpdates(
		content,
		inlineTemplates.map((template) => ({
			position: template.offsetStart,
			oldContent: template.content,
			newContent: migrateTemplate(template.content, {
				file: path,
				fileContent: content,
				offset: template.offsetStart,
				componentContent: content.slice(0, template.offsetStart) + content.slice(template.offsetEnd),
				symbols,
				entries,
			}),
		})),
	);

	if (symbols.size === 0) {
		return result;
	}

	const convertedEntries = entries.filter((entry) => entry.status !== 'not converted' && files.has(`/${entry.file}`));
	const styles = getComponentStyles(path, content, tree);

	convertedEntries.forEach((entry) => {
		const overrides = styles.filter((style) => style.fields.includes(entry.field));
		if (overrides.length > 0) {
			entry.status = 'to review';
			entry.reasons.push(`${overrides.map((style) => style.file).join(', ')} overrides .${entry.field}, which no longer applies`);
		}
	});

	const manualImport = /standalone\s*:\s*false/.test(content)
		? `standalone: false, import ${[...symbols].join(', ')} in the NgModule`
		: (content.match(/@Component\s*\(/g) ?? []).length > 1
			? `several components in ${path.replace(/^\//, '')}, import ${[...symbols].join(', ')} by hand`
			: null;

	if (manualImport) {
		convertedEntries.forEach((entry) => {
			entry.status = 'to review';
			entry.reasons.push(manualImport);
		});
		return result;
	}

	// Imports are inserted one symbol at a time: every insertion shifts the offsets the next one relies on.
	tree.overwrite(path, result);

	symbols.forEach((symbol) => {
		const updatedSourceFile = createSourceFile(path, tree.readText(path), ScriptTarget.ESNext);
		const recorder = tree.beginUpdate(path);
		applyToUpdateRecorder(recorder, [insertTSImportIfNeeded(updatedSourceFile, path, symbol, symbolEntrypoints[symbol]), ...insertAngularImportIfNeeded(updatedSourceFile, path, symbol)]);
		tree.commitUpdate(recorder);
	});

	return tree.readText(path);
}

function migrateTemplate(template: string, context: TemplateContext): string {
	return updateContent(template, (updates) => {
		const parents = new Map<TemplateNode, TemplateNode | undefined>();
		const names = new Set<string>();

		new HtmlAst(template).visitNodes((node, parent) => {
			// Parents are visited first: the whole ancestor chain is known when an input is reached.
			parents.set(node, parent);

			if (!isInterestingNode(node) || node.name !== 'input') {
				return;
			}

			const classes = getClasses(node);
			const field = (['checkbox', 'switch'] as const).find((kind) => classes.includes(`${kind}-input`));

			if (!field) {
				return;
			}

			const wrapper = findWrapper(node, field, parents);
			const migration = wrapper ? migrateField(template, field, wrapper, node, parents, names, context) : { blockers: [`no .${field} wrapper directly around the input`] };
			const start = context.offset + (wrapper ?? node).startSourceSpan.start.offset;
			const entry = { file: context.file.replace(/^\//, ''), line: context.fileContent.slice(0, start).split('\n').length, field };

			if ('blockers' in migration) {
				context.entries.push({ ...entry, status: 'not converted', reasons: migration.blockers });
				return;
			}

			context.entries.push({ ...entry, status: migration.notes.length > 0 ? 'to review' : 'converted', reasons: migration.notes });
			context.symbols.add('FormFieldComponent').add(fieldSymbols[field]);
			updates.push({ position: wrapper!.sourceSpan.start.offset, oldContent: getSource(template, wrapper!), newContent: migration.content });
		});
	});
}

type FieldMigration = { blockers: string[] } | { content: string; notes: string[] };

/** A field is replaced only when every part of it is understood: anything else is reported and left untouched. */
function migrateField(
	template: string,
	field: FieldKind,
	wrapper: TmplAstElement,
	input: TmplAstElement,
	parents: Map<TemplateNode, TemplateNode | undefined>,
	names: Set<string>,
	context: TemplateContext,
): FieldMigration {
	const blockers: string[] = [];
	const notes: string[] = [];
	const fieldInputs: string[] = [];
	const controlInputs: string[] = [];

	// The new markup spans several lines, which a quoted string cannot hold.
	if (/["']/.test(context.fileContent.charAt(context.offset - 1))) {
		blockers.push('inline template between quotes, use backticks');
	}

	const labelElement = getLabelElement(wrapper, input, field);

	if (!labelElement) {
		return { blockers: [`unexpected content in .${field}`] };
	}

	const ancestors = getAncestors(wrapper, parents);

	// A nested field would take over the layout of the parent one.
	if (ancestors.some((ancestor) => ['lu-form-field', 'label'].includes(ancestor.name) || getClasses(ancestor).some((cls) => ['form-field', 'textfield'].includes(cls)))) {
		blockers.push('inside another form field');
	}

	if (ancestors.some((ancestor) => getClasses(ancestor).includes('form-fieldset'))) {
		notes.push('inside a .form-fieldset, which adds a 4px margin around the new field');
	}

	// Wrapper
	if (!['label', 'div'].includes(wrapper.name)) {
		blockers.push(`${wrapper.name} element as wrapper`);
	}

	const keptClasses: string[] = [];

	for (const attribute of getAttributes(template, wrapper)) {
		if (attribute.name === 'class') {
			for (const cls of attribute.value.split(/\s+/).filter((value) => value && value !== field)) {
				if (cls === 'mod-S') {
					fieldInputs.push('size="S"');
				} else if (cls === 'palette-product' || (cls === 'mod-noLabel' && field === 'checkbox')) {
					// Default palette, and a layout `hiddenLabel` already brings.
				} else if (cls.startsWith('palette-') && field === 'checkbox') {
					keptClasses.push(cls);
				} else if (spacingClass.test(cls) || cls === 'grid-column') {
					keptClasses.push(cls);
				} else {
					blockers.push(cls.startsWith('palette-') ? `${cls} has no effect on lu-switch-input` : `class ${cls} on the wrapper`);
				}
			}
		} else if (attribute.name.startsWith('*') || testAttribute.test(attribute.name)) {
			fieldInputs.push(attribute.source);
		} else if (attribute.name === 'style' && attribute.value.split(';').every((declaration) => /^\s*(--grid-[\w-]+\s*:.*)?$/.test(declaration))) {
			fieldInputs.push(attribute.source);
		} else if (/^\[?luTooltip(Position)?\]?$/.test(attribute.name)) {
			fieldInputs.push(attribute.source);
			notes.push('tooltip moved to lu-form-field');
		} else if (!/^\[?for\]?$/.test(attribute.name)) {
			blockers.push(`${attribute.name} on the wrapper`);
		}
	}

	if (keptClasses.length > 0) {
		fieldInputs.unshift(`class="${keptClasses.join(' ')}"`);
	}

	// Input
	const inputAttributes = getAttributes(template, input);
	const controls = inputAttributes.filter((attribute) => controlAttributes.includes(attribute.name));
	const hasModel = controls.some((attribute) => modelAttributes.includes(attribute.name));

	if (controls.length !== 1) {
		blockers.push(controls.length === 0 ? 'no form control (ngModel, formControl or formControlName)' : 'several form controls');
	}

	const hasEventHandler = inputAttributes.some((attribute) => ['(change)', '(click)'].includes(attribute.name) && attribute.value.includes('$event'));

	let ariaLabel: RawAttribute | undefined;
	let id: RawAttribute | undefined;

	for (const attribute of inputAttributes) {
		const { name, value, source } = attribute;

		if (name === 'class') {
			for (const cls of value.split(/\s+/).filter((item) => item && item !== `${field}-input`)) {
				if (cls === 'is-incomplete' && field === 'checkbox') {
					controlInputs.push('mixed');
				} else {
					blockers.push(`class ${cls} on the input`);
				}
			}
		} else if (name === '[class.is-incomplete]' && field === 'checkbox') {
			controlInputs.push(`[mixed]=${source.slice(source.indexOf('=') + 1).trim()}`);
		} else if (name === 'type') {
			if (value !== 'checkbox') {
				blockers.push(`type ${value}`);
			}
		} else if (name === '(ngModelChange)') {
			// The control is shared with the native input of the component: only NgModel forwards its changes to this output.
			if (hasModel) {
				controlInputs.push(source);
			} else {
				blockers.push('(ngModelChange) without ngModel, it would never be emitted');
			}
		} else if (name === '[ngModelOptions]') {
			if (/^\{\s*standalone\s*:\s*true\s*\}$/.test(value)) {
				controlInputs.push(source);
			} else {
				blockers.push('[ngModelOptions] other than standalone');
			}
		} else if (controlAttributes.includes(name) || name === '(change)' || name === '(click)') {
			// `change` and `click` bubble from the native input up to the component.
			controlInputs.push(source);
		} else if (name === '[disabled]' || name === 'disabled') {
			if (hasModel) {
				controlInputs.push(source);
			} else {
				blockers.push(`${name} without ngModel`);
			}
		} else if (nameAttributes.includes(name)) {
			// `name` registers an ngModel in its form. Elsewhere, nothing but a native form submission reads it.
			if (hasModel) {
				controlInputs.push(source);
			}
			if (hasEventHandler) {
				notes.push(`${name} no longer on the native input, check the event handler`);
			}
		} else if (['id', '[id]', '[attr.id]'].includes(name)) {
			id = attribute;
		} else if (testAttribute.test(name)) {
			controlInputs.push(source);
			notes.push(`${name} moved from the input to lu-${field}-input`);
		} else if (['aria-label', '[attr.aria-label]'].includes(name)) {
			ariaLabel = attribute;
		} else if (['value', '[value]'].includes(name)) {
			// The native input of the component has no value: a handler reading it would get `on`.
			if (hasEventHandler) {
				blockers.push(`${name} on the input, the event handler may read it`);
			}
		} else if (name !== '[attr.name]') {
			blockers.push(`${name} on the input`);
		}
	}

	// Id: lu-form-field sets its own on the native input, the original can only go if nothing else uses it.
	const labelAttributes = getAttributes(template, labelElement);
	const labelFor =
		labelAttributes.find((attribute) => ['for', '[for]', '[attr.for]'].includes(attribute.name)) ?? getAttributes(template, wrapper).find((attribute) => ['for', '[for]'].includes(attribute.name));

	if (wrapper.name !== 'label' && (labelElement.name !== 'label' || !id || !labelFor || normalize(id.value) !== normalize(labelFor.value))) {
		blockers.push('the label is not linked to the input');
	}

	if (id) {
		const outside = template.slice(0, wrapper.sourceSpan.start.offset) + template.slice(wrapper.sourceSpan.end.offset) + context.componentContent;

		if (isUsed(id.value, outside)) {
			blockers.push(`id ${id.value} is used elsewhere`);
		} else {
			notes.push(`id ${id.value} removed, check the tests using it`);
		}
	}

	// Label
	const label = getLabel(template, field, labelElement, labelAttributes, ariaLabel, names);

	if ('blocker' in label) {
		blockers.push(label.blocker);
		return { blockers };
	}

	// An ng-template has its own scope: what the label declares is no longer visible outside of it.
	if (label.template) {
		const outsideLabel = template.slice(0, labelElement.sourceSpan.start.offset) + template.slice(labelElement.sourceSpan.end.offset);
		const declared = getDeclaredNames(getSource(template, labelElement)).find(
			(name) => new RegExp(`(?<![\\w$])${name.replace(/\$/g, '\\$&')}(?![\\w$])`).test(outsideLabel) || isUsed(name, context.componentContent),
		);

		if (declared) {
			blockers.push(`${declared} is declared in the label and used elsewhere`);
		}
	}

	if (blockers.length > 0) {
		return { blockers };
	}

	if (label.reference) {
		names.add(label.reference);
	}

	notes.push(...label.notes);

	// Comments are not part of the AST: those outside the label would be lost.
	const beforeLabel = template.slice(wrapper.startSourceSpan.end.offset, labelElement.sourceSpan.start.offset);
	const afterLabel = template.slice(labelElement.sourceSpan.end.offset, wrapper.endSourceSpan?.start.offset);
	const comments = (beforeLabel + afterLabel).match(/<!--[\s\S]*?-->/g) ?? [];

	const lineStart = template.lastIndexOf('\n', wrapper.sourceSpan.start.offset - 1) + 1;
	const indent = template.slice(lineStart).match(/^[\t ]*/)![0];
	const unit = indent.includes('\t') || !indent ? '\t' : '  ';
	const eol = template.includes('\r\n') ? '\r\n' : '\n';

	return {
		content: [
			`<lu-form-field ${[...label.inputs, ...fieldInputs].join(' ')}>`,
			...[...comments, ...(label.template ? [label.template] : []), `<lu-${field}-input ${controlInputs.join(' ')} />`].map((line) => `${indent}${unit}${line}`),
			`${indent}</lu-form-field>`,
		].join(eol),
		notes: [...new Set(notes)],
	};
}

interface Label {
	inputs: string[];
	/** `ng-template` holding a label that does not fit in an attribute. */
	template?: string;
	reference?: string;
	notes: string[];
}

function getLabel(template: string, field: FieldKind, element: TmplAstElement, attributes: RawAttribute[], ariaLabel: RawAttribute | undefined, names: Set<string>): Label | { blocker: string } {
	const compiler = currentSchematicContext.angularCompiler;
	const children = element.children.filter((child: TemplateNode) => !(child instanceof compiler.TmplAstText && !child.value.trim()));
	const extraClasses = getClasses(element).filter((cls) => cls !== `${field}-label`);
	const extraAttributes = attributes.filter((attribute) => !['class', 'for', '[for]', '[attr.for]'].includes(attribute.name));
	const hasExtra = extraClasses.length > 0 || extraAttributes.length > 0;
	const source = element.endSourceSpan ? template.slice(element.startSourceSpan.end.offset, element.endSourceSpan.start.offset).trim() : '';

	if (children.length === 0 && !hasExtra) {
		if (!ariaLabel) {
			return { blocker: 'no label, lu-form-field requires one (with hiddenLabel)' };
		}
		// The value keeps its own quotes.
		const value = ariaLabel.source.slice(ariaLabel.name.length);
		return { inputs: [`${ariaLabel.name === 'aria-label' ? 'label' : '[label]'}${value}`, 'hiddenLabel'], notes: [] };
	}

	if (ariaLabel) {
		return { blocker: 'aria-label next to a visible label' };
	}

	// Attributes filling the element, like the `translate` directive, count as a content.
	if (children.length === 0 && !extraAttributes.some((attribute) => /^\[?(translate\w*|innerHTML|innerText|textContent)\]?$/.test(attribute.name))) {
		return { blocker: 'no label, lu-form-field requires one (with hiddenLabel)' };
	}

	const isText = (nodes: TemplateNode[]) => nodes.every((child) => child instanceof compiler.TmplAstText || child instanceof compiler.TmplAstBoundText);
	// An attribute interpolation keeps the string conversion the text content had.
	const asText = (text: string) => (text.includes('"') || text.includes('<!--') ? null : `label="${collapseWhitespace(text.trim())}"`);

	if (!hasExtra && isText(children)) {
		const label = asText(source);
		if (label) {
			return { inputs: [label], notes: [] };
		}
	}

	// `<span class="pr-u-mask">Label</span>` is what `hiddenLabel` does.
	const [only] = children;
	if (!hasExtra && children.length === 1 && isInterestingNode(only) && only.name === 'span' && only.endSourceSpan && isText(only.children)) {
		const [maskClass, ...others] = getAttributes(template, only);
		const label = asText(template.slice(only.startSourceSpan.end.offset, only.endSourceSpan.start.offset));
		if (label && others.length === 0 && maskClass?.name === 'class' && maskClass.value.trim() === 'pr-u-mask' && only.children.length > 0) {
			return { inputs: [label, 'hiddenLabel'], notes: [] };
		}
	}

	let interactive: string | undefined;
	let hasElements = false;
	new HtmlAst(source).visitNodes((node) => {
		if (isInterestingNode(node)) {
			hasElements = true;
			if (interactiveElements.includes(node.name) || getClasses(node).includes(`${field}-label-helper`)) {
				interactive ??= getClasses(node).includes(`${field}-label-helper`) ? `.${field}-label-helper, use inlineMessage` : `${node.name} element in the label`;
			}
		}
	});

	if (interactive) {
		return { blocker: interactive };
	}

	let index = 1;
	while (names.has(`${field}Label${index}`) || template.includes(`${field}Label${index}`)) {
		index++;
	}
	const reference = `${field}Label${index}`;
	const spanAttributes = [...(extraClasses.length > 0 ? [`class="${extraClasses.join(' ')}"`] : []), ...extraAttributes.map((attribute) => attribute.source)].join(' ');

	return {
		inputs: [`[label]="${reference}"`],
		template: `<ng-template #${reference}>${hasExtra ? `<span ${spanAttributes}>${source}</span>` : source}</ng-template>`,
		reference,
		notes: hasExtra || hasElements ? ['label moved to an ng-template, check its layout'] : [],
	};
}

/** Style sheets of the component that override the deprecated fields. */
function getComponentStyles(path: string, content: string, tree: Tree): Array<{ file: string; fields: string[] }> {
	return [...content.matchAll(/['"`]([^'"`\n]+\.(?:scss|sass))['"`]/g)]
		.map(([, url]) => posix.join(posix.dirname(path), url))
		.filter((file) => tree.exists(file))
		.map((file) => ({ file: posix.basename(file), fields: findStyleOverrides(tree.readText(file)).flatMap((override) => override.fields) }))
		.filter((style) => style.fields.length > 0);
}

export function findStyleOverrides(styles: string): Array<{ line: number; fields: string[]; source: string }> {
	return styles.split('\n').flatMap((source, index) => {
		const fields = [...source.matchAll(deprecatedSelector)].map(([, field]) => field);
		return fields.length > 0 && !/^\s*(\/\/|@use|@forward|@import)/.test(source) ? [{ line: index + 1, fields, source: source.trim() }] : [];
	});
}

/** `.checkbox` or `.switch` element the input is a direct child of. */
function findWrapper(input: TmplAstElement, field: FieldKind, parents: Map<TemplateNode, TemplateNode | undefined>): TmplAstElement | null {
	const parent = parents.get(input);
	return parent && isInterestingNode(parent) && getClasses(parent).includes(field) ? parent : null;
}

function getLabelElement(wrapper: TmplAstElement, input: TmplAstElement, field: FieldKind): TmplAstElement | null {
	const compiler = currentSchematicContext.angularCompiler;
	const [first, label, ...others] = wrapper.children.filter((child: TemplateNode) => !(child instanceof compiler.TmplAstText && !child.value.trim()));
	return first === input && others.length === 0 && label && isInterestingNode(label) && ['span', 'label', 'div'].includes(label.name) && getClasses(label).includes(`${field}-label`) ? label : null;
}

function getAncestors(element: TmplAstElement, parents: Map<TemplateNode, TemplateNode | undefined>): TmplAstElement[] {
	const ancestors: TmplAstElement[] = [];
	for (let ancestor = parents.get(element); ancestor; ancestor = parents.get(ancestor)) {
		if (isInterestingNode(ancestor)) {
			ancestors.push(ancestor);
		}
	}
	return ancestors;
}

/** Template references and `@let` variables. */
function getDeclaredNames(source: string): string[] {
	const names = [...source.matchAll(/@let\s+([\w$]+)/g)].map(([, name]) => name);
	new HtmlAst(source).visitNodes((node) => {
		if (isInterestingNode(node)) {
			names.push(...node.references.map((reference) => reference.name));
		}
	});
	return names;
}

/** Interpolations only lose their line breaks: a string they hold may contain several spaces, and a template literal line breaks. */
function collapseWhitespace(text: string): string {
	return text
		.split(/(\{\{[\s\S]*?\}\})/)
		.map((part, index) => (index % 2 === 0 ? part.replace(/\s+/g, ' ') : part.includes('`') ? part : part.replace(/\s*\n\s*/g, ' ')))
		.join('');
}

function getClasses(element: TmplAstElement): string[] {
	return (
		element.attributes
			.find((attribute) => attribute.name === 'class')
			?.value.split(/\s+/)
			.filter(Boolean) ?? []
	);
}

function getSource(template: string, node: TmplAstElement): string {
	return template.slice(node.sourceSpan.start.offset, node.sourceSpan.end.offset);
}

/** Attributes read from the source: the AST splits two-way bindings and moves structural directives to a parent node. */
function getAttributes(template: string, element: TmplAstElement): RawAttribute[] {
	const tag = template
		.slice(element.startSourceSpan.start.offset, element.startSourceSpan.end.offset)
		.replace(/^<[^\s/>]+/, '')
		.replace(/\/?>$/, '');

	return [...tag.matchAll(/([^\s=]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'>]+))?/g)].map(([source, name, value = '']) => ({ name, value: value.replace(/^(["'])([\s\S]*)\1$/, '$2'), source }));
}

/** `{{ id }}` and `id` are the same expression. */
function normalize(expression: string): string {
	return expression.replace(/^\s*\{\{|\}\}\s*$/g, '').replace(/\s+/g, '');
}

function isUsed(id: string, content: string): boolean {
	// The whole id only: `terms` is not used by `termsLink`.
	const escaped = id.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	return new RegExp(`["'\`#\\s]${escaped}["'\`\\s]`).test(content);
}
