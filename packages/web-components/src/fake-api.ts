import { HttpInterceptorFn, HttpParams, HttpResponse } from '@angular/common/http';
import { Provider } from '@angular/core';
import { ɵLU_CORE_SELECT_CURRENT_DEPARTMENT_ID } from '@lucca-front/ng/core-select/department';
import { ɵLU_CORE_SELECT_CURRENT_ESTABLISHMENT_ID } from '@lucca-front/ng/core-select/establishment';
import { LuEstablishmentOption, LuLegalEntityOption } from '@lucca-front/ng/core-select/legal-entity-establishment';
import { ɵLU_CORE_SELECT_CURRENT_USER_ID } from '@lucca-front/ng/core-select/user';
import { ILuUser } from '@lucca-front/ng/user';
import { of } from 'rxjs';

/**
 * A user of the prototype, with the department shown to tell homonyms apart.
 */
export interface PrismeUser extends ILuUser {
	department?: { name: string };
}

/**
 * A department of the prototype, with its sub-departments.
 */
export interface PrismeDepartment {
	id: number;
	name: string;
	children?: PrismeDepartment[];
}

/**
 * An establishment of the prototype, grouped by legal unit in the selects.
 */
export interface PrismeEstablishment {
	id: number;
	name: string;
	code?: string;
	legalUnit: { id: number; name: string; countryId?: number };
}

/**
 * Data of the prototype, served in place of the APIs the components call: set as `Prisme.data` by the page, before or
 * after loading the bundle.
 */
export interface PrismeData {
	users?: readonly PrismeUser[];
	departments?: readonly PrismeDepartment[];
	establishments?: readonly PrismeEstablishment[];
	/** Shown first as "me" in the users selects, and as the connected user by `lu-impersonation` */
	currentUserId?: number;
	/** Shown first as "my department" by the departments selects with `displayMyDepartmentOption` */
	currentDepartmentId?: number;
	/** Shown first as "my establishment" by the establishments selects with `displayMyEstablishmentOption` */
	currentEstablishmentId?: number;
}

/**
 * `Prisme.data`, created if the page has not set it yet.
 */
export function prismeData(): PrismeData {
	const global = window as unknown as { Prisme?: { data?: PrismeData } };
	global.Prisme ??= {};
	return (global.Prisme.data ??= {});
}

/**
 * Ids of the current user, department and establishment, read once from `Prisme.data`.
 */
export function provideCurrentIds(): Provider[] {
	return [
		{ provide: ɵLU_CORE_SELECT_CURRENT_USER_ID, useFactory: () => prismeData().currentUserId ?? null },
		{ provide: ɵLU_CORE_SELECT_CURRENT_DEPARTMENT_ID, useFactory: () => prismeData().currentDepartmentId ?? null },
		{ provide: ɵLU_CORE_SELECT_CURRENT_ESTABLISHMENT_ID, useFactory: () => prismeData().currentEstablishmentId ?? null },
	];
}

const normalize = (text: string) =>
	text
		.normalize('NFD')
		.replace(/\p{Diacritic}/gu, '')
		.toLowerCase();

const words = (clue: string) =>
	normalize(clue)
		.split(/[\s,]+/)
		.filter(Boolean);

const ids = (params: HttpParams) => params.get('id')?.split(',').map(Number);

/**
 * Users matching a search `clue`: each of its words starts the first or last name of the user, as in the users API.
 */
function matchesUserClue(user: PrismeUser, clue: string): boolean {
	const names = normalize(`${user.firstName} ${user.lastName}`).split(/[\s-]+/);
	return words(clue).every((word) => names.some((name) => name.startsWith(word)));
}

function searchUsers(users: readonly PrismeUser[], params: HttpParams): object {
	const userIds = ids(params);
	const clue = params.get('clue');
	const found = users.filter((user) => (!userIds || userIds.includes(user.id)) && (!clue || matchesUserClue(user, clue)));

	if (params.get('fields') === 'collection.count') {
		return { data: { count: found.length } };
	}
	const [offset, limit] = (params.get('paging') ?? `0,${found.length}`).split(',').map(Number);
	return { data: { items: found.slice(offset, offset + limit).map((item) => ({ item })) } };
}

interface DepartmentNode {
	node: { id: number; name: string };
	children: DepartmentNode[];
}

const toDepartmentTree = (departments: readonly PrismeDepartment[]): DepartmentNode[] =>
	departments.map(({ id, name, children = [] }) => ({ node: { id, name }, children: toDepartmentTree(children) }));

const countDepartments = (departments: readonly PrismeDepartment[]): number => departments.reduce((count, { children = [] }) => count + 1 + countDepartments(children), 0);

function searchEstablishments(establishments: readonly PrismeEstablishment[], params: HttpParams): object {
	const establishmentIds = ids(params);
	const legalUnitId = params.get('legalUnitId');
	const search = params.get('search');
	const found = establishments
		.filter(
			(establishment) =>
				(!establishmentIds || establishmentIds.includes(establishment.id)) &&
				(!legalUnitId || establishment.legalUnit.id === Number(legalUnitId)) &&
				(!search || words(search).every((word) => normalize(establishment.name).includes(word))),
		)
		.map((establishment) => ({ code: '', ...establishment, legalUnitId: establishment.legalUnit.id }))
		// Sorted by legal unit then name (`sort=legalunit.name,name`), or by name
		.sort((a, b) => (params.get('sort') === 'name' ? 0 : a.legalUnit.name.localeCompare(b.legalUnit.name)) || a.name.localeCompare(b.name));

	if (params.get('fields.root') === 'count') {
		return { count: found.length };
	}
	const page = Number(params.get('page') ?? 1);
	const limit = Number(params.get('limit') ?? found.length);
	return { items: found.slice((page - 1) * limit, page * limit) };
}

/**
 * The items of a `/lucca-api` collection matching the search, sorted by label. Its pages are reached with a cursor, here
 * the index of their first item.
 */
function searchCollection<T>(items: readonly T[], label: (item: T) => string, params: HttpParams): { items: T[]; links: object } {
	const search = params.get('search');
	const found = items.filter((item) => !search || words(search).every((word) => normalize(label(item)).includes(word))).sort((a, b) => label(a).localeCompare(label(b)));
	const start = Number(params.get('page') ?? 0);
	const end = start + Number(params.get('limit') ?? found.length);
	return { items: found.slice(start, end), links: { next: end < found.length ? { cursor: String(end) } : null } };
}

/**
 * The legal units of the establishments, as legal entities of `/lucca-api`, where ids are strings.
 */
function toLegalEntities(establishments: readonly PrismeEstablishment[]): LuLegalEntityOption[] {
	const names = new Map(establishments.map(({ legalUnit }) => [String(legalUnit.id), legalUnit.name]));
	return [...names].map(([id, legalName]) => ({ id, legalName }));
}

function searchBusinessEstablishments(establishments: readonly PrismeEstablishment[], params: HttpParams): object {
	const legalEntityId = params.get('legalEntity.id');
	const options = establishments
		.map(({ id, name, code = '', legalUnit }): LuEstablishmentOption & { code: string } => ({ id: String(id), name, code, legalEntity: { id: String(legalUnit.id) } }))
		.filter(({ legalEntity }) => !legalEntityId || legalEntity.id === legalEntityId);
	return {
		...searchCollection(options, ({ name }) => name, params),
		embedded: { 'legal-entity': Object.fromEntries(toLegalEntities(establishments).map((legalEntity) => [legalEntity.id, legalEntity])) },
	};
}

const respond = (body: object) => of(new HttpResponse({ status: 200, body }));

/**
 * Prototypes have no API: answers the requests of the selects (`users`, `departments`, `establishments`,
 * `legalEntitiesEstablishments`) and of `lu-impersonation` with `Prisme.data`. A request is left to the network when the page gave no data for it.
 */
export const fakeApiInterceptor: HttpInterceptorFn = (request, next) => {
	if (request.method !== 'GET') {
		return next(request);
	}
	const { users, departments, establishments } = prismeData();
	const { url, params } = request;

	if (users && (url === '/api/v3/users/search' || url === '/api/v3/users/scopedsearch')) {
		return respond(searchUsers(users, params));
	}
	if (users && url === '/api/v3/users') {
		// Departments of homonyms
		const userIds = ids(params) ?? [];
		return respond({ data: { items: users.filter(({ id }) => userIds.includes(id)).map(({ id, department }) => ({ id, department })) } });
	}
	if (departments && url === '/organization/structure/api/departments/tree') {
		return respond({ children: toDepartmentTree(departments) });
	}
	if (departments && url === '/organization/structure/api/departments') {
		return respond({ count: countDepartments(departments) });
	}
	if (establishments && url === '/organization/structure/api/establishments') {
		return respond(searchEstablishments(establishments, params));
	}
	if (establishments && url === '/organization/structure/api/legal-units') {
		return respond({ count: new Set(establishments.map(({ legalUnit }) => legalUnit.id)).size });
	}
	if (establishments && url === '/lucca-api/legal-entities') {
		return respond(searchCollection(toLegalEntities(establishments), ({ legalName }) => legalName, params));
	}
	if (establishments && url === '/lucca-api/business-establishments') {
		return respond(searchBusinessEstablishments(establishments, params));
	}
	return next(request);
};
