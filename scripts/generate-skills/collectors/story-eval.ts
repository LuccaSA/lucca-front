/**
 * Storybook story renderer — deterministically resolves story templates by
 * *evaluating* the story's `render()` (or `Template`) function at its declared
 * default args, exactly like Storybook does at runtime.
 *
 * Why: story templates are JS template literals full of interpolations —
 * `${generateInputs(inputs, argTypes)}`, `${luButton !== '' ? `="${luButton}"` : ''}`,
 * local fragment consts (`${tagTemplate}`), etc. Pure text extraction can only
 * replace these with an opaque `${…}` placeholder, producing unusable code such as
 * `<button luButton${…}${…}>`. Evaluating the render at default args resolves them
 * to real, copy-pastable markup.
 *
 * Safety: story source is first-party code read from a pinned git tag. We transpile
 * it to CommonJS and run it in a `vm` context with NO Node globals, a `require` that
 * returns inert stubs for every import (except the in-repo story helpers, which we
 * re-implement faithfully), and a hard timeout. Any failure falls back to the caller's
 * static extraction — we never emit a worse result than before.
 */

import vm from 'vm';
import * as ts from 'typescript';
// ts-node runs this script without the workspace path aliases, so @lucca-front/ng/core does not resolve here.
// eslint-disable-next-line @typescript-eslint/no-restricted-imports
import { CDN_URL } from '../../../packages/ng/core/cdn';

/** Strip a single layer of matching surrounding quotes from an AST default literal. */
function unquote(value: string): string {
	const trimmed = value.trim();
	if (trimmed.length >= 2) {
		const first = trimmed[0];
		const last = trimmed[trimmed.length - 1];
		if ((first === "'" || first === '"' || first === '`') && first === last) {
			return trimmed.slice(1, -1);
		}
	}
	return trimmed;
}

/**
 * Faithful re-implementation of the repo's `generateInputs` helper
 * (@/helpers/stories.ts), but fed with the component's AST-extracted input
 * defaults so that default-valued args are correctly omitted — matching what
 * Storybook produces when its argTypes carry the component's default values.
 */
function makeGenerateInputs(defaults: Map<string, string>) {
	return function generateInputs(inputs: Record<string, unknown>, argTypes: Record<string, any>, disableBooleanAttributes = false): string {
		if (!inputs || typeof inputs !== 'object') return '';
		const types = argTypes ?? {};
		return Object.entries(inputs).reduce((acc, [name, value]) => {
			const argType = types[name];
			// Mirror the original: only consider declared inputs, skip non-"inputs" categories.
			if (!argType || (argType.table && argType.table.category && argType.table.category !== 'inputs')) {
				return acc;
			}
			const def = defaults.has(name) ? defaults.get(name) : argType.table?.defaultValue?.summary;
			if (value === def || value === null || value === undefined || (typeof value === 'string' && value.length === 0)) {
				return acc;
			}
			if (!disableBooleanAttributes && typeof value === 'boolean') {
				return value ? `${acc} ${name}` : acc;
			}
			if (typeof value === 'object') return acc; // can't render objects/arrays as attributes
			return `${acc} ${name}="${String(value)}"`;
		}, '');
	};
}

/** Faithful re-implementation of the repo's `mergeArgTypes` helper (@/helpers/stories.ts): a per-arg-type deep merge, like Storybook's. */
function mergeArgTypes(...sources: Array<Record<string, any> | undefined>): Record<string, any> {
	const isPlainObject = (value: unknown): value is Record<string, any> => typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype;
	const deepMerge = (target: Record<string, any>, source: Record<string, any>): Record<string, any> => {
		const result = { ...target };
		for (const [key, value] of Object.entries(source)) {
			result[key] = isPlainObject(result[key]) && isPlainObject(value) ? deepMerge(result[key], value) : value;
		}
		return result;
	};
	return sources.reduce<Record<string, any>>((merged, source) => (source ? deepMerge(merged, source) : merged), {});
}

/** Exposes the re-implemented helpers, and an inert stub for any helper this file does not know. */
function withStubFallback(known: Record<string, unknown>): Record<string, unknown> {
	return new Proxy(known, {
		get: (target, prop) => (prop in target ? (target as any)[prop] : makeStub()),
		has: () => true,
	});
}

/** How many stubs iterating a stub yields — see the reasoning on `Symbol.iterator` below. */
const STUB_ITERATION_LENGTH = 8;

/** Universal inert stub: callable, indexable, coerces to '' in template literals. */
function makeStub(): any {
	const fn: any = function () {
		return makeStub();
	};
	return new Proxy(fn, {
		get(_t, p) {
			if (p === Symbol.toPrimitive) return () => '';
			if (p === 'toString' || p === 'valueOf') return () => '';
			// Iterating a stub must not abort the evaluation. It used to: the stub was left
			// non-iterable so spreads would "fail loudly", but the throw is swallowed by the caller's
			// catch and the pipeline falls back to static extraction — which publishes
			// `<lu-bubble-icon${…}${…} />`, markup nobody can copy. That was 14 of 111 component
			// pages on 22.0, every form field included.
			//
			// The length is a compromise between the two ways stories iterate a stub, and neither
			// tolerates the obvious answer:
			//   • a spread wants it FINITE — `argTypes: { palette: { options: [...PALETTE] } }`
			//     would hang forever on an endless one;
			//   • array destructuring wants it NON-EMPTY — `const [formControl] = useState(…)`
			//     hands back `undefined` from an empty one, and the next `formControl.enable()`
			//     throws, which is exactly how `multilanguagefield` kept losing its markup.
			// A few stubs satisfies both. Option lists never reach the markup, and each element is
			// itself a stub, so any method called on it answers.
			if (p === Symbol.iterator) {
				return function* () {
					for (let i = 0; i < STUB_ITERATION_LENGTH; i++) yield makeStub();
				};
			}
			return makeStub();
		},
		apply() {
			return makeStub();
		},
	});
}

interface EvaluatedModule {
	meta: any;
	exports: Record<string, any>;
}

/** Source of a file next to the story, from its import path (`./card-template`), or null when there is none. */
export type SiblingLoader = (id: string) => string | null;

/** Transpile + run a story module in an isolated context. Returns its exports, or null on failure. */
function evaluateModule(source: string, defaults: Map<string, string>, loadSibling?: SiblingLoader): EvaluatedModule | null {
	let js: string;
	try {
		js = ts.transpileModule(source, {
			compilerOptions: {
				module: ts.ModuleKind.CommonJS,
				target: ts.ScriptTarget.ES2020,
				esModuleInterop: true,
				isolatedModules: false,
			},
		}).outputText;
	} catch {
		return null;
	}

	const generateInputs = makeGenerateInputs(defaults);

	const requireStub = (id: string): any => {
		// In-repo story helpers: re-implement the pure ones faithfully, stub the rest.
		if (id.includes('helpers/stories')) {
			// Known helpers are re-implemented faithfully; anything else falls back to the inert stub.
			// The list used to be closed, so every helper added to the repo silently broke evaluation
			// for the stories using it: `useStoryModel`, introduced in 22.0, threw
			// "is not a function" and cost 11 component pages their markup — every form field.
			return withStubFallback({
				generateInputs,
				mergeArgTypes,
				setStoryOptions: <T>(list: readonly T[]) => ['', ...(Array.isArray(list) ? list : [])],
				cleanupTemplate: (t: string) => t,
				generateMarkdownCodeBlock: () => '',
				useDocumentationStory: () => ({}),
				createTestStory: (story: any) => story,
				getStoryGenerator:
					() =>
					({ template }: any) => ({ render: (args: any) => ({ props: args, template }) }),
			});
		}
		// Constants that stories interpolate into their markup resolve to their real value, so the
		// published code keeps full URLs; every other export of the entrypoint stays an inert stub.
		if (id === '@lucca-front/ng/core') {
			return withStubFallback({ CDN_URL });
		}
		// Markup built by a file next to the story (`getCardTemplate` in `./card-template`): as a stub it
		// coerced to '' and published an empty `<lu-card-wrapper>`. Siblings of a sibling stay stubs.
		if (loadSibling && /^\.\/[^/]+$/.test(id)) {
			const sibling = loadSibling(id);
			const evaluated = sibling ? evaluateModule(sibling, defaults) : null;
			if (evaluated) return withStubFallback(evaluated.exports);
		}
		return makeStub();
	};

	const moduleObj = { exports: {} as Record<string, any> };
	const sandbox: any = {
		module: moduleObj,
		exports: moduleObj.exports,
		require: requireStub,
		console: { log() {}, warn() {}, error() {}, info() {}, debug() {} },
	};
	sandbox.globalThis = sandbox;

	try {
		vm.runInNewContext(js, sandbox, { timeout: 2000, displayErrors: false });
	} catch {
		return null;
	}

	const exportsObj = moduleObj.exports ?? {};
	return { meta: exportsObj.default ?? {}, exports: exportsObj };
}

/** Invoke a story's render (or the meta render) at default args; return its template string. */
function renderTemplate(meta: any, story: any): string | null {
	const render = (story && typeof story.render === 'function' && story.render) || (typeof meta?.render === 'function' && meta.render);
	if (typeof render !== 'function') return null;

	const args = { ...(meta?.args ?? {}), ...(story?.args ?? {}) };
	const argTypes = { ...(meta?.argTypes ?? {}), ...(story?.argTypes ?? {}) };

	try {
		const result = render(args, { argTypes });
		const tpl = result?.template;
		return typeof tpl === 'string' && tpl.trim().length > 0 ? tpl : null;
	} catch {
		return null;
	}
}

/**
 * Renders all non-TEST story exports of a module at their default args.
 *
 * @param source — full story file source (read from a git tag)
 * @param defaults — component input defaults (name → value), used by generateInputs
 * @param max — cap on number of templates returned
 * @param loadSibling — reads the files next to the story, so that the helpers they export are evaluated too
 * @returns deduped rendered templates, or null if evaluation produced nothing usable
 */
export function renderStoryTemplates(source: string, defaults: Map<string, string>, max = 5, loadSibling?: SiblingLoader): string[] | null {
	const mod = evaluateModule(source, defaults, loadSibling);
	if (!mod) return null;

	const storyExports = Object.entries(mod.exports).filter(([name, val]) => name !== 'default' && !/TEST$/.test(name) && val && typeof val === 'object');

	const candidates: [string, any][] = storyExports.length > 0 ? storyExports : [['_meta', mod.meta]];

	const seen = new Set<string>();
	const templates: string[] = [];
	for (const [, story] of candidates) {
		const tpl = renderTemplate(mod.meta, story);
		if (!tpl) continue;
		// A successful render must not leave raw interpolation behind.
		if (tpl.includes('${')) continue;
		const key = tpl.trim();
		if (seen.has(key)) continue;
		seen.add(key);
		templates.push(tpl);
		if (templates.length >= max) break;
	}

	return templates.length > 0 ? templates : null;
}

/**
 * Renders a single "basic" story template (used for the component's Basic Usage snippet).
 * Returns the first usable rendered template, or null.
 */
export function renderBasicStoryTemplate(source: string, defaults: Map<string, string>, loadSibling?: SiblingLoader): string | null {
	const templates = renderStoryTemplates(source, defaults, 1, loadSibling);
	return templates?.[0] ?? null;
}

/** Builds a name → default-value map from a component's extracted inputs (quotes stripped). */
export function buildInputDefaults(inputs: { propName: string; bindingName: string; default?: string }[]): Map<string, string> {
	const map = new Map<string, string>();
	for (const inp of inputs) {
		if (inp.default === undefined) continue;
		const value = unquote(inp.default);
		map.set(inp.propName, value);
		map.set(inp.bindingName, value);
	}
	return map;
}
