#!/usr/bin/env node
// Collects the context of a Lucca Front feature branch and checks what neither the build nor CI catches:
// the public API contract (inputs/outputs/models, exports) and the wiring of a new component (SCSS, entrypoint, i18n, docs).
// Compares the working tree (committed + uncommitted + untracked) against the merge-base with the base branch.
// Run from the lucca-front repository root (it parses TypeScript with the repo's own `typescript` package).
// Usage: node feature-context.mjs [--base origin/<branch>] [--issue <n>]
// Without --base: the open PR's base, otherwise the closest of release/* / master.
// Exit code: 1 if at least one ❌, 0 otherwise.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, posix } from 'node:path';

const cwd = process.cwd();
if (!existsSync(join(cwd, 'packages/ng')) || !existsSync(join(cwd, 'packages/scss'))) {
	console.error('Run from the lucca-front repository root.');
	process.exit(2);
}
const ts = createRequire(join(cwd, 'package.json'))('typescript');

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trim();
const gitOrNull = (...a) => {
	try {
		return execFileSync('git', a, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
	} catch {
		return null;
	}
};
const lines = (s) => (s ? s.split('\n') : []);

const args = process.argv.slice(2);
const [base, baseSource] = args.includes('--base') ? [args[args.indexOf('--base') + 1], '--base'] : detectBase();

// Base of the open PR if any, otherwise the candidate branch the current branch is the fewest commits ahead of.
function detectBase() {
	try {
		const prBase = execFileSync('gh', ['pr', 'view', '--json', 'baseRefName', '--jq', '.baseRefName'], {
			encoding: 'utf8',
			stdio: ['ignore', 'pipe', 'ignore'],
		}).trim();
		if (prBase) return [`origin/${prBase}`, 'PR'];
	} catch {
		// No PR for this branch (or gh unavailable): fall back to detection
	}
	// Newest release first, master last: on a tie, the stable sort below keeps the newest release
	const candidates = [
		...lines(git('for-each-ref', '--sort=-version:refname', '--format=%(refname:short)', 'refs/remotes/origin/release/*')),
		...lines(git('for-each-ref', '--format=%(refname:short)', 'refs/remotes/origin/master')),
	];
	const [closest] = candidates
		.map((ref) => ({ ref, ahead: Number(git('rev-list', '--count', `${ref}..HEAD`)) }))
		.sort((a, b) => a.ahead - b.ahead);
	return [closest.ref, 'detected'];
}

const results = [];
const ok = (msg) => results.push(`✅ ${msg}`);
const warn = (msg) => results.push(`⚠️  ${msg}`);
const fail = (msg) => results.push(`❌ ${msg}`);
const info = (msg) => results.push(`ℹ️  ${msg}`);

const mergeBase = git('merge-base', base, 'HEAD');
const branch = git('branch', '--show-current');

// Changed files: committed + uncommitted against the merge-base, plus untracked files.
const changed = new Map(); // path -> status (A, M, D…)
for (const l of lines(git('diff', '--name-status', '--no-renames', mergeBase))) {
	const [status, path] = l.split('\t');
	changed.set(path, status[0]);
}
for (const path of lines(git('ls-files', '--others', '--exclude-standard'))) changed.set(path, 'A');
const present = [...changed].filter(([, s]) => s !== 'D').map(([p]) => p);
const added = new Set([...changed].filter(([, s]) => s === 'A').map(([p]) => p));
const readHead = (p) => (existsSync(join(cwd, p)) ? readFileSync(join(cwd, p), 'utf8') : null);
const readBase = (p) => gitOrNull('show', `${mergeBase}:${p}`);

// 1. Branch and base
const branchMatch = /^feat\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(branch);
if (!branchMatch) fail(`Branch "${branch}" does not follow feat/kebab-case-description`);
else if (branchMatch[1].length > 50) warn(`Branch description is ${branchMatch[1].length} chars (max 50)`);
else ok(`Branch "${branch}"`);

const behind = Number(git('rev-list', '--count', `${mergeBase}..${base}`));
info(`Base: ${base.replace(/^origin\//, '')} (${baseSource})${behind ? `, ${behind} commits behind` : ''}`);
if (!/\/release\/\d+\.\d+$/.test(base)) warn(`Features target the release/X.Y branch of the current cycle, not ${base.replace(/^origin\//, '')}`);

if (changed.size === 0) {
	info('No changes against base');
	print();
}

// 2. Public API contract: signal inputs/outputs/models of components and directives, before vs after
const sources = (paths) =>
	paths.filter((p) => /^packages\/(ng|prisme)\/.+\.ts$/.test(p) && !/\.(spec|stories)\.ts$/.test(p) && !p.includes('/schematics/'));
const apiBefore = new Map();
const apiAfter = new Map();
for (const p of sources([...changed.keys()])) {
	const before = readBase(p);
	if (before) for (const m of members(p, before)) apiBefore.set(m.key, m);
	const after = changed.get(p) !== 'D' && readHead(p);
	if (after) for (const m of members(p, after)) apiAfter.set(m.key, m);
}

// Only classes reachable from their entrypoint's public API form the contract; internal parts are left to the audit
const exportedBefore = publicClasses(readBase, [...apiBefore.values()]);
const exportedAfter = publicClasses(readHead, [...apiAfter.values()]);
// Classes are identified by file#Class: two classes may share a name (LinkComponent in ng/link and in the rich-text-input link plugin)
const internal = [...apiBefore.values(), ...apiAfter.values()].filter((m) => !exportedBefore.has(m.id) && !exportedAfter.has(m.id));
for (const map of [apiBefore, apiAfter]) for (const [k, m] of map) if (internal.some((i) => i.id === m.id)) map.delete(k);
if (internal.length)
	info(`Internal (not exported) components skipped for the contract: ${[...new Set(internal.map((m) => m.owner))].join(', ')}`);

const addedMembers = [...apiAfter.values()].filter((m) => !apiBefore.has(m.key));
const removedAll = [...apiBefore.values()].filter((m) => !apiAfter.has(m.key));
// A class moved to another file of the same entrypoint keeps its contract: pair its members across the move
const entriesBefore = declaredEntrypoints(readBase);
const entriesAfter = declaredEntrypoints(readHead);
const moveKey = (entries, m) => `${entries.find((e) => m.file.startsWith(`${e.dir}/`))?.dir ?? m.file}#${m.owner}.${m.name}`;
const addedByMove = new Map(addedMembers.map((m) => [moveKey(entriesAfter, m), m]));
const moved = new Map(); // after member -> before member
for (const b of removedAll) {
	const m = addedByMove.get(moveKey(entriesBefore, b));
	if (m && !moved.has(m)) moved.set(m, b);
}
const movedBefore = new Set(moved.values());
const newMembers = addedMembers.filter((m) => !moved.has(m));
const removedMembers = removedAll.filter((b) => !movedBefore.has(b));
const pairs = [...apiAfter.values()].map((m) => [apiBefore.get(m.key) ?? moved.get(m), m]).filter(([b]) => b);
const modifiedMembers = pairs.filter(
	([b, m]) => b.kind !== m.kind || b.required !== m.required || b.type !== m.type || b.initial !== m.initial || b.transform !== m.transform,
);

// Homonymous classes on one side are labelled with their folder
const homonyms = new Set(
	[apiBefore, apiAfter].flatMap((map) => {
		const ids = new Map();
		for (const m of map.values()) ids.set(m.owner, new Set([...(ids.get(m.owner) ?? []), m.id]));
		return [...ids].filter(([, s]) => s.size > 1).map(([owner]) => owner);
	}),
);
const label = (m) => `${m.owner}${homonyms.has(m.owner) ? ` (${m.file.replace(/\/[^/]+$/, '')})` : ''}.${m.name}`;

if (newMembers.length) info(`New API: ${newMembers.map((m) => `${label(m)} (${m.kind})`).join(', ')}`);
for (const m of removedMembers) warn(`Breaking? ${label(m)} (${m.kind}) removed or renamed — ${m.file}`);
for (const [b, m] of modifiedMembers) {
	const diffs = ['kind', 'required', 'type', 'initial', 'transform']
		.filter((k) => b[k] !== m[k])
		.map((k) => `${k}: ${b[k] ?? '—'} → ${m[k] ?? '—'}`);
	warn(`Contract change, breaking? ${label(m)} (${diffs.join(', ')}) — ${m.file}`);
}

const generic = new Set(['config', 'configuration', 'param', 'params', 'options', 'settings', 'data', 'props']);
// Global HTML attributes: an input with one of these names shadows the host's native attribute
const nativeAttributes = new Set([
	'id', 'class', 'style', 'title', 'hidden', 'lang', 'dir', 'role', 'tabindex', 'slot', 'part', 'draggable',
	'accesskey', 'contenteditable', 'inert', 'popover', 'translate', 'autofocus', 'spellcheck', 'nonce',
]);
// lu* transforms reject values an input cannot read; a package expects them once its core entrypoint exports them
const luCore = Object.fromEntries(
	[
		['ng', '@lucca-front/ng/core'],
		['prisme', '@lucca/prisme/core'],
	].map(([pkg, entry]) => [pkg, gitOrNull('grep', '-l', 'export function luBooleanAttribute', '--', `packages/${pkg}/core`)?.trim() ? entry : null]),
);
let contractIssues = 0;
for (const m of newMembers) {
	const where = label(m);
	if (m.kind !== 'output' && !m.jsDoc) (fail(`${where}: public ${m.kind} without JSDoc — ${m.file}`), contractIssues++);
	if (generic.has(m.name.toLowerCase())) (warn(`${where}: generic name, prefer a specific one`), contractIssues++);
	if (nativeAttributes.has(m.name.toLowerCase())) (warn(`${where}: collides with the host's native "${m.name}" attribute`), contractIssues++);
	if (m.kind === 'input') {
		const core = luCore[m.file.startsWith('packages/ng/') ? 'ng' : 'prisme'];
		const bool = m.type === 'boolean' || (!m.type && /^(true|false)$/.test(m.initial ?? ''));
		const num = m.type === 'number' || (!m.type && /^-?\d+(\.\d+)?$/.test(m.initial ?? ''));
		const expected = core ? (bool ? 'luBooleanAttribute' : 'luNumberAttribute') : bool ? 'booleanAttribute' : 'numberAttribute';
		if ((bool || num) && !m.transform) (warn(`${where}: ${bool ? 'boolean' : 'number'} input without transform, use ${expected}`), contractIssues++);
		else if (core && /^(booleanAttribute|numberAttribute)$/.test(m.transform ?? ''))
			(warn(`${where}: use the lu* variant of ${m.transform} (${core})`), contractIssues++);
		if (m.type === 'string' && /(size|palette|variant|mod|layout|type|kind|status|position|align)$/i.test(m.name))
			(warn(`${where}: typed as string, a union of literals would give autocompletion`), contractIssues++);
	}
}
if (newMembers.length && !contractIssues) ok(`Contract conventions on ${newMembers.length} new member(s)`);

// Legacy decorators added
for (const p of sources(present)) {
	const count = (s) => (s?.match(/@(Input|Output)\(/g) ?? []).length;
	if (count(readHead(p)) > count(readBase(p))) warn(`@Input/@Output decorator added in ${p}: use input()/output()`);
}

// Exports removed from public APIs
for (const p of [...changed.keys()].filter((p) => /^packages\/(ng|prisme)\/.*public[-_]api\.ts$/.test(p))) {
	const before = exportsOf(readBase(p));
	const after = exportsOf(changed.get(p) === 'D' ? null : readHead(p));
	const removed = [...before].filter((e) => !after.has(e));
	if (removed.length) warn(`Breaking? exports removed from ${p}: ${removed.join(', ')}`);
}

// 3. Wiring
// 3a. Components load their SCSS through @use/@forward of @lucca-front/scss. Some only have local styles (lu-icon, lu-option):
// an existing component is only flagged when its stylesheet loses that import, a new one gets a warning to confirm.
const usesScssComponent = (scss) => /@(use|forward)\s+'@lucca-front\/scss\/src\/components\//.test(scss ?? '');
for (const p of present.filter((p) => /\.component\.ts$/.test(p) && /^packages\/(ng|prisme)\//.test(p))) {
	const src = readHead(p);
	const styleUrl = /styleUrls?\s*:\s*\[?\s*['"`]([^'"`]+)['"`]/.exec(src ?? '')?.[1];
	if (!styleUrl) continue;
	const scssPath = posix.join(p.replace(/\/[^/]+$/, ''), styleUrl);
	const scss = readHead(scssPath);
	if (!scss) fail(`${p}: styleUrl "${styleUrl}" does not exist`);
	else if (usesScssComponent(scss)) continue;
	else if (usesScssComponent(readBase(scssPath)))
		fail(`${scssPath} no longer @uses '@lucca-front/scss/src/components/<name>': the component ships without its style`);
	else if (added.has(p))
		warn(`${scssPath} does not @use '@lucca-front/scss/src/components/<name>': fine for local styles only, otherwise the component ships without its style`);
}

// 3b. New SCSS components registered in highlight-prisme.scss
const highlight = readHead('packages/scss/src/commons/utils/highlight-prisme.scss') ?? '';
const newScss = new Set(
	[...added].map((p) => /^packages\/scss\/src\/components\/([^/_][^/]*)\/index\.scss$/.exec(p)?.[1]).filter(Boolean),
);
for (const name of newScss) {
	if (!new RegExp(`\\.${name}\\b`).test(highlight)) fail(`New SCSS component "${name}" is not registered in highlight-prisme.scss`);
	else ok(`SCSS component "${name}" registered in highlight-prisme.scss`);
}

// 3c. New entrypoints: declared in the exports of their package.json, with a public API
const newEntrypoints = new Set(
	[...added]
		.map((p) => /^packages\/(ng|prisme)\/([^/]+)\//.exec(p))
		.filter(Boolean)
		.map((m) => `packages/${m[1]}/${m[2]}`)
		.filter((dir) => !gitOrNull('ls-tree', '-d', mergeBase, dir)?.trim()),
);
const headEntrypoints = declaredEntrypoints(readHead);
for (const dir of newEntrypoints) {
	const [, pkg, name] = /^packages\/([^/]+)\/(.+)$/.exec(dir);
	const entry = headEntrypoints.find((e) => e.dir === dir);
	if (!entry) fail(`New entrypoint ${dir} is not declared in the exports of packages/${pkg}/package.json ("./${name}": "./${name}/public-api.ts")`);
	else if (readHead(entry.api) === null) fail(`New entrypoint ${dir}: ${entry.api}, declared in packages/${pkg}/package.json, does not exist`);
	else info(`New entrypoint ${dir}`);
}

// 3d. Translations: every locale carries the keys of `en` (Lokalise fills the values, not this branch)
for (const p of present.filter((p) => /^packages\/(ng|prisme)\/.+\/translations\.ts$/.test(p))) {
	const before = localeKeys(readBase(p));
	const after = localeKeys(readHead(p));
	const reference = after.get('en') ?? new Set();
	const newKeys = [...reference].filter((k) => !before.get('en')?.has(k));
	if (!newKeys.length) continue;
	const incomplete = [...after].filter(([, keys]) => newKeys.some((k) => !keys.has(k))).map(([locale]) => locale);
	if (incomplete.length) warn(`${p}: new keys ${newKeys.join(', ')} missing in ${incomplete.join(', ')}`);
	else info(`${p}: new keys ${newKeys.join(', ')} in every locale (translations come from Lokalise)`);
}

// 4. Docs and tests
const docStories = present.filter((p) => p.startsWith('stories/documentation/'));
const qaStories = present.filter((p) => p.startsWith('stories/qa/'));
const specs = present.filter((p) => /\.spec\.ts$/.test(p) || p.startsWith('stories/e2e/'));
if (newMembers.length || newEntrypoints.size) {
	if (!docStories.length) warn('New API but no documentation story in the diff (stories/documentation/)');
	else ok(`Documentation stories: ${docStories.length} file(s)`);
	if (!qaStories.length) warn('New API but no QA story in the diff (stories/qa/)');
	if (!specs.length) warn('New API but no *.spec.ts nor stories/e2e/ test in the diff');
	else ok(`Tests in diff: ${specs.length} file(s)`);
}
const changelogs = present.filter((p) => /^packages\/.+\/CHANGELOG\.md$/.test(p));
if (changelogs.length) warn(`Component CHANGELOG.md touched (${changelogs.join(', ')}): they are updated at release time`);

// 5. Impacted scope (used by the skill to pick stories)
const entrypoints = new Set(
	present
		.map((p) => /^packages\/(ng|prisme)\/([^/]+)\//.exec(p))
		.filter(Boolean)
		.map((m) => `@lucca-front/${m[1]}/${m[2]}`),
);
const scssComponents = new Set(present.map((p) => /^packages\/scss\/src\/components\/([^/]+)\//.exec(p)?.[1]).filter(Boolean));
const shared = present.filter(
	(p) => /^packages\/(ng\/core|prisme\/core|ng\/core-select|scss\/src\/commons)\//.test(p) && !p.endsWith('/highlight-prisme.scss'),
);
if (entrypoints.size) info(`Entrypoints: ${[...entrypoints].join(', ')}`);
if (scssComponents.size) info(`SCSS components: ${[...scssComponents].join(', ')}`);
if (shared.length) warn(`Shared code touched (wide blast radius): ${shared.join(', ')}`);
const lintable = present.filter((p) => /^packages\/.+\.(ts|mjs|js)$/.test(p));
const stylable = present.filter((p) => /^packages\/.+\.scss$/.test(p));
info(`Lint targets: ${lintable.length} ts/js, ${stylable.length} scss`);

// 6. Linked issue (the audit checks the feature against its specification)
const issues = linkedIssues();
if (issues.length) for (const i of issues) info(`Linked issue: #${i.number} "${i.title}" (${i.state.toLowerCase()}) — gh issue view ${i.number}`);
else info('No linked issue (PR closing reference, "Closes #n" in a commit, or --issue <n>)');

print();

// Public signal members (input, input.required, output, outputFromObservable, model, model.required) of decorated classes.
function members(file, text) {
	const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
	const found = [];
	const visit = (node) => {
		if (ts.isClassDeclaration(node) && node.name) {
			const decorators = ts.getDecorators(node) ?? [];
			const decorated = decorators.some((d) => /^(Component|Directive)$/.test(d.expression.expression?.getText(sf) ?? ''));
			if (decorated) {
				for (const member of node.members) {
					if (!ts.isPropertyDeclaration(member) || !member.initializer || !ts.isCallExpression(member.initializer)) continue;
					if (ts.isPrivateIdentifier(member.name)) continue;
					const modifiers = ts.getModifiers(member) ?? [];
					if (modifiers.some((m) => m.kind === ts.SyntaxKind.PrivateKeyword || m.kind === ts.SyntaxKind.ProtectedKeyword)) continue;
					const call = member.initializer;
					const callee = call.expression.getText(sf);
					const kind = /^(input|model)(\.required)?$/.exec(callee)?.[1] ?? (/^(output|outputFromObservable)$/.test(callee) ? 'output' : null);
					if (!kind) continue;
					const required = callee.endsWith('.required');
					// input(default?, options?), input.required(options?), model likewise, output(options?), outputFromObservable(source, options?)
					const hasDefault = !required && kind !== 'output';
					const optionsArg = call.arguments[hasDefault || callee === 'outputFromObservable' ? 1 : 0];
					const options = optionsArg && ts.isObjectLiteralExpression(optionsArg) ? optionsArg : undefined;
					const option = (key) =>
						options?.properties.find((p) => ts.isPropertyAssignment(p) && p.name.getText(sf) === key)?.initializer.getText(sf);
					const alias = option('alias')?.replace(/['"`]/g, '');
					const name = alias ?? member.name.getText(sf);
					const initial = hasDefault ? call.arguments[0]?.getText(sf) : undefined;
					found.push({
						key: `${file}#${node.name.text}.${name}`,
						id: `${file}#${node.name.text}`,
						owner: node.name.text,
						name,
						kind,
						required,
						type: call.typeArguments?.[0]?.getText(sf),
						initial,
						transform: option('transform'),
						jsDoc: ts.getJSDocCommentsAndTags(member).length > 0,
						file,
					});
				}
			}
		}
		ts.forEachChild(node, visit);
	};
	visit(sf);
	return found;
}

// Entrypoints declared in the exports of packages/{ng,prisme}/package.json ("./button": "./button/public-api.ts"),
// deepest folder first so that a file resolves to its closest entrypoint. `read` gives a file's content on one side.
function declaredEntrypoints(read) {
	return ['ng', 'prisme']
		.flatMap((pkg) => {
			let exports;
			try {
				exports = JSON.parse(read(`packages/${pkg}/package.json`) ?? '{}').exports ?? {};
			} catch {
				return [];
			}
			return Object.entries(exports)
				.filter(([, target]) => typeof target === 'string' && target.endsWith('.ts'))
				.map(([key, target]) => ({
					dir: posix.join(`packages/${pkg}`, key),
					api: posix.join(`packages/${pkg}`, target),
				}));
		})
		.sort((a, b) => b.dir.length - a.dir.length);
}

// Classes (file#Class) of `members` reachable from the public API of their entrypoint,
// following `export *` and named re-exports of relative modules. `read` gives a file's content on one side.
function publicClasses(read, list) {
	const exported = new Set();
	const declared = declaredEntrypoints(read);
	const entrypointOf = (file) => declared.find((e) => file.startsWith(`${e.dir}/`)) ?? null;
	const resolve = (from, spec) => {
		const path = posix.join(from.replace(/\/[^/]+$/, ''), spec).replace(/\.ts$/, '');
		return [`${path}.ts`, `${path}/index.ts`].find((p) => read(p) !== null);
	};
	const classIn = (file, name) => {
		const text = read(file);
		if (text === null) return null;
		const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
		return { sf, node: sf.statements.find((s) => ts.isClassDeclaration(s) && s.name?.text === name) };
	};
	// Base classes of an exported class are part of its contract even when not exported themselves (AbstractDateComponent)
	const addAncestors = (file, name, into, depth = 0) => {
		const found = classIn(file, name);
		const base = found?.node?.heritageClauses
			?.find((h) => h.token === ts.SyntaxKind.ExtendsKeyword)
			?.types[0]?.expression;
		if (!base || !ts.isIdentifier(base) || depth > 10) return;
		let target = file;
		let baseName = base.text;
		if (!found.sf.statements.some((s) => ts.isClassDeclaration(s) && s.name?.text === baseName)) {
			const imp = found.sf.statements.find(
				(s) => ts.isImportDeclaration(s) && s.importClause?.namedBindings && ts.isNamedImports(s.importClause.namedBindings) && s.importClause.namedBindings.elements.some((e) => e.name.text === baseName),
			);
			if (!imp || !imp.moduleSpecifier.text.startsWith('.')) return;
			baseName = (imp.importClause.namedBindings.elements.find((e) => e.name.text === baseName).propertyName ?? base).text;
			target = resolve(file, imp.moduleSpecifier.text);
			if (!target) return;
		}
		into.add(`${target}#${baseName}`);
		addAncestors(target, baseName, into, depth + 1);
	};
	const walked = new Map(); // public-api -> { files: Set (export *), names: Set, ancestors: Set ("file#Class") }
	const walk = (api) => {
		if (walked.has(api)) return walked.get(api);
		const reach = { files: new Set(), names: new Set(), ancestors: new Set() };
		walked.set(api, reach);
		const visit = (file, seen = new Set()) => {
			if (!file || seen.has(file)) return;
			seen.add(file);
			const text = read(file);
			if (text === null) return;
			const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
			for (const s of sf.statements) {
				if (!ts.isExportDeclaration(s) || !s.moduleSpecifier) continue;
				const spec = s.moduleSpecifier.text;
				if (!spec.startsWith('.')) continue;
				const target = resolve(file, spec);
				if (!s.exportClause) {
					if (target) reach.files.add(target);
					visit(target, seen);
				} else if (ts.isNamedExports(s.exportClause))
					s.exportClause.elements.forEach((e) => {
						const name = (e.propertyName ?? e.name).text;
						reach.names.add(name);
						if (target) addAncestors(target, name, reach.ancestors);
					});
			}
		};
		visit(api);
		for (const file of reach.files) {
			const sf = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true);
			for (const c of sf.statements) if (ts.isClassDeclaration(c) && c.name) addAncestors(file, c.name.text, reach.ancestors);
		}
		return reach;
	};
	for (const m of list) {
		const api = entrypointOf(m.file)?.api;
		if (!api || read(api) === null) continue;
		const reach = walk(api);
		if (reach.files.has(m.file) || reach.names.has(m.owner) || reach.ancestors.has(m.id)) exported.add(m.id);
	}
	return exported;
}

// Exported names and re-exported modules of a public-api file.
function exportsOf(text) {
	const out = new Set();
	if (!text) return out;
	const sf = ts.createSourceFile('public-api.ts', text, ts.ScriptTarget.Latest, true);
	for (const s of sf.statements) {
		if (!ts.isExportDeclaration(s)) continue;
		const from = s.moduleSpecifier?.getText(sf).replace(/['"`]/g, '');
		if (!s.exportClause) out.add(`* from ${from}`);
		else if (ts.isNamedExports(s.exportClause)) s.exportClause.elements.forEach((e) => out.add(e.name.text));
		else out.add(`* as ${s.exportClause.name.text}`);
	}
	return out;
}

// locale -> keys of the exported Translations object.
function localeKeys(text) {
	const out = new Map();
	if (!text) return out;
	const sf = ts.createSourceFile('translations.ts', text, ts.ScriptTarget.Latest, true);
	const visit = (node) => {
		if (ts.isVariableDeclaration(node) && node.initializer && ts.isObjectLiteralExpression(node.initializer)) {
			for (const locale of node.initializer.properties) {
				if (!ts.isPropertyAssignment(locale) || !ts.isObjectLiteralExpression(locale.initializer)) continue;
				const keys = new Set(locale.initializer.properties.map((p) => p.name?.getText(sf).replace(/['"`]/g, '')).filter(Boolean));
				out.set(locale.name.getText(sf).replace(/['"`]/g, ''), keys);
			}
		}
		ts.forEachChild(node, visit);
	};
	visit(sf);
	return out;
}

// Issues from --issue, the open PR's closing references and closing keywords in the branch's commits.
function linkedIssues() {
	const numbers = new Set();
	if (args.includes('--issue')) numbers.add(args[args.indexOf('--issue') + 1]);
	try {
		const refs = execFileSync('gh', ['pr', 'view', '--json', 'closingIssuesReferences', '--jq', '.closingIssuesReferences[].number'], {
			encoding: 'utf8',
			stdio: ['ignore', 'pipe', 'ignore'],
		});
		lines(refs.trim()).forEach((n) => numbers.add(n));
	} catch {
		// No PR yet
	}
	const messages = git('log', '--format=%B', `${mergeBase}..HEAD`);
	for (const m of messages.matchAll(/\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s*:?\s+(?:[\w.-]+\/[\w.-]+)?#(\d+)/gi)) numbers.add(m[1]);
	// "#n" may be a pull request: keep actual issues only
	return [...numbers].flatMap((n) => {
		try {
			const issue = JSON.parse(
				execFileSync('gh', ['issue', 'view', n, '--json', 'number,title,state,url'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }),
			);
			return issue.url.includes('/issues/') ? [issue] : [];
		} catch {
			return [];
		}
	});
}

function print() {
	console.log(`recette-pr-feature · ${branch} vs ${base} (${mergeBase.slice(0, 9)}) · ${changed.size} files\n`);
	console.log(results.join('\n'));
	process.exit(results.some((r) => r.startsWith('❌')) ? 1 : 0);
}
