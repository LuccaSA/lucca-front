// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import storybook from 'eslint-plugin-storybook';

import eslint from '@eslint/js';
import globals from 'globals';
import angular from 'angular-eslint';
import localRules, { createDeprecatedClassesConfig } from './packages/eslint-plugin/index.ts';
import LFDeprecatedSelectors from './packages/stylelint-config/LFDeprecatedSelectors.mjs';
import { getDisallowedData, getSeverity } from './packages/stylelint-config/stylelintForLF.mjs';
import prettier from 'eslint-plugin-prettier/recommended';
import typescript from 'typescript-eslint';
import { defineConfig } from 'eslint/config';

// Ready-made deprecated/deleted class rules block, fed the stylelint deprecation list (single source
// of truth), its message formatter, and its warn-until-deleted severity policy. The plugin's factory
// applies the version-aware split; inside this repo getSeverity() returns 'warning' for everything
// (scss version 0.0.0), so both buckets stay warnings here.
const deprecatedClassesConfig = createDeprecatedClassesConfig({
	deprecations: LFDeprecatedSelectors,
	buildMessage: (deprecations, matchedSelector) => getDisallowedData(deprecations, matchedSelector).message,
	isDeleted: (entry) => getSeverity(entry) === 'error',
});

export default defineConfig(
	{
		ignores: [
			'dist/',
			'.storybook/**',
			'**/schematics/**/tests/',
			'node_modules/',
			'.angular/',
			'vitest.config.ts',
			'vitest.shared-config.ts',
			// schematics && stories can be strictified
			'packages/ng/schematics/**/*.ts',
			'stories/**/*.ts',
			// scenarios app: the host page is no Angular template, Playwright outputs are generated
			'apps/scenarios/src/index.html',
			'apps/scenarios/playwright-report/',
			'apps/scenarios/test-results/',
		],
	},
	{
		linterOptions: {
			reportUnusedDisableDirectives: true,
		},
	},
	{
		files: ['**/*.ts'],
		extends: [eslint.configs.recommended, ...typescript.configs.recommendedTypeChecked, ...angular.configs.tsRecommended],
		processor: angular.processInlineTemplates,
		languageOptions: {
			parserOptions: {
				projectService: true,
				tsconfigRootDir: import.meta.dirname,
			},
		},
		rules: {
			// Eslint Rules
			curly: 'error',
			'max-classes-per-file': 'off',
			'no-console': ['error', { allow: ['warn', 'error'] }],
			'no-irregular-whitespace': ['error', { skipStrings: true, skipTemplates: true }],
			'quote-props': ['error', 'as-needed'],
			'space-before-function-paren': [
				'error',
				{
					anonymous: 'never',
					asyncArrow: 'always',
					named: 'never',
				},
			],

			// Typescript Eslint Plugin Rules

			// Would be nice to have these three but requires refactoring of old code
			'@typescript-eslint/no-redundant-type-constituents': 'off',
			'@typescript-eslint/no-base-to-string': 'off',
			'@typescript-eslint/no-unsafe-enum-comparison': 'off',

			'@typescript-eslint/no-unnecessary-condition': 'off',
			'@typescript-eslint/no-unused-expressions': 'error',
			'no-constant-condition': ['error', { checkLoops: false }],
			'@angular-eslint/no-uncalled-signals': 'error',

			// This one is from Angular 20, we'll remove it eventually but legacy code makes it hard to do
			'@angular-eslint/prefer-inject': 'off',
			'@angular-eslint/prefer-on-push-component-change-detection': 'error',

			'@typescript-eslint/explicit-function-return-type': 'off',
			'@typescript-eslint/explicit-module-boundary-types': 'off', // on aimerait bien dire oui sauf pour void
			'@typescript-eslint/naming-convention': [
				'error',
				{
					selector: 'enumMember',
					format: ['PascalCase', 'camelCase', 'UPPER_CASE'],
				},
			],
			'@typescript-eslint/no-restricted-imports': [
				'error',
				{
					paths: ['rxjs/Rx', '@lucca-front/ng'],
					patterns: [
						{
							regex: 'dist\/ng',
							message: 'Use @lucca-front/ng/* instead.',
						},
						{
							regex: '(\.\.\/)*packages\/ng',
							message: 'Use @lucca-front/ng/* instead.',
						},
					],
				},
			],
			'@typescript-eslint/no-unused-vars': [
				'error',
				{
					args: 'all',
					argsIgnorePattern: '^_',
					caughtErrors: 'all',
					caughtErrorsIgnorePattern: '^_',
					destructuredArrayIgnorePattern: '^_',
					varsIgnorePattern: '^_',
					ignoreRestSiblings: true,
				},
			],
			'@typescript-eslint/quotes': ['error', 'single', { avoidEscape: true, allowTemplateLiterals: true }],
			'@typescript-eslint/unbound-method': 'off',

			// Angular Plugin rules
			'@angular-eslint/component-selector': [
				'error',
				{
					type: ['element', 'attribute'],
					prefix: 'lu',
					style: 'kebab-case',
				},
			],
			'@angular-eslint/directive-selector': [
				'error',
				{
					type: 'attribute',
					prefix: 'lu',
					style: 'camelCase',
				},
			],
			'@angular-eslint/no-host-metadata-property': 'off',
			'@angular-eslint/no-input-rename': 'off',
		},
	},
	{
		files: ['**/*.ts'],
		plugins: {
			'@lucca-front': localRules,
		},
		rules: {
			'@lucca-front/ts-error': 'warn',
			'@typescript-eslint/no-unsafe-assignment': 'warn',
			'@typescript-eslint/no-unsafe-return': 'warn',
			'@typescript-eslint/no-unsafe-member-access': 'warn',
			'@typescript-eslint/no-unsafe-call': 'warn',
		},
	},
	{
		files: ['**/*.spec.ts', '**/*.spec.*.ts'],
		rules: {
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off',
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-return': 'off',
			'@typescript-eslint/no-unsafe-argument': 'off',
			'@typescript-eslint/no-unnecessary-type-assertion': 'off',
		},
	},
	deprecatedClassesConfig,
	{
		files: ['**/*.html'],
		extends: [...angular.configs.templateRecommended],
		rules: {
			'@angular-eslint/template/button-has-type': 'error',
			'@angular-eslint/template/prefer-self-closing-tags': 'error',
			'@angular-eslint/template/prefer-control-flow': 'error',
		},
	},
	// Scenarios app: a consuming application, its own selectors use the `app` prefix
	{
		files: ['apps/scenarios/**/*.ts'],
		rules: {
			'@angular-eslint/component-selector': ['error', { type: 'element', prefix: 'app', style: 'kebab-case' }],
			'@angular-eslint/directive-selector': ['error', { type: 'attribute', prefix: 'app', style: 'camelCase' }],
		},
	},
	// Storybook
	{
		files: ['stories/**/*.ts'],
		rules: {
			'@angular-eslint/component-selector': 'off',
			'@angular-eslint/directive-selector': 'off',
			// TODO A lot of issues currently so a lot of rules are turned off. Would be nice to enable them but requires a lot of fixes
			'@typescript-eslint/no-empty-object-type': 'off', // Remove this line to kill empty interfaces (long work)
			'@typescript-eslint/no-explicit-any': 'off',
			'@typescript-eslint/no-floating-promises': 'off',
			'@typescript-eslint/restrict-template-expressions': 'off',
			'@typescript-eslint/no-unsafe-argument': 'off',
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/no-unsafe-declaration-merging': 'off', // This one seems really bad
			'@typescript-eslint/no-unsafe-member-access': 'off',
			'@typescript-eslint/no-unused-vars': 'off',
			'@angular-eslint/template/button-has-type': 'off',
		},
	},
	{
		files: ['stories/**/*.html'],
		rules: {
			'@angular-eslint/template/prefer-self-closing-tags': 'off',
			// TODO A lot of issues currently so a lot of rules are turned off. Would be nice to enable them but requires a lot of fixes
			'@angular-eslint/template/button-has-type': 'off',
			// Stories deliberately showcase deprecated classes (QA pages, migration docs): ~137 occurrences
			'@lucca-front/no-deprecated-classes': 'off',
			'@lucca-front/no-deleted-classes': 'off',
		},
	},
	// Scripts: the llms-skill publisher is plain Node ESM, so the TypeScript blocks above
	// never reach them — without this they ship unlinted.
	{
		files: ['scripts/llms-skill/**/*.mjs'],
		extends: [eslint.configs.recommended],
		languageOptions: {
			ecmaVersion: 2023,
			sourceType: 'module',
			globals: globals.node,
		},
		rules: {
			'no-console': 'off',
		},
	},
	// Scripts: generate-skills is tooling code, downgrade strict rules to warn
	{
		files: ['scripts/generate-skills/**/*.ts'],
		rules: {
			'no-console': 'warn',
			'@typescript-eslint/no-explicit-any': 'warn',
			'@typescript-eslint/no-unused-vars': 'warn',
			'@typescript-eslint/no-unsafe-argument': 'warn',
			'@typescript-eslint/restrict-template-expressions': 'warn',
			'@typescript-eslint/require-await': 'warn',
		},
	},
	prettier,
	storybook.configs['flat/recommended'],
);
