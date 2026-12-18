import { FileEntry, Tree } from '@angular-devkit/schematics';
import { currentSchematicContext, IgnoreLib } from './lf-schematic-context';

// Dependencies are never the project's sources, even when the .gitignore does not list them.
const ALWAYS_IGNORED_FOLDER = 'node_modules';

// Without a root .gitignore: dependencies, build outputs and tool caches, wherever they are.
const FALLBACK_IGNORED_FOLDERS = new Set([ALWAYS_IGNORED_FOLDER, 'dist', 'out-tsc', 'coverage', '.angular', '.nx']);

// The root .gitignore of each tree, parsed once per run; `null` when the project has none.
const gitignores = new WeakMap<Tree, ReturnType<IgnoreLib> | null>();

/**
 * Whether a path visited in the tree must be skipped by migrations: dependencies, and what the project's root .gitignore
 * ignores (build outputs, caches…). Without a root .gitignore, the usual dependency, build and cache folders are skipped.
 * `currentSchematicContext.init()` must have been called first.
 */
export function isIgnoredPath(path: string, tree: Tree): boolean {
	const segments = path.split('/').filter(Boolean);
	if (segments.includes(ALWAYS_IGNORED_FOLDER)) {
		return true;
	}

	const gitignore = getGitignore(tree);
	return gitignore ? gitignore.ignores(segments.join('/')) : segments.some((segment) => FALLBACK_IGNORED_FOLDERS.has(segment));
}

function getGitignore(tree: Tree): ReturnType<IgnoreLib> | null {
	if (!gitignores.has(tree)) {
		const content = tree.read('.gitignore')?.toString();
		gitignores.set(tree, content === undefined ? null : currentSchematicContext.ignore().add(content));
	}

	return gitignores.get(tree) ?? null;
}

export function migrateFile(path: string, entry: Readonly<FileEntry> | null, tree: Tree, updater: (content: string) => string): void {
	if (!entry) {
		return;
	}

	const content = entry.content.toString();

	try {
		const newContent = updater(content);

		if (content !== newContent) {
			tree.overwrite(path, newContent);
		}
	} catch (error) {
		throw error instanceof Error ? new Error(`Failed to migrate ${path}:\n${error.message}`) : error;
	}
}
