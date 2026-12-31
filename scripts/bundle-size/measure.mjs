// Measures what each entrypoint of the built packages adds to the bundle of a consuming application.
//
//   npm run build:ng && npm run build:remaining
//   node scripts/bundle-size/measure.mjs --out dist/bundle-size.json [--dist <dir holding ng/, prisme/ and icons/>]
//
// The entrypoints are compiled by the application builder of Angular, in production mode: bundling dist/ng directly would
// count metadata that the Angular linker drops, component styles included.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { sizeOfEntrypoints } from './sizes.mjs';
import { buildWorkspace, createWorkspace, PACKAGES, root } from './workspace.mjs';

/** What every Angular application already ships. Any other dependency (CDK, date-fns, lexical…) counts in the size. */
const EXTERNALS = [
	'@angular/animations',
	'@angular/common',
	'@angular/core',
	'@angular/forms',
	'@angular/platform-browser',
	'@angular/router',
	'rxjs',
	'tslib',
];

const { values: args } = parseArgs({
	options: {
		dist: { type: 'string', default: join(root, 'dist') },
		out: { type: 'string', default: join(root, 'dist', 'bundle-size.json') },
	},
});
const dist = resolve(args.dist);
// The icons only bring types, but without them their workspace link would resolve @lucca/prisme to the sources
const workspace = createWorkspace(dist, ['ng', 'prisme', 'icons']);

const entrypoints = ['ng', 'prisme'].flatMap((folder) => {
	const { exports } = JSON.parse(readFileSync(join(dist, folder, 'package.json'), 'utf8'));
	return Object.keys(exports)
		.filter((path) => path !== '.' && path !== './package.json')
		.map((path) => `${PACKAGES[folder]}${path.slice(1)}`);
});

// One lazy chunk per entrypoint: a single build measures them all, code they share is split into common chunks
const files = new Map(entrypoints.map((entrypoint, index) => [`src/entry-${index}.ts`, entrypoint]));
for (const [file, entrypoint] of files) {
	writeFileSync(join(workspace, file), `export * from '${entrypoint}';\n`);
}
const imports = [...files.keys()].map((file) => `\t() => import('./${file.slice('src/'.length, -'.ts'.length)}'),`);
writeFileSync(join(workspace, 'src/main.ts'), `(globalThis as any).entrypoints = [\n${imports.join('\n')}\n];\n`);

// Merging chunks after the build would mix the code of unrelated entrypoints
const metafile = await buildWorkspace(workspace, { index: false, externalDependencies: EXTERNALS }, { NG_BUILD_OPTIMIZE_CHUNKS: 'false' });
const sizes = sizeOfEntrypoints(metafile, files, (output) => readFileSync(join(workspace, 'out/browser', output)));

const out = resolve(args.out);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, `${JSON.stringify(sizes, null, '\t')}\n`);
console.log(`${Object.keys(sizes).length} entrypoints measured: ${out}`);
