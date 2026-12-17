/**
 * Per-component changelog writer.
 *
 * Builds a cumulative, per-component changelog as a **structural API diff** between consecutive
 * stable release tags (sourced from git, layout-agnostic), up to the target version. Versions
 * with no API change are omitted. An optional ZeroHeight prose section is appended as a
 * "release notes" layer.
 *
 * Output is SECTION-LEVEL markdown (### entries, no H1) embedded by the component template as
 * the trailing `## Changelog` section of:
 *   <version>/references/components/<slug>/<slug>.md
 *
 * NOTE: a per-entry commit/compare link (escape hatch) is intentionally deferred — v1 is the
 * structural diff only.
 */

import { PackageAPI, VersionConfig } from '../types';
import { extractPackageAPI } from '../collectors/ast-extractor';
import { diffPackageApi } from '../collectors/api-diff';
import { resolveVersion, listStableTags, compareTags, previousMajorLastStableTag } from '../version-config';

/** Run-level cache: each (ngPackage, selectors, tag) API is extracted once, reused across target versions. */
const apiCache = new Map<string, PackageAPI | null>();

/** Extracts (with run-level cache) a package's API at a git tag. Shared with fixes-writer. */
export function getApiAtTag(ngPackage: string, tag: string, selectorFilter?: string[]): PackageAPI | null {
	const key = `${ngPackage}|${(selectorFilter ?? []).join(',')}@${tag}`;
	const cached = apiCache.get(key);
	if (cached !== undefined) return cached;

	let api: PackageAPI | null = null;
	try {
		api = extractPackageAPI(ngPackage, resolveVersion(tag), true, selectorFilter); // silent: tag-walk misses are expected (component not yet introduced)
	} catch {
		api = null;
	}
	apiCache.set(key, api);
	return api;
}

export interface ChangelogInput {
	slug: string;
	/** ng package name, or null for CSS-only components (no API to diff). */
	ngPackage: string | null;
	/** Restrict the diff to these selectors (scope one component out of a multi-component package). */
	ngSelectors?: string[];
	version: VersionConfig;
	/** Optional ZeroHeight prose changelog (release-notes layer). */
	zhProse?: string | null;
}

/**
 * Builds the cumulative per-component changelog markdown, or null if there is nothing to write
 * (no API history and no ZH prose).
 */
export function buildComponentChangelog(input: ChangelogInput): string | null {
	const { slug, ngPackage, ngSelectors, version, zhProse } = input;

	const entries: { version: string; lines: string[] }[] = [];

	let baselineTag: string | null = null;

	if (ngPackage) {
		// Real stable release tags of this major, up to (and including) the target version.
		const tags = listStableTags(version.major).filter((t) => compareTags(t, version.tag) <= 0);

		// Baseline: the API as it stood at the end of the previous major. Without it the walk
		// starts empty and the major's first tag reads "Composant introduit" for every component
		// that already existed — 119 of 128 pages on the 22.0 skill, where v22.0.0 is the only tag.
		// A skill that follows the code pins it (versions.json), so a maintenance tag of the previous major
		// does not rewrite its pages.
		baselineTag = version.sinceTag !== undefined ? version.sinceTag : previousMajorLastStableTag(version.major);
		let prevApi: PackageAPI | null = baselineTag ? getApiAtTag(ngPackage, baselineTag, ngSelectors) : null;
		let seen = prevApi !== null;
		for (const tag of tags) {
			const api = getApiAtTag(ngPackage, tag, ngSelectors);
			if (!api && !seen) continue; // component not introduced yet at this tag

			const delta = diffPackageApi(prevApi, api);
			if (delta.lines.length > 0) {
				entries.push({ version: tag.replace(/^v/, ''), lines: delta.lines });
			}
			prevApi = api;
			if (api) seen = true;
		}
	}

	if (entries.length === 0 && !(zhProse && zhProse.trim())) return null;

	let md = '';

	if (entries.length > 0) {
		const since = baselineTag ? `depuis \`${baselineTag}\` ` : '';
		md += `> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, ${since}jusqu'à \`${version.tag}\`. Les versions sans changement d'API sont omises.\n\n`;
		// Newest first.
		for (const e of entries.reverse()) {
			md += `### ${e.version}\n\n${e.lines.join('\n')}\n\n`;
		}
	} else if (ngPackage) {
		md += baselineTag ? `_Aucun changement d'API entre ${baselineTag} et ${version.tag}._\n\n` : `_Aucun changement d'API détecté sur l'historique stable jusqu'à ${version.tag}._\n\n`;
	}

	if (zhProse && zhProse.trim()) {
		// Demote ZH prose headings one level (### x.y.z → #### x.y.z) so they nest under the
		// "Notes de release" heading instead of reading as structural-diff siblings.
		const demoted = zhProse.trim().replace(/^(#{1,5})\s/gm, '#$1 ');
		md += `### Notes de release (ZeroHeight)\n\n${demoted}\n`;
	}

	return md.trim();
}
