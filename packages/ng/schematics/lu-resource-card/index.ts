import type { Rule } from '@angular-devkit/schematics';
import { applyUpdates, currentSchematicContext, SchematicContextOpts } from '../lib';
import { analyzeComponent, CardInfo, CardReportEntry, ComponentInfo, findTypeUsages, lineOf, migrateTemplate, resolveWrappers, updateComponentImports } from './migration';

// Nx need to see "@angular-devkit/schematics" in order to run this migration correctly (see https://github.com/nrwl/nx/blob/d9fed4b832bf01d1b9a44ae9e486a5e5cd2d2253/packages/nx/src/command-line/migrate/migrate.ts#L1729-L1738)
// eslint-disable-next-line @typescript-eslint/no-require-imports
require('@angular-devkit/schematics');

export const REPORT_PATH = 'lu-resource-card-migration-report.md';

const styleMatch = /--components-resourceCard[\w-]*|\.resourceCard[\w-]*/;
const testMatch = /lu-resource-card[\w-]*|resourceCard[\w-]*/;
const isTestFile = (path: string) => /\.(e2e-)?spec\.ts$|(^|\/)e2e\//.test(path);
/** A class or a style set on the card itself: often an override of the ResourceCard styles. */
const classOrStyle = /\s\[?(class|style|ngClass|ngStyle)\]?[\s=>]|\s\[(class|style)\./;

interface FileMatch {
	file: string;
	line: number;
	match: string;
}

export default (options?: SchematicContextOpts): Rule => {
	return async (tree, context) => {
		await currentSchematicContext.init(context, options);

		const components: ComponentInfo[] = [];
		const styles: FileMatch[] = [];
		const tests: FileMatch[] = [];
		const types: FileMatch[] = [];

		// First pass: every component is analyzed before any is written, a wrapper may hold the cards of another component.
		tree.visit((path, entry) => {
			if (path.includes('node_modules') || !entry) {
				return;
			}
			const file = path.replace(/^\//, '');
			const content = entry.content.toString();

			if (/\.(s?css|sass|less)$/.test(path)) {
				styles.push(...matchLines(file, content, styleMatch));
			} else if (path.endsWith('.ts') && !path.endsWith('.d.ts')) {
				if (isTestFile(path)) {
					tests.push(...matchLines(file, content, testMatch));
				}
				const component = analyzeComponent(path, content, tree);
				if (component) {
					components.push(component);
				}
				types.push(...findTypeUsages(path, content).map(({ line, symbol }) => ({ file, line, match: symbol })));
			}
		});

		resolveWrappers(components);

		const entries: CardReportEntry[] = [];
		components.forEach((component) => entries.push(...migrateComponent(tree, component)));

		if (entries.length === 0) {
			context.logger.info('No lu-resource-card found in the templates.');
			return;
		}

		const report = buildReport(entries, styles, tests, types);
		if (tree.exists(REPORT_PATH)) {
			tree.overwrite(REPORT_PATH, report);
		} else {
			tree.create(REPORT_PATH, report);
		}

		context.logger.info(buildSummary(entries));
	};
};

/** Second pass: rewrites the templates and the imports of a component, and returns its report entries. */
function migrateComponent(tree: Parameters<Rule>[0], component: ComponentInfo): CardReportEntry[] {
	const entries: CardReportEntry[] = [];
	let content = component.content;
	let usesCard = false;
	let usesCardWrapper = false;
	let keepsResourceCard = false;
	let movedBubbleIcon = false;
	const migratedTemplates: string[] = [];
	const inlineUpdates = [];

	for (const template of component.templates) {
		if (template.cards.length === 0 && template.wrappers.length === 0) {
			migratedTemplates.push(template.content);
			continue;
		}
		const migration = migrateTemplate(template);
		migratedTemplates.push(migration.content);
		usesCard ||= migration.usesCard;
		usesCardWrapper ||= migration.usesCardWrapper;
		keepsResourceCard ||= migration.keepsResourceCard;
		movedBubbleIcon ||= migration.movedBubbleIcon;

		if (template.inline) {
			inlineUpdates.push({ position: template.offset, oldContent: template.content, newContent: migration.content });
		} else if (migration.content !== template.content) {
			tree.overwrite(template.filePath, migration.content);
		}

		const file = template.filePath.replace(/^\//, '');
		template.cards.forEach((card) => entries.push(cardEntry(card)));
		template.wrappers
			.filter((wrapper) => wrapper.unknown && !wrapper.draggable)
			.forEach((wrapper) => entries.push({ file, line: lineOf(template.fileContent, template.offset + wrapper.element.startSourceSpan.start.offset), result: 'not converted', reason: 'wrapper content unknown' }));
	}

	if (!usesCard && !usesCardWrapper) {
		return entries;
	}

	content = applyUpdates(content, inlineUpdates);
	const needed = [...(usesCard ? ['CardComponent'] : []), ...(usesCardWrapper ? ['CardWrapperComponent'] : []), ...(usesCard ? ['CardActionDirective'] : [])];

	if (!component.standalone) {
		// A component declared in an NgModule cannot have `imports`: its module has to import the Card classes.
		const reason = `standalone: false, import ${needed.join(', ')} in the NgModule`;
		const converted = entries.filter((entry) => entry.result !== 'not converted');
		converted.forEach((entry) => {
			entry.result = 'converted, check display';
			entry.reason = [entry.reason, reason].filter(Boolean).join('; ');
		});
		if (converted.length === 0) {
			// Only a wrapper is converted, its cards come from other components: the row of the wrapper carries the reason.
			const template = component.templates.find((candidate) => candidate.wrappers.some((wrapper) => wrapper.converted));
			const wrapper = template?.wrappers.find((candidate) => candidate.converted);
			if (template && wrapper) {
				entries.push({ file: template.filePath.replace(/^\//, ''), line: lineOf(template.fileContent, template.offset + wrapper.element.startSourceSpan.start.offset), result: 'converted, check display', reason });
			}
		}
	} else {
		const removeBubbleIcon = movedBubbleIcon && !migratedTemplates.some((template) => template.includes('<lu-bubble-icon'));
		content = updateComponentImports(component.path, content, needed, keepsResourceCard, removeBubbleIcon);
	}

	if (content !== component.content) {
		tree.overwrite(component.path, content);
	}

	return entries;
}

function cardEntry(card: CardInfo): CardReportEntry {
	const start = card.element.startSourceSpan;
	const file = card.template.filePath.replace(/^\//, '');
	const line = lineOf(card.template.fileContent, card.template.offset + start.start.offset);

	if (card.blockers.length > 0) {
		return { file, line, result: 'not converted', reason: card.blockers.join('; ') };
	}
	if (card.keptBy) {
		const wrapper = card.keptBy.template;
		const wrapperLine = lineOf(wrapper.fileContent, wrapper.offset + card.keptBy.element.startSourceSpan.start.offset);
		return { file, line, result: 'not converted', reason: `wrapper kept: ${wrapper.filePath.replace(/^\//, '')}:${wrapperLine}` };
	}

	const checks = [
		...(classOrStyle.test(card.template.content.slice(start.start.offset, start.end.offset)) ? ['class or style on the card'] : []),
	];
	return { file, line, result: checks.length ? 'converted, check display' : 'converted', reason: checks.join('; ') };
}

function matchLines(file: string, content: string, pattern: RegExp): FileMatch[] {
	return content.split('\n').flatMap((text, index) => {
		const match = pattern.exec(text);
		return match ? [{ file, line: index + 1, match: match[0] }] : [];
	});
}

const byPosition = <T extends { file: string; line: number }>(a: T, b: T) => a.file.localeCompare(b.file) || a.line - b.line;

function table(header: string[], rows: string[][]): string[] {
	const line = (cells: string[]) => `|${cells.map((cell) => (cell ? ` ${cell} ` : ' ')).join('|')}|`;
	return [line(header), `|${header.map(() => '---|').join('')}`, ...rows.map(line)];
}

function buildReport(entries: CardReportEntry[], styles: FileMatch[], tests: FileMatch[], types: FileMatch[]): string {
	const sections: string[][] = [
		[
			'## Cards',
			'',
			...table(
				['File:line', 'Result', 'Reason'],
				[...entries].sort(byPosition).map((entry) => [`${entry.file}:${entry.line}`, entry.result, entry.reason]),
			),
		],
	];

	if (styles.length) {
		sections.push(['## Styles to check', '', 'These overrides no longer apply to the converted cards.', '', ...table(['File:line', 'Selector or variable'], [...styles].sort(byPosition).map((match) => [`${match.file}:${match.line}`, match.match]))]);
	}
	if (tests.length) {
		sections.push(['## Tests to check', '', 'These selectors no longer find the converted cards.', '', ...table(['File:line', 'Match'], [...tests].sort(byPosition).map((match) => [`${match.file}:${match.line}`, match.match]))]);
	}
	if (types.length) {
		sections.push([
			'## Types left as is',
			'',
			"`ResourceCardHeadingLevel` holds strings (`'1'`…`'6'`), `CardHeadingLevel` numbers: replace them by hand.",
			'',
			...table(['File:line', 'Symbol'], [...types].sort(byPosition).map((match) => [`${match.file}:${match.line}`, match.match])),
		]);
	}

	return [
		'# ResourceCard migration report',
		'',
		'Generated by `ng g @lucca-front/ng:lu-resource-card`. Review the `converted, check display` and `not converted` rows, and the files listed below, then delete this file.',
		'Line numbers refer to the files before the migration: they shift where imports were added.',
		'',
		sections.map((section) => section.join('\n')).join('\n\n'),
		'',
	].join('\n');
}

function buildSummary(entries: CardReportEntry[]): string {
	const count = (result: string) => entries.filter((entry) => entry.result === result).length;
	return [
		`ResourceCard migration: ${count('converted') + count('converted, check display')} converted (${count('converted, check display')} to check), ${count('not converted')} not converted.`,
		`See ${REPORT_PATH}.`,
	].join('\n');
}
