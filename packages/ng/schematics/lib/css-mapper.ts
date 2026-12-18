import { Tree } from '@angular-devkit/schematics';
import type { ValueParser } from 'postcss-value-parser';
import { createSourceFile, forEachChild, isStringLiteral, ScriptTarget } from 'typescript';
import { createVisitor, extractNgTemplates } from './angular-template';
import { applyUpdates, FileUpdate, updateContent } from './file-update';
import { HtmlAst, HtmlAstVisitor, updateCssClassNames } from './html-ast';
import { currentSchematicContext } from './lf-schematic-context';
import { expand } from './schematic.utils';
import { isIgnoredPath, migrateFile } from './schematics';
import { PostCssLib, PostCssScssLib, PostCssSelectorParserLib, updateCSSClassNamesInRules, updateCSSVariableNames, updateMixinNames, updateRgbaToTransparentize } from './scss-ast';
import { replaceStringLiterals } from './typescript-ast';

interface Mappings {
	classes: Record<string, string>;
	variables: Record<string, string>;
	mixins: Record<string, string>;
	rgbaVariables?: Record<string, string>;
}

export class CssMapper {
	private mappings: Mappings = {
		classes: expand(this.rawMappings.classes, this.mappingProps),
		variables: expand(this.rawMappings.variables, this.mappingProps),
		mixins: expand(this.rawMappings.mixins, this.mappingProps),
		rgbaVariables: this.rawMappings.rgbaVariables ? expand(this.rawMappings.rgbaVariables, this.mappingProps) : undefined,
	};
	private classesToUpdate = new Set(Object.keys(this.mappings.classes));
	private varsToUpdate = new Set(Object.keys(this.mappings.variables));

	constructor(
		private tree: Tree,
		private rawMappings: Mappings,
		private mappingProps?: Record<string, Record<string, string>>
	) {
	}

	async run() {
		const postCssScss = await import('../lib/local-deps/postcss-scss.js');
		const { postcssValueParser } = await import('../lib/local-deps/postcss-value-parser.js');
		const { postcssSelectorParser } = await import('../lib/local-deps/postcss-selector-parser.js');
		const { postCss } = await import('../lib/local-deps/postcss.js');
		this.tree.visit((path, entry) => {
			if (isIgnoredPath(path, this.tree) || !entry) {
				return;
			}
			if (path.endsWith('.scss')) {
				migrateFile(path, entry, this.tree, (content) => this.migrateScssFile(content, postCssScss, postcssValueParser, postcssSelectorParser, postCss));
			}
			if (path.endsWith('.html')) {
				migrateFile(path, entry, this.tree, (content) => this.migrateHTMLFile(content));
			}
			if ( path.endsWith('.ts') && !path.endsWith('.d.ts')) {
				migrateFile(path, entry, this.tree, (content) => this.migrateTsFile(path, content));
			}
		});
	}

	private migrateScssFile(content: string, postCssScss: PostCssScssLib, postcssValueParser: ValueParser, postcssSelectorParser: PostCssSelectorParserLib, postCss: PostCssLib): string {
		const root = postCssScss.parse(content);

		updateMixinNames(root, this.mappings.mixins);
		updateCSSVariableNames(root, this.mappings.variables, postcssValueParser);
		updateCSSClassNamesInRules(root, this.mappings.classes, postcssSelectorParser);

		if (this.mappings.rgbaVariables && Object.keys(this.mappings.rgbaVariables).length) {
			updateRgbaToTransparentize(root, this.mappings.rgbaVariables, postcssValueParser, postCss);
		}

		return root.toResult({ syntax: { stringify: postCssScss.stringify } }).css;
	}

	private migrateHTMLFile(content: string): string {
		content = updateCssClassNames(content, this.mappings.classes);

		return updateContent(content, (updates) => {
			const htmlAst = new HtmlAst(content);
			htmlAst.visitElements(/.*/, (elem) => {
				const elAst = new HtmlAstVisitor(elem);
				elAst.visitBoundAttribute(/.*/, (attr) => {
					if (attr.valueSpan && attr.value instanceof currentSchematicContext.angularCompiler.ASTWithSource) {
						const attrValue = attr.value.source || '';
						const sourcefile = createSourceFile('', attrValue, ScriptTarget.ESNext);

						updates.push(
							...replaceStringLiterals(sourcefile, this.mappings.classes).map((update) => ({
								...update,
								position: (attr.valueSpan?.start.offset ?? 0) + update.position
							}))
						);
					}
				});
				elem.attributes.forEach((attr) => {
					if (attr.name === 'class' && attr.valueSpan) {
						updates.push({
							position: attr.valueSpan.start.offset,
							oldContent: attr.value,
							newContent: this.updateCssText(attr.value)
						});
					}
				});
			});
		});
	}

	private migrateTsFile(fileName: string, content: string): string {
		const sourcefile = createSourceFile(fileName, content, ScriptTarget.ESNext);
		const templates = extractNgTemplates(sourcefile);

		const updates: FileUpdate[] = templates.map((tpl) => ({
			position: tpl.offsetStart,
			oldContent: tpl.content,
			newContent: updateCssClassNames(tpl.content, this.mappings.classes)
		}));

		forEachChild(
			sourcefile,
			createVisitor(isStringLiteral, (node) => {
				const newText = this.updateCssText(node.text);
				if (newText !== node.text) {
					const position = node.pos + node.getLeadingTriviaWidth(sourcefile) /* Spaces before the single/double quote */ + 1; /* Single or double quote before the string content */
					updates.push({
						position,
						oldContent: node.text,
						newContent: newText
					});
				}
			})
		);

		return applyUpdates(content, updates);
	}

	private updateCssText(text: string): string {
		const withoutClass = text.replace('class.', '');
		const withoutStyle = text.replace('style.', '');
		if (this.classesToUpdate.has(text)) {
			return this.mappings.classes[text];
		}
		if (this.classesToUpdate.has(withoutClass)) {
			return 'class.' + this.mappings.classes[withoutClass];
		}
		if (this.varsToUpdate.has(text)) {
			return this.mappings.variables[text] || text;
		}
		if (this.varsToUpdate.has(withoutStyle)) {
			return 'style.' + this.mappings.variables[withoutStyle] || text;
		}
		const splitWithSpace = text.split(' ');
		if (splitWithSpace.length > 1) {
			return splitWithSpace.map((entry) => this.updateCssText(entry)).join(' ');
		}
		return text;
	}
}
