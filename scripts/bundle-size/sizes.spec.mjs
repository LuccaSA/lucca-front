import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

import { renderComparison } from './report.mjs';
import { sizeOfEntrypoints } from './sizes.mjs';

describe('sizeOfEntrypoints', () => {
	const link = (path, kind = 'import-statement', external = false) => ({ path, kind, external });
	const metafile = {
		outputs: {
			'a.js': {
				entryPoint: 'src/a.ts',
				inputs: { a: {} },
				imports: [link('shared.js'), link('lazy.js', 'dynamic-import'), link('rxjs', 'import-statement', true)],
			},
			'b.js': { entryPoint: 'src/b.ts', inputs: { b: {} }, imports: [] },
			'shared.js': { inputs: { shared: {} }, imports: [link('deep.js')] },
			'deep.js': { inputs: { deep: {} }, imports: [link('shared.js')] },
			'lazy.js': { inputs: { lazy: {} }, imports: [] },
		},
	};
	const contents = { 'a.js': 'a', 'b.js': 'bb', 'shared.js': 'cccc', 'deep.js': 'dddddddd', 'lazy.js': 'e'.repeat(100) };
	const read = (output) => Buffer.from(contents[output]);

	it('should count the static chunks once, without the lazy and external ones', () => {
		const sizes = sizeOfEntrypoints(
			metafile,
			new Map([
				['src/a.ts', 'A'],
				['src/b.ts', 'B'],
			]),
			read,
		);
		expect(sizes.A.raw).toBe(1 + 4 + 8);
		expect(sizes.B.raw).toBe(2);
	});

	it('should compress each chunk on its own', () => {
		const gzip = (output) => gzipSync(read(output), { level: 9 }).length;
		const sizes = sizeOfEntrypoints(metafile, new Map([['src/a.ts', 'A']]), read);
		expect(sizes.A.gzip).toBe(gzip('a.js') + gzip('shared.js') + gzip('deep.js'));
	});

	it('should fail when an entrypoint has no output', () => {
		expect(() => sizeOfEntrypoints(metafile, new Map([['src/c.ts', 'C']]), read)).toThrow('C');
	});
});

describe('renderComparison', () => {
	const size = (gzip) => ({ raw: gzip * 4, gzip });

	it('should ignore the differences under the noise', () => {
		expect(renderComparison({ a: size(10_000) }, { a: size(10_050) })).toContain('No change');
	});

	it('should report changed, added and removed entrypoints', () => {
		const report = renderComparison({ a: size(10_000), gone: size(500) }, { a: size(11_000), added: size(300) });
		expect(report).toContain('| `a` | 11.0 kB | +1.0 kB (+10.0%)');
		expect(report).toContain('`gone` 🗑️');
		expect(report).toContain('`added` 🆕');
	});
});
