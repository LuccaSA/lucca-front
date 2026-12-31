import { execFile } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Built packages an application can install, by folder of dist/ */
export const PACKAGES = { ng: '@lucca-front/ng', prisme: '@lucca/prisme', icons: '@lucca-front/icons', scss: '@lucca-front/scss' };

/**
 * Temporary Angular application with the packages of `dist` installed, removed when the process exits.
 * It sits inside the repository, so that third-party dependencies resolve from its node_modules.
 */
export function createWorkspace(dist, folders) {
	mkdirSync(join(root, 'dist'), { recursive: true });
	const workspace = mkdtempSync(join(root, 'dist', '.perf-'));
	process.on('exit', () => rmSync(workspace, { recursive: true, force: true }));
	mkdirSync(join(workspace, 'src'), { recursive: true });

	for (const folder of folders) {
		const source = join(dist, folder);
		if (!existsSync(join(source, 'package.json'))) {
			throw new Error(`${source} is not a built package: run \`npm run build:ng\` and \`npm run build:remaining\` first.`);
		}
		cpSync(source, join(workspace, 'node_modules', PACKAGES[folder]), { recursive: true });
	}
	return workspace;
}

/** Production build of `src/main.ts`, into `out/browser`. Returns the esbuild metafile. */
export async function buildWorkspace(workspace, options, env = {}) {
	const writeJson = (file, content) => writeFileSync(join(workspace, file), JSON.stringify(content, null, '\t'));
	writeJson('package.json', { private: true });
	writeJson('tsconfig.json', {
		compilerOptions: {
			target: 'ES2022',
			module: 'preserve',
			moduleResolution: 'bundler',
			lib: ['ES2022', 'dom'],
			experimentalDecorators: true,
			importHelpers: true,
			useDefineForClassFields: false,
			skipLibCheck: true,
			types: [],
		},
		angularCompilerOptions: { strictTemplates: true },
		files: ['src/main.ts'],
	});
	const build = {
		builder: '@angular/build:application',
		options: {
			browser: 'src/main.ts',
			tsConfig: 'tsconfig.json',
			outputPath: 'out',
			optimization: true,
			outputHashing: 'none',
			statsJson: true,
			...options,
		},
	};
	writeJson('angular.json', {
		version: 1,
		cli: { analytics: false, cache: { enabled: false } },
		projects: { app: { root: '', projectType: 'application', architect: { build } } },
	});

	await promisify(execFile)(process.execPath, [createRequire(import.meta.url).resolve('@angular/cli/bin/ng.js'), 'build', 'app'], {
		cwd: workspace,
		env: { ...process.env, NG_CLI_ANALYTICS: 'false', ...env },
	}).catch(({ stdout, stderr }) => {
		throw new Error(`${stdout}\n${stderr}`);
	});

	const metafile = JSON.parse(readFileSync(join(workspace, 'out/browser-stats.json'), 'utf8'));
	const fromSources = Object.keys(metafile.inputs).filter((input) => /(^|\/)packages\/(ng|prisme|icons|scss)\//.test(input));
	if (fromSources.length) {
		throw new Error(`Sources of the repository were bundled instead of the built packages:\n${fromSources.join('\n')}`);
	}
	return metafile;
}
