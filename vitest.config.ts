/// <reference types="vitest" />
import { mergeConfig } from 'vitest/config';

import { createBaseConfig } from './vitest.shared-config';

export default mergeConfig(createBaseConfig(__dirname), {
	root: __dirname,
	cacheDir: './node_modules/.vite',
	resolve: {
		tsconfigPaths: true,
	},
	test: {
		projects: [
			{
				// Main project: Angular components/specs on happy-dom (inherits the
				// base plugins, setup files and environment from createBaseConfig).
				extends: true,
				test: {
					name: 'lucca-front',
					include: ['packages/**/*.spec.ts', 'packages/**/*.spec.*.ts', 'stories/**/*.spec.ts'],
					exclude: ['**/node_modules/**', '**/schematics/**/*.spec.ts'],
				},
			},
			{
				test: {
					name: 'typecheck',
					globals: true,
					typecheck: {
						enabled: true,
						only: true,
						include: ['packages/prisme/**/*.spec-d.ts'],
						tsconfig: './packages/prisme/tsconfig.spec.json',
					},
				},
			},
			// Schematics project: runs the `ng add`/`ng update` migration specs in a
			// Node environment with a ts-node loader (see vitest.schematics.config.ts).
			'./vitest.schematics.config.ts',
			{
				// Plain Node ESM scripts: deliberately not extending the Angular base config.
				test: {
					name: 'node-scripts',
					environment: 'node',
					include: ['scripts/{bundle-size,llms-skill,perf-runtime,release}/**/*.spec.mjs'],
				},
			},
			// Skills generator project: pure Node specs for scripts/generate-skills
			// (see vitest.generate-skills.config.ts).
			'./vitest.generate-skills.config.ts',
		],
	},
});
