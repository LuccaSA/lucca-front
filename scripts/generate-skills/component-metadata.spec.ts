import { readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';

const metadata: Record<string, unknown> = JSON.parse(readFileSync(join(__dirname, 'component-metadata.json'), 'utf8'));

describe('component-metadata.json', () => {
	it('holds one key per component, hyphens aside', () => {
		const keys = Object.keys(metadata);
		const aliases = keys.filter((key) => keys.some((other) => other !== key && other.replace(/-/g, '') === key.replace(/-/g, '')));

		expect(aliases).toEqual([]);
	});
});
