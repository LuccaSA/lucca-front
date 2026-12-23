#!/usr/bin/env node
// Entry point of the review-pr-todo skill.
//   pr-todo.mjs                        every table, then how much happened since the last recap
//   pr-todo.mjs --recap [YYYY-MM-DD]   what happened since the last recap, or since the given date
import { parseArgs } from 'node:util';
import { extra } from './extra.mjs';
import { mine } from './mine.mjs';
import { recap, recapTeaser } from './recap.mjs';
import { review } from './review.mjs';

const { values, positionals } = parseArgs({ options: { recap: { type: 'boolean' } }, allowPositionals: true });

if (values.recap) {
	console.log(await recap(positionals[0]));
} else {
	const [reviewTable, mineTable, extraTables, teaser] = await Promise.all([review(), mine(), extra(), recapTeaser()]);
	console.log([reviewTable, mineTable, ...extraTables, teaser].filter(Boolean).join('\n\n'));
}
