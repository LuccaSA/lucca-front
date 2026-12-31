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
	const chunkSizes = new Map();
	const sizeOfChunk = (output) => {
		if (!chunkSizes.has(output)) {
			const code = readOutput(output);
			chunkSizes.set(output, { raw: code.length, gzip: gzipSync(code, { level: 9 }).length });
		}
		return chunkSizes.get(output);
	};

	const sizes = {};
	for (const [output, { entryPoint }] of Object.entries(metafile.outputs)) {
		const entrypoint = files.get(entryPoint);
		if (entrypoint) {
			// Each chunk is a separate file, compressed on its own
			const chunks = staticChunks(metafile, output).map(sizeOfChunk);
			const sum = (key) => chunks.reduce((total, chunk) => total + chunk[key], 0);
			sizes[entrypoint] = { raw: sum('raw'), gzip: sum('gzip') };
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
	return [...chunks];
}
