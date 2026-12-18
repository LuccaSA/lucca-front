import { FileEntry, Tree } from '@angular-devkit/schematics';

// Dependencies, build outputs and tool caches: migrating or reporting their files would touch generated code, not the project's sources.
const IGNORED_FOLDERS = new Set(['node_modules', 'dist', 'out-tsc', 'coverage', '.angular', '.nx']);

/**
 * Whether a path visited in the tree lies in a folder that migrations must skip (dependencies, build outputs, caches).
 */
export function isIgnoredPath(path: string): boolean {
	return path.split('/').some((segment) => IGNORED_FOLDERS.has(segment));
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
