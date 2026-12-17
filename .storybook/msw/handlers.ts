import { delay, http, HttpResponse } from 'msw';
import { applyFilter, applyV3Fields, applyV3Paging, applyV4Paging, applyV4Sorting, genericHandler, handleFieldsRoot, isVitestBrowser } from './helpers';
import {
	mockAxisSectionsV3,
	mockBusinessEstablishments,
	mockDepartmentsTree,
	mockEstablishments,
	mockJobQualifications,
	mockLegalEntities,
	mockLegalUnits,
	mockMe,
	mockOccupationCategories,
	mockProjectUsers,
	mockUserPopover,
	mockUsers,
} from './mocks';

/**
 * A collection of the v5 API: cursor pagination, an `include` deciding what travels alongside,
 * and the whole thing wrapped in the envelope every one of its resources answers in. The cursor is
 * simply the offset of the next item, which is opaque enough for a mock.
 */
function v5Collection<T>(type: string, all: T[], filter: (items: T[], params: URLSearchParams) => T[], embed?: (items: T[]) => Record<string, unknown>) {
	return async ({ request }: { request: Request }) => {
		await delay(300);
		const { searchParams, pathname } = new URL(request.url);
		const limit = parseInt(searchParams.get('limit') ?? '25');
		const offset = parseInt(searchParams.get('page') ?? '0');
		const include = (searchParams.get('include') ?? '').split(',');

		const items = filter(all, searchParams);
		const page = items.slice(offset, offset + limit);
		const nextOffset = offset + limit;

		return HttpResponse.json({
			type,
			url: pathname,
			...(include.includes('totalCount') ? { totalCount: items.length } : {}),
			items: page,
			embedded: include.includes('embedded') && embed ? embed(page) : {},
			links: {
				prev: null,
				next: nextOffset < items.length ? { href: `${pathname}?page=${nextOffset}`, cursor: `${nextOffset}` } : null,
			},
		});
	};
}

const usersSearchHandler = genericHandler(
	mockUsers,
	// Get and parse params from query params
	{
		paging: (p) => p,
		clue: (clue) => clue.toLowerCase(),
		id: (ids) => ids.split(',').map((id) => parseInt(id)),
		fields: (f) => f,
	},
	{
		// Apply filters to items
		clue: applyFilter((user, { clue }) => `${user.firstName.toLowerCase()} ${user.lastName.toLowerCase()}`.includes(clue)),
		id: applyFilter((user, { id }) => id.includes(user.id)),
		// Then paging/limiting
		paging: applyV3Paging,
	},
	(items, params) => {
		if (params.fields === 'collection.count') {
			return { data: { count: items.length } };
		}
		return {
			data: {
				items: items.map((item) => ({ relevance: 1, item })),
			},
			count: items.length,
		};
	},
);

const PLACEHOLDER_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1" viewBox="0 0 1 1"></svg>';

/**
 * Illustrations, flags and decorative bubbles are fetched from an external CDN. Letting those
 * requests reach the network makes the Storybook test run depend on the CI container's outbound
 * connectivity, adds hundreds of round-trips to the critical path, and turns a single CDN hiccup
 * into a failed run, so tests get an empty placeholder instead. Only under Vitest: the dev
 * Storybook must keep showing the real illustrations.
 */
const cdnHandlers = isVitestBrowser() ? [http.get('https://cdn.lucca.fr/*', () => new HttpResponse(PLACEHOLDER_SVG, { headers: { 'Content-Type': 'image/svg+xml' } }))] : [];

export const handlers = [
	...cdnHandlers,
	http.get(
		'/organization/structure/api/legal-units',
		genericHandler(
			mockLegalUnits,
			// Get and parse params from query params
			{
				page: (p) => parseInt(p),
				limit: (l) => parseInt(l),
				search: (s) => s.toLowerCase(),
				sort: (s) => s,
				'fields.root': (f) => f,
			},
			{
				// Apply filters to items
				search: applyFilter((lu, { search }) => lu.name.toLowerCase().includes(search)),
				// Then sorting
				sort: (items, { sort }) => applyV4Sorting(items, sort),
				// Then paging/limiting
				page: applyV4Paging,
				limit: (items, { limit }) => items.slice(0, limit),
			},
			handleFieldsRoot(mockLegalUnits.length),
		),
	),

	http.get(
		'/organization/structure/api/establishments',
		genericHandler(
			mockEstablishments,
			// Get and parse params from query params
			{
				page: (p) => parseInt(p),
				limit: (l) => parseInt(l),
				legalUnitId: (l) => parseInt(l),
				id: (ids) => ids.split(',').map((id) => parseInt(id)),
				search: (s) => s.toLowerCase(),
				sort: (s) => s,
				'fields.root': (f) => f,
			},
			{
				// Apply filters to items
				legalUnitId: (items, { legalUnitId }) => items.filter((e) => e.legalUnitId === legalUnitId),
				id: (items, { id }) => items.filter((e) => id.includes(e.id)),
				search: applyFilter((e, { search }) => e.name.toLowerCase().includes(search)),
				// Then sorting
				sort: (items, { sort }) => applyV4Sorting(items, sort),
				// Then paging/limiting
				page: applyV4Paging,
				limit: (items, { limit }) => items.slice(0, limit),
			},
			handleFieldsRoot(mockEstablishments.length),
		),
	),

	// A consumer endpoint that ignores `legalUnitId`, as custom `url` inputs may do
	http.get(
		'/custom/api/establishments',
		genericHandler(
			mockEstablishments,
			{
				page: (p) => parseInt(p),
				limit: (l) => parseInt(l),
				search: (s) => s.toLowerCase(),
				sort: (s) => s,
				'fields.root': (f) => f,
			},
			{
				search: applyFilter((e, { search }) => e.name.toLowerCase().includes(search)),
				sort: (items, { sort }) => applyV4Sorting(items, sort),
				page: applyV4Paging,
				limit: (items, { limit }) => items.slice(0, limit),
			},
			handleFieldsRoot(mockEstablishments.length),
		),
	),

	http.get(
		'/organization/structure/api/job-qualifications',
		genericHandler(
			mockJobQualifications,
			// Get and parse params from query params
			{
				page: (p) => parseInt(p),
				limit: (l) => parseInt(l),
				search: (s) => s.toLowerCase(),
				sort: (s) => s,
				'fields.root': (f) => f,
			},
			{
				// Apply filters to items
				search: applyFilter((jq, { search }) => jq.name.toLowerCase().includes(search)),
				// Then sorting
				sort: (items, { sort }) => applyV4Sorting(items, sort),
				// Then paging/limiting
				page: applyV4Paging,
				limit: (items, { limit }) => items.slice(0, limit),
			},
			handleFieldsRoot(mockJobQualifications.length),
		),
	),

	http.get(
		'/organization/structure/api/occupation-categories',
		genericHandler(
			mockOccupationCategories,
			// Get and parse params from query params
			{
				page: (p) => parseInt(p),
				limit: (l) => parseInt(l),
				search: (s) => s.toLowerCase(),
				sort: (s) => s,
				'fields.root': (f) => f,
			},
			{
				// Apply filters to items
				search: applyFilter((oc, { search }) => oc.name.toLowerCase().includes(search)),
				// Then sorting
				sort: (items, { sort }) => applyV4Sorting(items, sort),
				// Then paging/limiting
				page: applyV4Paging,
				limit: (items, { limit }) => items.slice(0, limit),
			},
			handleFieldsRoot(mockOccupationCategories.length),
		),
	),

	http.get('/organization/structure/api/departments/tree', async () => {
		await delay(300);
		return HttpResponse.json({
			node: null,
			children: mockDepartmentsTree,
		});
	}),

	http.get('/organization/structure/api/departments', async () => {
		await delay(300);
		const countNodes = (nodes: { children?: unknown[] }[]): number => nodes.reduce((acc, branch) => acc + 1 + countNodes((branch.children ?? []) as { children?: unknown[] }[]), 0);
		return HttpResponse.json({
			count: countNodes(mockDepartmentsTree),
		});
	}),

	http.get('/api/v3/departments/scopedtree', async () => {
		await delay(300);
		return HttpResponse.json({
			data: {
				node: null,
				children: mockDepartmentsTree,
			},
			metadata: null,
		});
	}),

	http.get('/api/v3/departments/tree', async () => {
		await delay(300);
		return HttpResponse.json({
			data: {
				node: null,
				children: mockDepartmentsTree,
			},
			metadata: null,
		});
	}),

	http.get(
		'/api/v3/axisSections',
		genericHandler(
			mockAxisSectionsV3,
			// Get and parse params from query params
			{
				fields: (f) => f,
				paging: (p) => p,
				name: (n) => decodeURIComponent(n.replace('like,', '')),
			},
			{
				// Apply filters to items
				name: applyFilter((as, { name }) => as.name.toLowerCase().includes(name.toLowerCase())),
				// Then paging/limiting
				paging: applyV3Paging,
			},
			applyV3Fields(mockAxisSectionsV3.length),
		),
	),

	http.get(
		'/timmi-project/api/projectusers/search',
		genericHandler(
			mockProjectUsers,
			// Get and parse params from query params
			{
				paging: (p) => p,
				search: (s) => s.toLowerCase(),
			},
			{
				// Apply filters to items
				search: applyFilter((user, { search }) => `${user.firstName} ${user.lastName}`.includes(search)),
				// Then paging/limiting
				paging: applyV3Paging,
			},
			(items) => ({ data: { items } }),
		),
	),

	http.get('/api/v3/users/me', async () => {
		await delay(300);
		return HttpResponse.json(mockMe);
	}),

	http.get('/api/v3/users/scopedsearch', usersSearchHandler),

	http.get(
		'/api/v3/users',
		genericHandler(
			mockUsers,
			// Get and parse params from query params
			{
				paging: (p) => p,
				id: (ids) => ids.split(',').map((id) => parseInt(id)),
			},
			{
				// Apply filters to items
				id: applyFilter((user, { id }) => id.includes(user.id)),
				// Then paging/limiting
				paging: applyV3Paging,
			},
			(items) => ({ data: { items } }),
		),
	),

	http.get('/api/v3/users/search', usersSearchHandler),
	http.get('/work-locations/api/employee-profile-card/:id', async ({ params }) => {
		await delay(300);
		// Simulates a user the current user has no access to
		if (params['id'] === '404') {
			return new HttpResponse(null, { status: 404 });
		}
		return HttpResponse.json(mockUserPopover);
	}),

	http.get(
		'/api/legumes',
		genericHandler(
			[
				{ id: 1, name: 'Carotte', color: 'orange' },
				{ id: 2, name: 'Haricot', color: 'green' },
				{ id: 3, name: 'Poireau', color: 'white' },
				{ id: 4, name: 'Radis', color: 'red' },
				{ id: 5, name: 'Salade', color: 'green' },
			],
			// Get and parse params from query params
			{
				page: (p) => parseInt(p),
				limit: (l) => parseInt(l),
				search: (s) => s.toLowerCase(),
			},
			{
				// Apply filters to items
				search: applyFilter((legume, { search }) => legume.name.toLowerCase().includes(search)),
				// Then paging/limiting
				page: applyV4Paging,
				limit: (items, { limit }) => items.slice(0, limit),
			},
			(items) => ({ items }),
		),
	),

	http.get(
		'/lucca-api/legal-entities',
		v5Collection('legal-entities', mockLegalEntities, (items, params) => {
			const search = params.get('search')?.toLowerCase();
			return items.filter((entity) => !search || entity.legalName.toLowerCase().includes(search));
		}),
	),

	http.get(
		'/lucca-api/business-establishments',
		v5Collection(
			'business-establishments',
			mockBusinessEstablishments,
			(items, params) => {
				// A query string only holds text: the id is read back as the number the mock stores
				const legalEntityId = params.has('legalEntity.id') ? Number(params.get('legalEntity.id')) : null;
				const search = params.get('search')?.toLowerCase();
				return items
					.filter((establishment) => legalEntityId === null || establishment.legalEntity.id === legalEntityId)
					.filter((establishment) => !search || establishment.name.toLowerCase().includes(search));
			},
			// Each establishment carries only a reference to its legal entity: the full one travels here
			(items) => ({
				'legal-entity': Object.fromEntries(mockLegalEntities.filter((entity) => items.some((establishment) => establishment.legalEntity.id === entity.id)).map((entity) => [entity.id, entity])),
			}),
		),
	),
];
