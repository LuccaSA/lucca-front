import { Gardener, gardeners, varieties, Variety } from '../harvest-planning/harvest-planning.data';

// Fictional seed catalog of the community garden: the varieties of the harvest planning, each with
// its sowing seasons, the gardener who looks after its seeds and the seeds left in stock. It is
// computed from the ids rather than drawn at random, so it never changes between runs.

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export const seasons: readonly Season[] = ['spring', 'summer', 'autumn', 'winter'];

const seasonLabels: Record<Season, string> = { spring: 'Printemps', summer: 'Été', autumn: 'Automne', winter: 'Hiver' };

export const seasonLabel = (season: Season): string => seasonLabels[season];

export interface CatalogVariety extends Variety {
	sowingSeasons: Season[];
	/** The gardener who looks after the seeds of the variety */
	referent: Gardener;
	/** Seeds left in stock, in grams */
	seedStock: number;
}

/** A handful of gardeners look after the seeds, the person using the app (id 42) among them. */
const referentIds = [42, 7, 113, 256, 301, 389, 450, 18, 77, 199];

const gardener = (id: number): Gardener => gardeners.find((item) => item.id === id)!;

export const catalog: CatalogVariety[] = varieties.map((variety) => {
	const firstSeason = seasons[(variety.id * 5) % seasons.length];
	const secondSeason = seasons[(variety.id * 5 + 1) % seasons.length];
	return {
		...variety,
		// One variety in three is sown over two seasons, listed in the order of the year
		sowingSeasons: seasons.filter((season) => season === firstSeason || (variety.id % 3 === 0 && season === secondSeason)),
		referent: gardener(referentIds[variety.id % referentIds.length]),
		seedStock: ((variety.id * 53) % 480) + 20,
	};
});

/** A page of the catalog, as the API answers it: the varieties of the page and the count of all the matching ones. */
export interface CatalogPage {
	items: CatalogVariety[];
	count: number;
}

export const catalogPageSize = 20;
