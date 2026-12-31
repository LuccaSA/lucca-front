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

export type SkeletonStatus = 'converted' | 'to review' | 'not converted';

export interface SkeletonReportEntry {
	file: string;
	line: number;
	status: SkeletonStatus;
	reasons: string[];
}

const textSymbol = 'SkeletonTextComponent';
const shapeSymbol = 'SkeletonShapeComponent';
const entrypoint = '@lucca-front/ng/skeleton';

const textWidth = '--components-skeleton-text-width';
const shapeDimension = /^--components-skeleton-shape-(width|height)$/;

/** Dimensions of the `mod-*` sizes: a size given to lu-skeleton-shape wins over a dimension set on its host. */
const shapeSizes: Record<string, string> = { XS: '0.5rem', S: '1rem', L: '2rem', XL: '3rem', XXL: '4rem' };

/** Deprecated text utilities, and the text style whose skeleton has the same height. `textM` and `textL` are the default one. */
const textUtilities: Record<string, string> = { textXS: 'bodyXS', textS: 'bodyS', textM: 'bodyM', textL: 'bodyM', textXL: 'h2', textXXL: 'h1' };

/** Utilities acting on the outside of the box: the host of the component takes them over. */
const layoutUtility = /^(pr-)?u-(margin[A-Za-z]*\d+|flexShrink[01]|flexGrow[01])$/;
/** A text skeleton already takes the full width. */
const fullWidthUtility = /^(pr-u-(width|inlineSize)100%|u-w100)$/;
const utility = /^([a-z]+-)?u-/;
const blockEndMargin = /^(pr-)?u-margin(Block|BlockEnd|Bottom)?\d+$/;
const layoutProperty = /^((min-|max-)?(inline-size|width)|margin(-[a-z-]+)?|flex(-grow|-shrink|-basis)?|align-self|justify-self|grid-(column|row|area)(-start|-end)?)$/;
const testAttribute = /^(data-(testid|test|cy|qa)[\w-]*|\[attr\.data-(testid|test|cy|qa)[\w-]*\])$/;

interface TemplateContext {
	/** Path of the file holding the template, as written in the report. */
	file: string;
	/** Content of that file, used to turn offsets into line numbers. */
	fileContent: string;
	/** Offset of the template inside that file. */
	offset: number;
	symbols: Set<string>;
	entries: SkeletonReportEntry[];
}

/** Attribute as written in the template. */
interface RawAttribute {
	name: string;
	value: string;
	source: string;
	/** Offset from the start of the tag. */
	index: number;
}

interface Skeleton {
	root: TmplAstElement;
	items: TmplAstElement[];
	/** Where the items may come from when the block has none. */
	hasOutlet: boolean;
	/** An element whose class binding may add `skeleton-item`: it would lose its styles with the root. */
	hasBoundItem: boolean;
}

/** `templates` holds the external templates already migrated, with the symbols each of them needs: several components can share one. */
export function migrateComponent(path: string, content: string, tree: Tree, entries: SkeletonReportEntry[], templates: Map<string, Set<string>>): string {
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
				const migrated = migrateTemplate(template.content, { file, fileContent: template.content, offset: 0, symbols: templateSymbols, entries });
				templates.set(file, templateSymbols);

				if (migrated !== template.content) {
					tree.overwrite(file, migrated);
				}
			}

			templates.get(file)!.forEach((symbol) => symbols.add(symbol));
		});

	const result = applyUpdates(
		content,
		extractNgTemplates(sourceFile).map((template) => ({
			position: template.offsetStart,
			oldContent: template.content,
			newContent: migrateTemplate(template.content, { file: path, fileContent: content, offset: template.offsetStart, symbols, entries }),
		})),
	);

	if (symbols.size === 0) {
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
		addNote(`${styles.join(', ')} overrides the skeleton, check that it still applies`);
	}

	if (/standalone\s*:\s*false/.test(content)) {
		addNote(`standalone: false, import ${[...symbols].join(', ')} in the NgModule`);
		return result;
	}

	if (hasOpaqueImports(sourceFile)) {
		addNote(`imports is not an array, add ${[...symbols].join(', ')} to it by hand`);
		return result;
	}

	if ((content.match(/@Component\s*\(/g) ?? []).length > 1) {
		addNote(`several components in ${path.replace(/^\//, '')}, import ${[...symbols].join(', ')} by hand`);
		return result;
	}

	// Imports are inserted one symbol at a time: every insertion shifts the offsets the next one relies on.
	tree.overwrite(path, result);

	symbols.forEach((symbol) => {
		const updatedSourceFile = createSourceFile(path, tree.readText(path), ScriptTarget.ESNext);
		const recorder = tree.beginUpdate(path);
		// An existing import may give the symbol another name: the component imports that one.
		const localName = getLocalName(updatedSourceFile, symbol);
		applyToUpdateRecorder(recorder, [insertTSImportIfNeeded(updatedSourceFile, path, symbol, entrypoint), ...insertAngularImportIfNeeded(updatedSourceFile, path, localName)]);
		tree.commitUpdate(recorder);
	});

	return tree.readText(path);
}

function migrateTemplate(template: string, context: TemplateContext): string {
	if (!template.includes('skeleton')) {
		return template;
	}

	return updateContent(template, (updates) => {
		const parents = new Map<TemplateNode, TemplateNode | undefined>();
		const skeletons = new Map<TmplAstElement, Skeleton>();

		new HtmlAst(template).visitNodes((node, parent) => {
			// Parents are visited first: the whole ancestor chain is known when an item is reached.
			parents.set(node, parent);

			const ancestors = getAncestors(node, parents);

			if (isOutlet(template, node)) {
				ancestors.filter((ancestor) => skeletons.has(ancestor)).forEach((ancestor) => (skeletons.get(ancestor)!.hasOutlet = true));
			}

			if (!isInterestingNode(node)) {
				return;
			}

			if (isSkeleton(template, node)) {
				skeletons.set(node, { root: node, items: [], hasOutlet: false, hasBoundItem: false });
			} else if (getAttributes(template, node).some(isItemBinding)) {
				ancestors.filter((ancestor) => skeletons.has(ancestor)).forEach((ancestor) => (skeletons.get(ancestor)!.hasBoundItem = true));
			} else if (getClasses(node).includes('skeleton-item')) {
				const root = ancestors.find((ancestor) => skeletons.has(ancestor));

				if (root) {
					skeletons.get(root)!.items.push(node);
				} else {
					context.entries.push({ ...locate(node, context), status: 'not converted', reasons: ['.skeleton-item without a .skeleton around it in this template'] });
				}
			}
		});

		skeletons.forEach((skeleton) => {
			const customized = skeleton.items.flatMap((item) => getAncestors(item, parents)).find((ancestor) => getAttributes(template, ancestor).some(({ source }) => source.includes('--components-skeleton-')));
			// Every .skeleton declares its own palette: an outer dark one does not make it dark.
			const isDark = getClasses(skeleton.root).includes('mod-dark');
			const migration = migrateSkeleton(template, skeleton, isDark, customized, context);

			if ('blockers' in migration) {
				context.entries.push({ ...locate(skeleton.root, context), status: 'not converted', reasons: migration.blockers });
				return;
			}

			context.entries.push({ ...locate(skeleton.root, context), status: 'converted', reasons: [] });
			migration.symbols.forEach((symbol) => context.symbols.add(symbol));
			updates.push(...migration.updates);
		});
	});
}

type SkeletonMigration = { blockers: string[] } | { updates: FileUpdate[]; symbols: string[] };

/** A block is converted as a whole: the remaining items would need the classes of the root, which would then apply twice to the components. */
function migrateSkeleton(template: string, { root, items, hasOutlet, hasBoundItem }: Skeleton, isDark: boolean, customized: TmplAstElement | undefined, context: TemplateContext): SkeletonMigration {
	const blockers: string[] = [];

	// The new attributes hold double quotes.
	if (/["']/.test(context.fileContent.charAt(context.offset - 1))) {
		blockers.push('inline template between quotes, use backticks');
	}

	// Without a static `is-loading`, the same markup also displays the loaded content.
	if (!getClasses(root).includes('is-loading') || !getClasses(root).includes('skeleton') || getAttributes(template, root).some(isLoadingBinding)) {
		blockers.push('the loading state is dynamic');
	}

	if (hasOutlet) {
		blockers.push('holds a template outlet or projected content, which may contain .skeleton-item');
	}

	if (hasBoundItem) {
		blockers.push('a class binding may add .skeleton-item inside');
	}

	// The components declare these variables themselves: they no longer inherit them.
	if (customized) {
		blockers.push(`--components-skeleton-* set on ${customized.name}, the components would not inherit it`);
	}

	if (items.length === 0) {
		blockers.push('no .skeleton-item inside');
	}

	const migrations = items.map((item) => migrateItem(template, item, isDark));
	migrations.forEach((migration) => 'blockers' in migration && blockers.push(...migration.blockers));

	if (blockers.length > 0) {
		return { blockers: [...new Set(blockers)] };
	}

	const updates: FileUpdate[] = [getRootUpdate(template, root)];
	const symbols: string[] = [];

	migrations.forEach((migration, index) => {
		if ('content' in migration) {
			symbols.push(migration.symbol);
			updates.push({ position: items[index].sourceSpan.start.offset, oldContent: getSource(template, items[index]), newContent: migration.content });
		}
	});

	return { updates, symbols };
}

/** Other components may rely on `is-loading` or `mod-dark`: they only go when the root has nothing but utilities left. */
function getRootUpdate(template: string, root: TmplAstElement): FileUpdate {
	const others = getClasses(root).filter((cls) => !['skeleton', 'is-loading', 'mod-dark'].includes(cls));
	const kept = others.every((cls) => utility.test(cls)) ? others : getClasses(root).filter((cls) => cls !== 'skeleton');
	const attribute = getAttributes(template, root).find(({ name }) => name === 'class')!;
	const position = root.startSourceSpan.start.offset + attribute.index;

	if (kept.length > 0) {
		return { position, oldContent: attribute.source, newContent: `class="${kept.join(' ')}"` };
	}

	const start = template.slice(0, position).trimEnd().length;
	return { position: start, oldContent: template.slice(start, position + attribute.source.length), newContent: '' };
}

type ItemMigration = { blockers: string[] } | { content: string; symbol: string };

function migrateItem(template: string, item: TmplAstElement, isDark: boolean): ItemMigration {
	const classes = getClasses(item).filter((cls) => cls !== 'skeleton-item');
	const shape = classes.find((cls) => cls === 'mod-square' || cls === 'mod-circle')?.replace('mod-', '');
	const blockers: string[] = [];
	const inputs: string[] = [];
	const hostClasses: string[] = [];
	const hostStyles: string[] = [];
	const hostAttributes: string[] = [];
	/** Custom shape dimensions, with their static value when there is one. */
	const dimensions: Record<string, string | null> = {};
	let textStyle: string | undefined;
	let size: string | undefined;
	let align: string | undefined;
	let dark = isDark;

	if (/^h[1-6]$/.test(item.name) || item.name === 'p') {
		// Their own margin comes from the base styles, the host of the component has none.
		if (!classes.some((cls) => blockEndMargin.test(cls))) {
			blockers.push(`${item.name}.skeleton-item, its margin would be lost`);
		}
		textStyle = item.name === 'p' ? undefined : item.name;
	} else if (!['span', 'div'].includes(item.name)) {
		blockers.push(`${item.name} element as .skeleton-item`);
	}

	const compiler = currentSchematicContext.angularCompiler;
	if (item.children.some((child: TemplateNode) => !(child instanceof compiler.TmplAstText && !child.value.trim()))) {
		blockers.push('content in .skeleton-item');
	}

	for (const cls of classes) {
		const name = cls.replace(/^(pr-)?u-/, '');

		if (/^mod-(square|circle)$/.test(cls)) {
			continue;
		} else if (cls === 'mod-dark') {
			dark = true;
		} else if (/^mod-(XS|S|M|L|XL|XXL)$/.test(cls)) {
			// Sizes have no effect on a text line, and `mod-M` does not exist.
			size = cls === 'mod-M' ? size : cls.slice('mod-'.length);
		} else if (cls === 'mod-alignRight') {
			align = 'end';
		} else if (cls === 'mod-alignCenter') {
			align = 'center';
		} else if (utility.test(cls) && (name in textUtilities || /^(body(XS|S|M)|h[1-6])$/.test(name))) {
			// Text styles have no effect on a shape.
			const style = textUtilities[name] ?? name;
			if (textStyle && textStyle !== style) {
				blockers.push(`several text styles on .skeleton-item`);
			}
			textStyle = style;
		} else if (layoutUtility.test(cls)) {
			hostClasses.push(cls);
		} else if (!(fullWidthUtility.test(cls) && !shape)) {
			blockers.push(`class ${cls} on .skeleton-item`);
		}
	}

	const addStyle = (property: string, value: string, source: string) => {
		const dimension = property.match(shapeDimension)?.[1] ?? (/^(width|inline-size)$/.test(property) ? 'width' : /^(height|block-size)$/.test(property) ? 'height' : undefined);

		if (property === textWidth) {
			if (!shape) {
				inputs.push(`width="${value}"`);
			}
		} else if (shapeDimension.test(property) && !shape) {
			// No effect on a text line.
		} else if (shape && dimension) {
			dimensions[dimension] = value;
		} else if (layoutProperty.test(property)) {
			hostStyles.push(`${property}: ${value}`);
		} else {
			blockers.push(`style ${source} on .skeleton-item`);
		}
	};

	for (const { name, value, source } of getAttributes(template, item)) {
		const literal = value.match(/^\s*'([^'"]*)'\s*$/)?.[1];
		const binding = name.match(/^\[style\.([\w-]+)(?:\.([\w%]+))?\]$/);

		if (name === 'class' || name === 'aria-hidden' || name === 'inert' || name === 'translate') {
			// The components are inert and have no text.
		} else if (name === 'style' || ((name === '[style]' || name === '[attr.style]') && literal !== undefined)) {
			for (const declaration of (name === 'style' ? value : literal!).split(';').filter((part) => part.trim())) {
				const separator = declaration.indexOf(':');
				if (separator < 0 || declaration.includes('{{')) {
					blockers.push(`style ${declaration.trim()} on .skeleton-item`);
				} else {
					addStyle(declaration.slice(0, separator).trim(), declaration.slice(separator + 1).trim(), declaration.trim());
				}
			}
		} else if (binding) {
			const [, property, unit = ''] = binding;

			if (literal !== undefined || /^\s*[\d.]+\s*$/.test(value)) {
				addStyle(property, `${(literal ?? value).trim()}${unit}`, source);
			} else if (property === textWidth && !shape) {
				// The unit is added to a string: quotes are those the attribute does not use.
				const quote = source.endsWith("'") ? '"' : "'";
				const operand = /^[\w$.()]+$/.test(value) ? value : `(${value})`;
				inputs.push(`[width]=${source.slice(-1)}${unit ? `${operand} + ${quote}${unit}${quote}` : value}${source.slice(-1)}`);
			} else if (shape && shapeDimension.test(property) && unit && unit !== '%') {
				dimensions[property.match(shapeDimension)![1]] = null;
				hostAttributes.push(source);
			} else {
				blockers.push(`${name} on .skeleton-item`);
			}
		} else if (name.startsWith('*') || testAttribute.test(name)) {
			hostAttributes.push(source);
		} else {
			blockers.push(`${name} on .skeleton-item`);
		}
	}

	if (blockers.length > 0) {
		return { blockers };
	}

	if (shape) {
		inputs.unshift(...(shape === 'square' ? [] : [`shape="${shape}"`]));
		const isCustom = Object.keys(dimensions).length > 0;

		if (isCustom) {
			const { width, height } = { width: size && shapeSizes[size], height: size && shapeSizes[size], ...dimensions };

			// A percentage is resolved against the host, which has no width of its own in a flex container.
			if (width?.endsWith('%')) {
				hostClasses.push('pr-u-displayBlock');
				hostStyles.push(`inline-size: ${width}`, '--components-skeleton-shape-width: 100%');
			} else if (width) {
				hostStyles.push(`--components-skeleton-shape-width: ${width}`);
			}

			if (height?.endsWith('%')) {
				return { blockers: ['height in % on .skeleton-item'] };
			} else if (height) {
				hostStyles.push(`--components-skeleton-shape-height: ${height}`);
			}
		} else if (size) {
			inputs.push(`size="${size}"`);
		}

		// The host is inline: its block margins would be ignored.
		if ([...hostClasses, ...hostStyles].some((declaration) => declaration.includes('margin')) && !hostClasses.includes('pr-u-displayBlock')) {
			hostClasses.push('pr-u-displayBlock');
		}
	} else {
		if (textStyle && textStyle !== 'bodyM') {
			inputs.unshift(`textStyle="${textStyle}"`);
		}
		if (align) {
			inputs.push(`align="${align}"`);
		}
	}

	if (dark) {
		inputs.push('dark');
	}

	const name = shape ? 'lu-skeleton-shape' : 'lu-skeleton-text';
	const attributes = [
		...hostAttributes.filter((attribute) => attribute.startsWith('*')),
		...(hostClasses.length > 0 ? [`class="${hostClasses.join(' ')}"`] : []),
		...(hostStyles.length > 0 ? [`style="${hostStyles.join('; ')}"`] : []),
		...inputs,
		...hostAttributes.filter((attribute) => !attribute.startsWith('*')),
	];

	return { content: `<${[name, ...attributes].join(' ')} />`, symbol: shape ? shapeSymbol : textSymbol };
}

/** Style sheets of the component, inline `styles` included, that target the skeleton classes. */
function getOverridingStyles(path: string, sourceFile: SourceFile, tree: Tree): string[] {
	const files = [...sourceFile.getFullText().matchAll(/['"`]([^'"`\n]+\.(?:scss|sass))['"`]/g)]
		.map(([, url]) => posix.join(posix.dirname(path), url))
		.filter((file) => tree.exists(file) && findStyleOverrides(tree.readText(file)).length > 0)
		.map((file) => posix.basename(file));
	const inline = getComponentProperties(sourceFile, 'styles').some((styles) => findStyleOverrides(styles.getText(sourceFile)).length > 0);

	return inline ? [...files, 'styles'] : files;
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

/** `imports: SHARED_IMPORTS` cannot be completed: the new components would be out of the compilation scope. */
function hasOpaqueImports(sourceFile: SourceFile): boolean {
	return getComponentProperties(sourceFile, 'imports').some((imports) => !isArrayLiteralExpression(imports));
}

function getLocalName(sourceFile: SourceFile, symbol: string): string {
	const specifier = sourceFile.statements
		.filter(isImportDeclaration)
		.filter((declaration) => isStringLiteralLike(declaration.moduleSpecifier) && declaration.moduleSpecifier.text === entrypoint)
		.flatMap((declaration) => (declaration.importClause?.namedBindings && isNamedImports(declaration.importClause.namedBindings) ? declaration.importClause.namedBindings.elements : []))
		.find((element) => (element.propertyName ?? element.name).text === symbol);

	return specifier?.name.text ?? symbol;
}

export function findStyleOverrides(styles: string): Array<{ line: number; source: string }> {
	return styles
		.split('\n')
		.flatMap((source, index) => (/\.skeleton(-item)?(?![\w-])|--components-skeleton-/.test(source) && !/^\s*(\/\/|@use|@forward|@import)/.test(source) ? [{ line: index + 1, source: source.trim() }] : []));
}

function isSkeleton(template: string, element: TmplAstElement): boolean {
	return getClasses(element).includes('skeleton') || getAttributes(template, element).some(({ name, value }) => name === '[class.skeleton]' || (/^\[(class|ngClass)\]$/.test(name) && /['"`\s]skeleton['"`\s]/.test(value)));
}

/** What a whole-class binding holds is unknown: it may remove `is-loading` or add `mod-dark`. */
function isLoadingBinding({ name, value }: RawAttribute): boolean {
	return /^\[class\.(skeleton|is-loading|mod-dark)\]$/.test(name) || /^\[(class|ngClass|attr\.class)\]$/.test(name) || (name === 'class' && value.includes('{{'));
}

function isItemBinding({ name, value }: RawAttribute): boolean {
	return name === '[class.skeleton-item]' || ((/^\[(class|ngClass|attr\.class)\]$/.test(name) || (name === 'class' && value.includes('{{'))) && value.includes('skeleton-item'));
}

function isOutlet(template: string, node: TemplateNode): boolean {
	const compiler = currentSchematicContext.angularCompiler;

	return (
		node instanceof compiler.TmplAstContent ||
		(node instanceof compiler.TmplAstTemplate && [...node.templateAttrs, ...node.inputs].some((attribute) => attribute.name === 'ngTemplateOutlet')) ||
		(isInterestingNode(node) && getAttributes(template, node).some(({ name }) => name === '[ngTemplateOutlet]'))
	);
}

function locate(element: TmplAstElement, context: TemplateContext): Pick<SkeletonReportEntry, 'file' | 'line'> {
	const start = context.offset + element.startSourceSpan.start.offset;
	return { file: context.file.replace(/^\//, ''), line: context.fileContent.slice(0, start).split('\n').length };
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

function getSource(template: string, node: TmplAstElement): string {
	return template.slice(node.sourceSpan.start.offset, node.sourceSpan.end.offset);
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
