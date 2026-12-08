#!/usr/bin/env node
// Entry point of the pr-todo skill: prints both tables, computed in parallel.
import { mine } from './mine.mjs';
import { review } from './review.mjs';

const [reviewTable, mineTable] = await Promise.all([review(), mine()]);
console.log(`${reviewTable}\n\n${mineTable}`);
