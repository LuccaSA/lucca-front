import fs from 'fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MetadataMap } from './collectors/component-discovery';
import { syncMetadata } from './sync-metadata';

vi.mock('./collectors/component-discovery', async (importOriginal) => ({
	...(await importOriginal<typeof import('./collectors/component-discovery')>()),
	// The calendar entry as it was before #5898: it held the ZeroHeight Calendar page, which documents lu-calendar2.
	loadMetadataMap: (): MetadataMap => ({
		calendar: { zeroheightPagePath: '76c144', ngPackageOverride: 'date' },
		calendar2: { ngPackageOverride: 'date2' },
	}),
	listNgPackages: () => new Set(['date', 'date2']),
}));

const version = { source: 'HEAD' } as Parameters<typeof syncMetadata>[1];

/** Runs the sync and returns the metadata it writes. */
function sync() {
	const write = vi.spyOn(fs, 'writeFileSync').mockImplementation(() => {});
	const result = syncMetadata(new Map(), version);
	const written: MetadataMap = JSON.parse(write.mock.calls[0][1] as string);
	return { result, written };
}

describe('syncMetadata', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe('a null entry of SLUG_TO_ZH_NAME', () => {
		it('removes the ZeroHeight page the entry had', () => {
			const { written } = sync();

			expect(written['calendar']).toEqual({ ngPackageOverride: 'date' });
		});

		it('does not warn that the component has no ZeroHeight page', () => {
			const { result } = sync();

			expect(result.warnings.filter((warning) => warning.startsWith('calendar:'))).toEqual([]);
		});

		it('leaves the page to the component the ZeroHeight name maps to', () => {
			const { written } = sync();

			expect(written['calendar2'].zeroheightPagePath).toBe('76c144');
		});
	});
});
