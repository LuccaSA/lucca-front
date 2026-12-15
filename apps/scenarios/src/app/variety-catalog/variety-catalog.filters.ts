import { ParamMap, Params } from '@angular/router';
import { VarietyKind } from '../harvest-planning/harvest-planning.data';
import { catalogPageSize, Season, seasons } from './variety-catalog.data';

// The URL holds the filters, the sort and the page of the catalog, so a link shares the very view
// it was copied from. A filter left empty, `null` or an empty list of seasons, removes its param from the URL.

export type VarietySort = 'name' | '-name';

export interface VarietyFilters {
	kind: VarietyKind | null;
	/** No season is an empty list, the value a multi-select expects: `null` would crash its panel (#5873) */
	sowingSeasons: Season[];
	referentId: number | null;
	search: string | null;
	sort: VarietySort | null;
}

const isKind = (value: string | null): value is VarietyKind => value === 'fruit' || value === 'vegetable';
const isSeason = (value: string): value is Season => seasons.includes(value as Season);
const isSort = (value: string | null): value is VarietySort => value === 'name' || value === '-name';

export function filtersFromUrl(params: ParamMap): VarietyFilters {
	const kind = params.get('kind');
	const referentId = Number(params.get('referent'));
	const sort = params.get('sort');
	return {
		kind: isKind(kind) ? kind : null,
		sowingSeasons: params.getAll('season').filter(isSeason),
		referentId: Number.isInteger(referentId) && referentId > 0 ? referentId : null,
		search: params.get('search'),
		sort: isSort(sort) ? sort : null,
	};
}

export function pageFromUrl(params: ParamMap): number {
	const page = Number(params.get('page'));
	return Number.isInteger(page) && page > 1 ? page : 1;
}

/** The first page has no param: the address of the catalog stays the same until the user pages through it. */
export const toQueryParams = (filters: VarietyFilters, page: number): Params => ({
	kind: filters.kind,
	season: filters.sowingSeasons,
	referent: filters.referentId,
	search: filters.search,
	sort: filters.sort,
	page: page > 1 ? page : null,
});

/** Params of the catalog API: a filter left empty is not sent. */
export function toApiParams(filters: VarietyFilters, page: number): Record<string, string> {
	const params: Record<string, string> = { paging: `${(page - 1) * catalogPageSize},${catalogPageSize}` };
	if (filters.kind) {
		params['kind'] = filters.kind;
	}
	if (filters.sowingSeasons.length) {
		params['sowingSeasons'] = filters.sowingSeasons.join(',');
	}
	if (filters.referentId) {
		params['referentId'] = `${filters.referentId}`;
	}
	if (filters.search) {
		params['search'] = filters.search;
	}
	if (filters.sort) {
		params['sort'] = filters.sort;
	}
	return params;
}
