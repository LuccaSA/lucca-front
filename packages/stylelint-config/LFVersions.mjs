import { readFileSync } from 'node:fs';

/**
 * Normalise a version to a patch version.
 * e.g. `22.0` → `22.0.0`
 *
 * Used on both sides: LFVersions keys (built from milestone titles) and lookups.
 *
 * @param {string} version - Dot-separated LF version
 * @return {string}
 */
export function normalizeVersion(version) {
	return version.split('.').length === 2 ? `${version}.0` : version;
}

/**
 * Due date of every LF milestone, keyed by normalised version.
 * Read synchronously from LFVersions.json, generated before publishing by generateLFVersions.mjs:
 * the config must load without any request nor top-level await, as Stylelint may require() it.
 *
 * @type {Record<string, string>}
 */
let LFVersions = {};

try {
	LFVersions = JSON.parse(readFileSync(new URL('./LFVersions.json', import.meta.url), 'utf8'));
} catch (e) {
	// Without the file, messages only lose their dates
}

export default LFVersions;
