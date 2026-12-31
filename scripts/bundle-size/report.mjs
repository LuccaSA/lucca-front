/**
 * Below both differences, in bytes, an entrypoint is not reported: a single change can move the bundler helpers
 * shared by all of them by a few dozen bytes.
 */
const NOISE = { raw: 500, gzip: 100 };

const EMPTY = { raw: 0, gzip: 0 };

const kilobytes = (bytes) => `${(bytes / 1000).toFixed(1)} kB`;
const signed = (bytes) => `${bytes < 0 ? '−' : '+'}${kilobytes(Math.abs(bytes))}`;

function cell(before, after) {
	const delta = after - before;
	const percent = before && after ? ` (${delta < 0 ? '−' : '+'}${Math.abs((delta / before) * 100).toFixed(1)}%)` : '';
	return `${kilobytes(after)} | ${signed(delta)}${percent}`;
}

/** Markdown table of the entrypoints whose size changed, largest gzip difference first. */
export function renderComparison(base, head) {
	const names = [...new Set([...Object.keys(base), ...Object.keys(head)])];
	const changes = names
		.map((name) => ({
			name,
			before: base[name] ?? EMPTY,
			after: head[name] ?? EMPTY,
			status: !base[name] ? ' 🆕' : !head[name] ? ' 🗑️' : '',
		}))
		.filter(
			({ before, after, status }) =>
				status || Math.abs(after.raw - before.raw) >= NOISE.raw || Math.abs(after.gzip - before.gzip) >= NOISE.gzip,
		)
		.sort((a, b) => Math.abs(b.after.gzip - b.before.gzip) - Math.abs(a.after.gzip - a.before.gzip) || (a.name < b.name ? -1 : 1));

	const title = '### Bundle size\n';
	if (!changes.length) {
		return `${title}\nNo change on the ${names.length} entrypoints.`;
	}
	return [
		title,
		`${changes.length} of ${names.length} entrypoints changed. Sizes include their dependencies, except Angular and RxJS.\n`,
		'| Entrypoint | Gzip | Δ gzip | Raw | Δ raw |',
		'| --- | ---: | ---: | ---: | ---: |',
		...changes.map(
			({ name, before, after, status }) => `| \`${name}\`${status} | ${cell(before.gzip, after.gzip)} | ${cell(before.raw, after.raw)} |`,
		),
	].join('\n');
}
