#!/usr/bin/env node
// Entry point of the pr-todo skill: prints every table, computed in parallel.
import { extra } from './extra.mjs';
import { mine } from './mine.mjs';
import { review } from './review.mjs';

const [reviewTable, mineTable, extraTables] = await Promise.all([review(), mine(), extra()]);
console.log([reviewTable, mineTable, ...extraTables].join('\n\n'));
