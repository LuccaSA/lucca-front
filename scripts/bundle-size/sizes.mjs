import { gzipSync } from 'node:zlib';

/**
 * Size of each entrypoint with everything it needs to run: its chunk and the ones it statically imports.
 * Lazy chunks are left out, an application only downloads them on demand.
 *
 * @param metafile esbuild metafile of the build
 * @param files source file → entrypoint name
 * @param readOutput returns the content of an output, as a Buffer
 */
export function sizeOfEntrypoints(metafile, files, readOutput) {
	const contents = new Map();
	const read = (output) => {
		if (!contents.has(output)) {
			contents.set(output, readOutput(output));
		}
		return contents.get(output);
	};

	const sizes = {};
	for (const [output, { entryPoint }] of Object.entries(metafile.outputs)) {
		const entrypoint = files.get(entryPoint);
		if (entrypoint) {
			const code = Buffer.concat(staticChunks(metafile, output).map(read));
			sizes[entrypoint] = { raw: code.length, gzip: gzipSync(code, { level: 9 }).length };
		}
	}

	const missing = [...files.values()].filter((entrypoint) => !sizes[entrypoint]);
	if (missing.length) {
		throw new Error(`No output found for ${missing.join(', ')}`);
	}
	return Object.fromEntries(Object.entries(sizes).sort(([a], [b]) => (a < b ? -1 : 1)));
}

function staticChunks(metafile, entry) {
	const chunks = new Set([entry]);
	for (const chunk of chunks) {
		for (const { path, kind, external } of metafile.outputs[chunk].imports) {
			if (kind === 'import-statement' && !external) {
				chunks.add(path);
			}
		}
	}
	// Chunk names carry a content hash: the order must not depend on it, gzip is sensitive to it
	const firstInput = (chunk) => Object.keys(metafile.outputs[chunk].inputs).sort()[0] ?? '';
	return [...chunks].sort((a, b) => (firstInput(a) < firstInput(b) ? -1 : 1));
}
