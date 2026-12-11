import { delay, http, HttpResponse } from 'msw';
import { CatalogPage, catalog, CatalogVariety } from './variety-catalog.data';

export const catalogUrl = '/api/varieties';

const normalize = (value: string): string =>
	value
		.normalize('NFD')
		.replace(/\p{Diacritic}/gu, '')
		.toLowerCase();

const byName = (variety1: CatalogVariety, variety2: CatalogVariety): number => variety1.name.localeCompare(variety2.name, 'fr');

/**
 * Catalog API of the scenario: `kind`, `sowingSeasons`, `referentId` and `search` filters, `sort` by name
 * (`name` or `-name`, catalog order otherwise), `paging` (`offset,limit`). It answers a page of varieties
 * and the count of all the varieties that match.
 */
export const varietyCatalogHandlers = [
	http.get(catalogUrl, async ({ request }) => {
		await delay(150);
		const params = new URL(request.url).searchParams;
		const kind = params.get('kind');
		const sowingSeasons = params.get('sowingSeasons')?.split(',');
		const referentId = Number(params.get('referentId'));
		const search = normalize(params.get('search') ?? '');
		const sort = params.get('sort');

		let items = catalog.filter(
			(variety) =>
				(!kind || variety.kind === kind) &&
				(!sowingSeasons || variety.sowingSeasons.some((season) => sowingSeasons.includes(season))) &&
				(!referentId || variety.referent.id === referentId) &&
				normalize(variety.name).includes(search),
		);
		if (sort === 'name') {
			items = [...items].sort(byName);
		} else if (sort === '-name') {
			items = [...items].sort((variety1, variety2) => byName(variety2, variety1));
		}

		const [offset, limit] = (params.get('paging') ?? '0,20').split(',').map(Number);
		return HttpResponse.json<CatalogPage>({ items: items.slice(offset, offset + limit), count: items.length });
	}),
];
