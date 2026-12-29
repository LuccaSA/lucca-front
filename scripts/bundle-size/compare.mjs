// Compares two reports of measure.mjs and prints the differences as markdown.
//
//   node scripts/bundle-size/compare.mjs <base.json> <head.json>
import { readFileSync } from 'node:fs';

import { renderComparison } from './report.mjs';

const [base, head] = process.argv.slice(2);
if (!base || !head) {
	console.error('Usage: node scripts/bundle-size/compare.mjs <base.json> <head.json>');
	process.exit(1);
}
const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
console.log(renderComparison(read(base), read(head)));
