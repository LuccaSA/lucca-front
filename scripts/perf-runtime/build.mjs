import { cpSync } from 'node:fs';
import { join } from 'node:path';

import { buildWorkspace, createWorkspace, root } from '../bundle-size/workspace.mjs';

/** Compiles the measured application against the packages of `dist`. Returns the folder to serve. */
export async function buildApp(dist) {
	const workspace = createWorkspace(dist, ['ng', 'prisme', 'icons', 'scss']);
	cpSync(join(root, 'scripts/perf-runtime/app'), join(workspace, 'src'), { recursive: true });
	await buildWorkspace(workspace, {
		index: 'src/index.html',
		styles: ['src/styles.scss'],
		polyfills: ['zone.js'],
		stylePreprocessorOptions: { includePaths: ['node_modules'] },
	});
	return join(workspace, 'out/browser');
}
