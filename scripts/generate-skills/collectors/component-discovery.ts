/**
 * Dynamic component discovery — builds the component list from Storybook index.json
 * instead of relying on a static component-map.json.
 *
 * Components are auto-discovered from the Storybook index:
 *   - slug, category, storybookSlug come from the index grouping
 *   - ngPackage is auto-detected by scanning `packages/ng/` in the git tag
 *   - zeroheightPagePath comes from an optional metadata file
 *
 * This replaces the need for a manually maintained component-map.json.
 */

import { listDirsAtTag } from './git-snapshot';
import fs from 'fs';
import path from 'path';
import { ComponentEntry, StorybookGroup, VersionConfig } from '../types';
import { belongsToStoryFamily, storyFamilyRoot } from './storybook';

// ─── Optional metadata map ──────────────────────────────────────────────────

export interface ComponentMetadata {
	/** ZeroHeight page path segment, e.g. "098404-button". */
	zeroheightPagePath?: string;
	/** Override ngPackage name (for irregular slug → package mappings).
	 * May be a secondary entrypoint path with a slash, e.g. "forms/phone-number-input". */
	ngPackageOverride?: string;
	/** Restrict the extracted API to these selectors (scope one component out of a multi-component package). */
	ngSelectors?: string[];
	/** SCSS component folder under `packages/scss/src/components`, e.g. "userTile". Only needed when neither
	 * `ngPackage` nor the slug resolves to it — the Angular entrypoint and the SCSS folder often differ.
	 * `""` states there is no SCSS counterpart, which silences the resolution warning. */
	scssComponent?: string;
	/** Storybook title of the component's story family, e.g. "Documentation/Forms/Checkbox". Opt-in, and only
	 * needed when two genuinely different components collapse into one group — stating it discards the
	 * stories of the other family. Leave unset: grouping several families of the *same* component together
	 * is the useful default (`Documentation/Forms/Date2/DateInput` and `.../Fields/DateInput/Angular`).
	 * On an entry with no Storybook group of its own but an Angular entrypoint, it also names the group to
	 * take stories from: the first group holding a story of that family (`calendar2` in `calendar`). */
	storybookFamily?: string;
	/** Storybook titles of every story family the page shows, e.g. `["Documentation/Structure/Box",
	 * "Documentation/Structure/BoxDisclosure"]`, when the component is documented under several names. The
	 * first one gives the Storybook link. Replaces the component's own group, so list its family too. */
	storybookFamilies?: string[];
	/** One line, in English, on what the component is for. Rendered at the top of `<slug>.md` and next to
	 * its link in `llms.txt`, where an agent picks a component before opening any page. */
	description?: string;
}

export type MetadataMap = Record<string, ComponentMetadata>;

const METADATA_PATH = path.join(__dirname, '..', 'component-metadata.json');

export function loadMetadataMap(): MetadataMap {
	if (!fs.existsSync(METADATA_PATH)) return {};
	try {
		return JSON.parse(fs.readFileSync(METADATA_PATH, 'utf-8'));
	} catch {
		return {};
	}
}

// ─── ngPackage discovery ─────────────────────────────────────────────────────

/**
 * Lists all ng package directory names at a given git tag.
 * Returns a Set of hyphenated names like "horizontal-navigation", "button", etc.
 */
export function listNgPackages(tag: string): Set<string> {
	try {
		const names = new Set<string>();
		for (const entry of listDirsAtTag(tag, 'packages/ng')) {
			const trimmed = entry.replace(/\/$/, '').trim();
			if (trimmed && !trimmed.includes('.')) {
				names.add(trimmed);
			}
		}
		return names;
	} catch {
		return new Set();
	}
}

/**
 * Slug → ngPackage resolution strategies (in order of priority):
 * 1. Exact match: slug === package name (e.g., "button" → "button")
 * 2. Hyphenated match: slug "horizontalnavigation" → package "horizontal-navigation"
 * 3. Metadata override: explicit mapping in component-metadata.json
 */
export function resolveNgPackage(slug: string, ngPackages: Set<string>, metadata?: ComponentMetadata): string | undefined {
	// 1. Metadata override (highest priority)
	if (metadata?.ngPackageOverride) {
		const override = metadata.ngPackageOverride;
		// Secondary entrypoint (e.g. "forms/phone-number-input"): not a top-level package dir, so trust it
		// as-is — extractPackageAPI resolves its public-api.ts via git and degrades to no API if absent.
		if (override.includes('/')) return override;
		return ngPackages.has(override) ? override : undefined;
	}

	// 2. Exact match
	if (ngPackages.has(slug)) return slug;

	// 3. Slug is concatenated, package is hyphenated
	// Try inserting hyphens at word boundaries
	for (const pkg of ngPackages) {
		const compacted = pkg.replace(/-/g, '');
		if (compacted === slug) return pkg;
	}

	return undefined;
}

// ─── Metadata lookup helpers ────────────────────────────────────────────────

/**
 * Finds metadata for a slug, trying both exact and compact (no hyphens) forms.
 * Handles mismatch between Storybook slugs and metadata keys (e.g., "errorpage" ↔ "error-page").
 */
function findMetadata(slug: string, metadata: MetadataMap): ComponentMetadata | undefined {
	if (metadata[slug]) return metadata[slug];
	const slugCompact = slug.replace(/-/g, '');
	for (const [key, value] of Object.entries(metadata)) {
		if (key.replace(/-/g, '') === slugCompact) return value;
	}
	return undefined;
}

// ─── Main discovery ──────────────────────────────────────────────────────────

export interface DiscoveredComponent {
	slug: string;
	entry: ComponentEntry;
}

/**
 * Builds the component list dynamically from a Storybook index + git tag.
 *
 * @param storybookMap - The grouped storybook index (already fetched)
 * @param version - Version config for git tag access
 * @param metadata - The component metadata map, `component-metadata.json` by default
 * @returns Array of discovered components with their entries
 */
export function discoverComponents(storybookMap: Map<string, StorybookGroup>, version: VersionConfig, metadata: MetadataMap = loadMetadataMap()): DiscoveredComponent[] {
	const ngPackages = listNgPackages(version.source);

	console.log(`  🔍 Discovery: ${storybookMap.size} Storybook groups, ${ngPackages.size} ng packages, ${Object.keys(metadata).length} metadata entries`);

	const components: DiscoveredComponent[] = [];
	const seenCompact = new Set<string>();
	let skipped = 0;

	// Storybook slugs that are legacy or contextual stories, not standalone components.
	// They duplicate a real component under a different slug.
	const EXCLUDED_SLUGS = new Set([
		'radio', // Legacy "Textfield Legacy/Radio" — use radiofield instead
		'switch', // Isolated "Forms/Switch/Basic" — use switchfield instead
		'icon', // Contextual "Texts/Label/Icon" — use icons instead
	]);

	// Phase 1: Discover from Storybook groups
	for (const [sbSlug, group] of storybookMap) {
		if (EXCLUDED_SLUGS.has(sbSlug)) {
			skipped++;
			continue;
		}

		const meta = findMetadata(sbSlug, metadata);
		const ngPackage = resolveNgPackage(sbSlug, ngPackages, meta);

		// Filter: only include groups that are real components
		const isRealComponent = !!ngPackage || !!meta;
		if (!isRealComponent) {
			skipped++;
			continue;
		}

		// Deduplicate by compact form
		const compact = sbSlug.replace(/-/g, '');
		if (seenCompact.has(compact)) {
			console.warn(`     ⚠️  Compact collision: "${sbSlug}" collides with existing slug (compact: ${compact})`);
			continue;
		}
		seenCompact.add(compact);

		const entry: ComponentEntry = {
			storybookSlug: sbSlug,
			storybookPath: group.docsEntry?.title,
			storybookFamily: meta?.storybookFamily,
			storybookFamilies: meta?.storybookFamilies,
			category: group.category,
			ngPackage,
			ngSelectors: meta?.ngSelectors,
			scssComponent: meta?.scssComponent,
			zeroheightPagePath: meta?.zeroheightPagePath,
			description: meta?.description,
		};

		components.push({ slug: sbSlug, entry });
	}

	// Phase 2: Add metadata-only entries (not in Storybook for this version).
	// Require ngPackage: without Storybook presence, ngPackage proves the component exists in this version.
	let metadataSkipped = 0;
	for (const [slug, meta] of Object.entries(metadata)) {
		const compact = slug.replace(/-/g, '');
		if (seenCompact.has(compact)) continue;

		const ngPackage = resolveNgPackage(slug, ngPackages, meta);
		if (!ngPackage) {
			metadataSkipped++;
			console.log(`     ℹ️  metadata-only "${slug}" ignoré (pas de ngPackage pour cette version)`);
			continue;
		}
		seenCompact.add(compact);

		// A component whose stories share a Storybook group with another one (calendar2 in the calendar
		// group) borrows that group through its storybookFamily.
		const familyRoot = meta.storybookFamily ? storyFamilyRoot(meta.storybookFamily) : null;
		const borrowed = familyRoot ? [...storybookMap.values()].find(({ stories }) => stories.some(({ title }) => belongsToStoryFamily(title, familyRoot))) : undefined;
		const entry: ComponentEntry = {
			storybookSlug: borrowed?.slug,
			storybookFamily: meta.storybookFamily,
			storybookFamilies: meta.storybookFamilies,
			category: borrowed?.category ?? 'Unknown',
			ngPackage,
			ngSelectors: meta.ngSelectors,
			scssComponent: meta.scssComponent,
			zeroheightPagePath: meta.zeroheightPagePath,
			description: meta.description,
		};

		components.push({ slug, entry });
	}

	// Sort for deterministic output
	components.sort((a, b) => a.slug.localeCompare(b.slug));

	// Stats
	const withNg = components.filter((c) => c.entry.ngPackage).length;
	const withZh = components.filter((c) => c.entry.zeroheightPagePath).length;
	if (metadataSkipped > 0) {
		console.log(`  🚫 ${metadataSkipped} metadata-only entries sans ngPackage ignorées (composant absent de cette version)`);
	}
	console.log(`  📊 ${components.length} composants (${skipped} groupes Storybook ignorés)`);
	console.log(`     ${withNg} avec API Angular, ${withZh} avec ZeroHeight`);

	return components;
}
