#!/usr/bin/env node
// Lists what a PR changes in the public surface that apps rely on (DOM, CSS, Angular API), with the terms to search for in apps.
// Compares the base tree (merge-base) with the head tree, so a class or an input that disappears is caught even when its diff is scattered.
// Usage: node .claude/skills/qa-luccasa-breaking-check/scripts/extract-surface.mjs [<pr-number>] [--base origin/<branch>] [--json]
// Without a PR number: the current branch (committed changes only) against --base, or the open PR's base, or origin/master.

import { execFileSync } from 'node:child_process';
import { basename, dirname } from 'node:path';

// Every git path below is relative to the repository root, whatever the directory the script runs from.
const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const run = (cmd, args) =>
	execFileSync(cmd, args, { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const git = (...a) => run('git', a);
const lines = (s) => (s ? s.split('\n') : []);

const args = process.argv.slice(2);
const json = args.includes('--json');
const baseArg = args.includes('--base') ? args[args.indexOf('--base') + 1] : null;
const prArg = args.find((a, i) => /^\d+$/.test(a) && args[i - 1] !== '--base');

// ---------------------------------------------------------------------------
// Revisions
// ---------------------------------------------------------------------------

let head;
let base;
let label;
if (prArg) {
	const pr = JSON.parse(run('gh', ['pr', 'view', prArg, '--json', 'baseRefName,headRefOid,title']));
	git('fetch', '-q', 'origin', `pull/${prArg}/head`, pr.baseRefName);
	head = pr.headRefOid;
	base = baseArg ?? `origin/${pr.baseRefName}`;
	label = `#${prArg} ${pr.title}`;
} else {
	head = 'HEAD';
	base = baseArg ?? detectBase();
	label = git('branch', '--show-current') || git('rev-parse', '--short', 'HEAD');
}
const mergeBase = git('merge-base', base, head);

function detectBase() {
	try {
		const prBase = run('gh', ['pr', 'view', '--json', 'baseRefName', '--jq', '.baseRefName']);
		if (prBase) return `origin/${prBase}`;
	} catch {
		// No PR for this branch: fall back to master
	}
	return 'origin/master';
}

const changed = lines(git('diff', '--name-only', '--no-renames', mergeBase, head));
const isLib = (p) => /^packages\/(ng|prisme|scss)\//.test(p) && !/\.(spec|stories)\.ts$/.test(p) && !p.includes('/schematics/');

// Reads many files of one revision in a single git process.
function readFiles(rev, paths) {
	const out = new Map();
	if (!paths.length) return out;
	const input = paths.map((p) => `${rev}:${p}`).join('\n') + '\n';
	const raw = execFileSync('git', ['cat-file', '--batch'], { cwd: root, input, maxBuffer: 512 * 1024 * 1024 });
	let offset = 0;
	for (const p of paths) {
		const headerEnd = raw.indexOf(0x0a, offset);
		const header = raw.subarray(offset, headerEnd).toString();
		offset = headerEnd + 1;
		if (header.endsWith('missing')) continue;
		const size = Number(header.split(' ')[2]);
		out.set(p, raw.subarray(offset, offset + size).toString('utf8'));
		offset += size + 1;
	}
	return out;
}

const listFiles = (rev, ...pathspecs) => lines(git('ls-tree', '-r', '--name-only', rev, '--', ...pathspecs));

const signals = [];
const add = (kind, subject, detail, file, search) => signals.push({ kind, subject, detail, file, search: [...new Set(search)] });

// ---------------------------------------------------------------------------
// 1. CSS: classes and custom properties removed from the whole stylesheet set
// ---------------------------------------------------------------------------

const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
// A class token is a dot not preceded by an identifier char (rules out `states.hover`, `math.div`, `1.5rem`).
const CLASS_RE = /(?<![\w$@-])\.(-?[a-zA-Z_][\w-]*)/g;
const VAR_DECL_RE = /(--[a-zA-Z][\w-]*)\s*:/g;
const NOT_CLASSES = new Set(['scss', 'css', 'svg', 'png', 'woff', 'woff2', 'ttf', 'eot', 'mjs', 'js', 'ts', 'html']);

function cssSurface(rev, scssFiles) {
	const classes = new Map(); // class -> first file
	const vars = new Map();
	for (const [file, content] of readFiles(rev, scssFiles)) {
		// Strings are not selectors; an interpolation (`.pr-u-#{$name}Reset`) leaves a fragment, not a class name.
		const css = stripComments(content)
			.replace(/#\{[^}]*\}/g, '§')
			.replace(/(['"])(?:\\.|(?!\1).)*\1/g, '""');
		for (const m of css.matchAll(CLASS_RE)) {
			const c = m[1];
			const fragment = c.endsWith('-') || css[m.index + m[0].length] === '§';
			if (!fragment && !NOT_CLASSES.has(c) && !classes.has(c)) classes.set(c, file);
		}
		for (const [, v] of css.matchAll(VAR_DECL_RE)) if (!vars.has(v)) vars.set(v, file);
	}
	return { classes, vars };
}

if (changed.some((p) => isLib(p) && p.endsWith('.scss'))) {
	const scssSpec = ['packages/scss/src', 'packages/ng', 'packages/prisme'];
	// highlight-prisme.scss lists every component class for a diagnostic outline: a class kept there is not a class whose styles still exist.
	const scssOf = (rev) => listFiles(rev, ...scssSpec).filter((p) => p.endsWith('.scss') && !p.endsWith('/highlight-prisme.scss'));
	const before = cssSurface(mergeBase, scssOf(mergeBase));
	const after = cssSurface(head, scssOf(head));
	const addedClasses = [...after.classes.keys()].filter((c) => !before.classes.has(c));
	for (const [c, file] of before.classes) {
		if (after.classes.has(c)) continue;
		const hint = addedClasses.length ? `added in the same PR: ${addedClasses.map((a) => '.' + a).join(', ')}` : '';
		add('css-class-removed', `.${c}`, hint, file, [c]);
	}
	for (const [v, file] of before.vars) {
		if (after.vars.has(v)) continue;
		add('css-var-removed', v, '', file, [v]);
	}
}

// ---------------------------------------------------------------------------
// 2. CSS: layout declarations changed on existing selectors
// ---------------------------------------------------------------------------

const LAYOUT_PROPS =
	/^(display|position|inset[\w-]*|flex[\w-]*|order|gap|row-gap|column-gap|grid[\w-]*|align-[\w-]+|justify-[\w-]+|place-[\w-]+|overflow[\w-]*|(min-|max-)?(inline|block)-size|margin[\w-]*|padding[\w-]*|z-index|visibility|contain|container[\w-]*)$/;

// Selector stack at each line of a SCSS file (approximation: one rule head per `{`).
function selectorsByLine(content) {
	const stack = [];
	const result = [];
	let pending = '';
	for (const rawLine of stripComments(content).split('\n')) {
		result.push(stack.filter(Boolean).join(' '));
		for (const ch of rawLine) {
			if (ch === '{') {
				const headText = pending.trim();
				stack.push(/^@(layer|include|media|supports|container|at-root|mixin|if|else|each|for|function)/.test(headText) ? '' : headText);
				pending = '';
			} else if (ch === '}') {
				stack.pop();
				pending = '';
			} else if (ch === ';') {
				pending = '';
			} else {
				pending += ch;
			}
		}
		pending += ' ';
	}
	return result;
}

// Changed lines per file, with their line number in the head (or base for removals).
function diffLines(file) {
	const out = { added: [], removed: [] };
	let oldLine = 0;
	let newLine = 0;
	for (const l of lines(git('diff', '-U0', '--no-renames', mergeBase, head, '--', file))) {
		const h = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(l);
		if (h) {
			oldLine = Number(h[1]);
			newLine = Number(h[2]);
			continue;
		}
		if (l.startsWith('+++') || l.startsWith('---')) continue;
		if (l.startsWith('+')) out.added.push({ line: newLine++, text: l.slice(1) });
		else if (l.startsWith('-')) out.removed.push({ line: oldLine++, text: l.slice(1) });
	}
	return out;
}

// State and modifier classes are shared by every component: searching them alone only returns noise.
const STATE_CLASS = /^(is|mod|palette|pr-u|u)-/;
const classesIn = (text) => [...new Set([...text.matchAll(CLASS_RE)].map((m) => m[1]).filter((c) => !NOT_CLASSES.has(c)))];

for (const file of changed.filter((p) => isLib(p) && p.endsWith('.scss'))) {
	const headContent = readFiles(head, [file]).get(file);
	const baseContent = readFiles(mergeBase, [file]).get(file);
	if (!headContent || !baseContent) continue;
	const headSel = selectorsByLine(headContent);
	const baseSel = selectorsByLine(baseContent);
	const { added, removed } = diffLines(file);
	const byRule = new Map(); // selector -> { props:Set, changes:[] }
	const note = (sel, prop, change) => {
		if (!sel || !classesIn(sel).length) return;
		const entry = byRule.get(sel) ?? { props: new Set(), changes: [] };
		entry.props.add(prop);
		entry.changes.push(change);
		byRule.set(sel, entry);
	};
	for (const [list, sels, sign] of [
		[removed, baseSel, '-'],
		[added, headSel, '+'],
	]) {
		for (const { line, text } of list) {
			const decl = /^\s*([a-z-]+)\s*:\s*(.+?);?\s*$/.exec(text);
			if (decl && LAYOUT_PROPS.test(decl[1])) note(sels[line - 1], decl[1], `${sign} ${decl[1]}: ${decl[2]}`);
		}
	}
	// A rule on a selector the base did not have only styles new markup: apps cannot depend on it yet.
	const baseSelectors = new Set(baseSel);
	for (const [sel, { changes }] of byRule) {
		if (!baseSelectors.has(sel)) continue;
		add(
			'css-layout-changed',
			sel.replace(/\s+/g, ' '),
			changes.join(' | '),
			file,
			classesIn(sel).filter((c) => !STATE_CLASS.test(c)),
		);
	}
}

// ---------------------------------------------------------------------------
// 3. DOM: template changes around projected content or classes apps may target
// ---------------------------------------------------------------------------

const VOID = new Set(['input', 'img', 'br', 'hr', 'meta', 'link', 'source', 'col', 'wbr', 'area', 'base', 'embed', 'track']);

// Open elements (with their classes) at the start of each line of a template.
function openElementsByLine(content) {
	const lineStarts = [0];
	for (let i = 0; i < content.length; i++) if (content[i] === '\n') lineStarts.push(i + 1);
	const tagRe = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g;
	const stack = [];
	const result = [];
	let li = 0;
	for (const m of content.matchAll(tagRe)) {
		while (li < lineStarts.length && lineStarts[li] <= m.index) result[li++] = stack.map((e) => ({ ...e }));
		if (!m[2]) continue; // comment
		const [, closing, tag, attrs, selfClosing] = m;
		if (closing) {
			const idx = stack.map((e) => e.tag).lastIndexOf(tag);
			if (idx >= 0) stack.length = idx;
		} else if (!selfClosing && !VOID.has(tag.toLowerCase())) {
			const classes = [
				...(/\bclass="([^"]*)"/.exec(attrs)?.[1].split(/\s+/) ?? []),
				...[...attrs.matchAll(/\[class\.([\w-]+)\]/g)].map((x) => x[1]),
			].filter(Boolean);
			stack.push({ tag, classes });
		}
	}
	while (li < lineStarts.length) result[li++] = stack.map((e) => ({ ...e }));
	return result;
}

// Selector of the component whose templateUrl is this file.
function componentSelectorFor(rev, templatePath) {
	const dir = dirname(templatePath);
	const tsFiles = listFiles(rev, dir).filter((p) => dirname(p) === dir && p.endsWith('.ts') && !p.endsWith('.spec.ts'));
	for (const [, content] of readFiles(rev, tsFiles)) {
		// The file may declare several directives: take the @Component block that points at this template.
		const blocks = content.split(/(?=@(?:Component|Directive)\s*\()/);
		const block = blocks.find((b) => b.includes(`'./${basename(templatePath)}'`));
		if (block) return /selector:\s*['"`]([^'"`]+)['"`]/.exec(block)?.[1] ?? null;
	}
	return null;
}

const TEMPLATE_CLASS_RE = /\bclass="([^"]*)"|\[class\.([\w-]+)\]/g;
const templateClasses = (text) => [...text.matchAll(TEMPLATE_CLASS_RE)].flatMap((m) => (m[1] ? m[1].split(/\s+/) : [m[2]])).filter(Boolean);
const TAG_RE = /<\/?([a-zA-Z][\w-]*)/g;

for (const file of changed.filter((p) => isLib(p) && p.endsWith('.html'))) {
	const headContent = readFiles(head, [file]).get(file) ?? '';
	const baseContent = readFiles(mergeBase, [file]).get(file) ?? '';
	const headOpen = openElementsByLine(headContent);
	const baseOpen = openElementsByLine(baseContent);
	const { added, removed } = diffLines(file);
	const selector = componentSelectorFor(head, file) ?? componentSelectorFor(mergeBase, file);

	const tagsOf = (list) => list.flatMap(({ text }) => [...text.matchAll(TAG_RE)].map((m) => m[1]));
	const addedTags = tagsOf(added);
	const removedTags = tagsOf(removed);
	const addedClasses = new Set(added.flatMap(({ text }) => templateClasses(text)));
	const removedClasses = new Set(removed.flatMap(({ text }) => templateClasses(text)));
	const touchesProjection = [...added, ...removed].some(({ text }) => text.includes('<ng-content'));
	const structural = addedTags.length !== removedTags.length || addedTags.some((t, i) => t !== removedTags[i]);

	// Classes of the elements enclosing the change: the ones app CSS most likely targets with `>` or `:first-child`.
	const enclosing = new Set();
	for (const { line } of added) for (const e of headOpen[line - 1] ?? []) e.classes.forEach((c) => enclosing.add(c));
	for (const { line } of removed) for (const e of baseOpen[line - 1] ?? []) e.classes.forEach((c) => enclosing.add(c));

	const goneClasses = [...removedClasses].filter((c) => !addedClasses.has(c) && !headContent.includes(c));
	const newClasses = [...addedClasses].filter((c) => !removedClasses.has(c) && !baseContent.includes(c));
	const details = [];
	if (touchesProjection) details.push('projected content (<ng-content>) moved or wrapped');
	if (structural) details.push(`elements: -[${removedTags.join(', ')}] +[${addedTags.join(', ')}]`);
	if (goneClasses.length) details.push(`classes removed: ${goneClasses.join(', ')}`);
	if (newClasses.length) details.push(`classes added: ${newClasses.join(', ')}`);
	if (!details.length) continue; // binding-only changes

	const search = [...[...enclosing].filter((c) => !STATE_CLASS.test(c)), ...goneClasses];
	if (touchesProjection && selector) search.push(...selectorTokens(selector));
	add('dom-changed', selector ?? file, details.join(' | '), file, search);
}

// ---------------------------------------------------------------------------
// 4. Angular API: selectors, inputs, outputs and models
// ---------------------------------------------------------------------------

// Text between the bracket at `start` and its match.
function balanced(text, start, open, close) {
	let depth = 0;
	for (let i = start; i < text.length; i++) {
		if (text[i] === open) depth++;
		// The `>` of an arrow (`(o: T) => string`) does not close a generic.
		else if (text[i] === close && !(close === '>' && text[i - 1] === '=') && --depth === 0) return text.slice(start + 1, i);
	}
	return text.slice(start + 1);
}

const norm = (s) => (s ?? '').replace(/\s+/g, ' ').trim();

function angularSurface(content) {
	const out = []; // { selector, members: Map(publicName -> { kind, required, type, default, transform }) }
	const decoRe = /@(Component|Directive)\s*\(/g;
	const decos = [...content.matchAll(decoRe)];
	decos.forEach((m, i) => {
		const block = content.slice(m.index, decos[i + 1]?.index ?? content.length);
		const selector = /selector:\s*['"`]([^'"`]+)['"`]/.exec(block)?.[1];
		if (!selector) return;
		const members = new Map();
		const memberRe = /(?:readonly\s+)?(\w+)\s*=\s*(input|model|output)(\.required)?\s*(<)?/g;
		for (const mm of block.matchAll(memberRe)) {
			const [, name, kind, required, generic] = mm;
			let cursor = mm.index + mm[0].length;
			let type = '';
			if (generic) {
				type = balanced(block, cursor - 1, '<', '>');
				cursor += type.length + 1;
			}
			const parenAt = block.indexOf('(', cursor);
			const call = parenAt >= 0 ? balanced(block, parenAt, '(', ')') : '';
			const alias = /alias:\s*['"]([^'"]+)['"]/.exec(call)?.[1];
			const transform = /transform:\s*([\w.]+)/.exec(call)?.[1] ?? '';
			const defaultValue = required ? '' : norm(call.split(/,\s*\{/)[0]);
			members.set(alias ?? name, {
				kind,
				required: !!required,
				type: norm(type),
				default: kind === 'output' ? '' : defaultValue,
				transform,
			});
		}
		out.push({ selector, members });
	});
	return out;
}

// Search terms for each selector part, quoted, ready to be completed with a member name:
// `"lu-tag"`, `"luTooltip"` for `[luTooltip]`, `"luButton"` for `button[luButton]` (a native element says nothing),
// and `"lu-simple-select" "users"` for `lu-simple-select[users]` (an attribute alone can be a common word).
// A function declaration: the DOM section above uses it before this line runs.
function selectorTokens(selector) {
	const terms = selector.split(',').map((part) => {
		const s = part.trim();
		const element = /^[a-zA-Z][\w-]*/.exec(s)?.[0];
		const attribute = /\[([\w-]+)/.exec(s)?.[1];
		if (element?.includes('-') && attribute) return `"${element}" "${attribute}"`;
		const term = attribute ?? element;
		return term ? `"${term}"` : null;
	});
	return [...new Set(terms.filter(Boolean))];
}

const tsFiles = changed.filter((p) => isLib(p) && p.endsWith('.ts'));
const baseTs = readFiles(mergeBase, tsFiles);
const headTs = readFiles(head, tsFiles);
for (const file of tsFiles) {
	const before = angularSurface(baseTs.get(file) ?? '');
	const after = angularSurface(headTs.get(file) ?? '');
	for (const b of before) {
		const a = after.find((x) => x.selector === b.selector) ?? (before.length === 1 && after.length === 1 ? after[0] : null);
		const tokens = selectorTokens(b.selector);
		if (!a) {
			add('selector-removed', b.selector, 'component or directive gone from this file (moved or deleted)', file, tokens);
			continue;
		}
		if (a.selector !== b.selector) {
			const lost = tokens.filter((t) => !selectorTokens(a.selector).includes(t));
			add('selector-changed', b.selector, `now "${a.selector}"`, file, lost.length ? lost : tokens);
		}
		const addedNames = [...a.members.keys()].filter((n) => !b.members.has(n));
		// A required member added breaks every usage that does not bind it: those are found by the selector alone.
		for (const name of addedNames) {
			const n = a.members.get(name);
			if (n.required) add(`${n.kind}-added`, `${b.selector} ${name}`, 'new required member', file, tokens);
		}
		for (const [name, m] of b.members) {
			const n = a.members.get(name);
			// A model is also bound through its `<name>Change` output.
			const names = m.kind === 'model' ? [name, `${name}Change`] : [name];
			const query = tokens.flatMap((t) => names.map((nm) => `${t} "${nm}"`));
			if (!n) {
				const hint = addedNames.length ? `added in the same component: ${addedNames.join(', ')}` : '';
				add(`${m.kind}-removed`, `${b.selector} ${name}`, hint, file, query);
				continue;
			}
			const diffs = [];
			if (!m.required && n.required) diffs.push('now required');
			if (m.type !== n.type) diffs.push(`type: ${m.type || '(inferred)'} → ${n.type || '(inferred)'}`);
			if (m.default !== n.default) diffs.push(`default: ${m.default || '(none)'} → ${n.default || '(none)'}`);
			if (m.transform !== n.transform) diffs.push(`transform: ${m.transform || '(none)'} → ${n.transform || '(none)'}`);
			if (m.kind !== n.kind) diffs.push(`kind: ${m.kind} → ${n.kind}`);
			// A new default or a member now required affects the usages that do not bind it: search the selector alone too.
			const unbound = (!m.required && n.required) || m.default !== n.default;
			if (diffs.length) add(`${m.kind}-changed`, `${b.selector} ${name}`, diffs.join(' | '), file, unbound ? [...query, ...tokens] : query);
		}
	}
}

// ---------------------------------------------------------------------------
// Output
// ---------------------------------------------------------------------------

const report = { target: label, base, mergeBase, head, changedFiles: changed.length, signals };
if (json) {
	console.log(JSON.stringify(report, null, 2));
} else {
	console.log(`${label} — base ${base} (${changed.length} files changed)`);
	if (!signals.length) console.log('ℹ️  No public surface change detected (DOM, CSS, Angular API)');
	for (const s of signals) {
		console.log(`\n[${s.kind}] ${s.subject}`);
		if (s.detail) console.log(`  ${s.detail}`);
		console.log(`  file: ${s.file}`);
		console.log(`  search: ${s.search.join(' · ') || '(none)'}`);
	}
}
