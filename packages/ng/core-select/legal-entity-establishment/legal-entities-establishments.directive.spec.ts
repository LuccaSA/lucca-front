import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { LuMultiSelectInputComponent } from '@lucca-front/ng/multi-select';
import { LuCoreSelectLegalEntitiesEstablishmentsDirective } from './legal-entities-establishments.directive';
import { luLegalEntityEstablishmentRequired } from './legal-entity-establishment.validators';
import { LuLegalEntityEstablishmentOption, LuLegalEntityEstablishmentSelection, luLegalEntityEstablishmentLabel } from './models';

const legalEntitiesUrl = '/lucca-api/legal-entities';
const establishmentsUrl = '/lucca-api/business-establishments';

const legalEntity = (id: string, legalName: string) => ({ id, legalName });
const establishment = (id: string, name: string, legalEntityId: string) => ({ id, name, legalEntity: { id: legalEntityId } });

/** The envelope every collection of the API answers in. */
const collection = <T>(items: T[], nextCursor: string | null = null, embedded: Record<string, unknown> = {}) => ({
	items,
	embedded,
	links: { prev: null, next: nextCursor ? { href: '...', cursor: nextCursor } : null },
});

@Component({
	selector: 'lu-legal-entity-establishment-host',
	imports: [LuMultiSelectInputComponent, LuCoreSelectLegalEntitiesEstablishmentsDirective],
	template: `<lu-multi-select legalEntitiesEstablishments [filters]="filters()" [operationIds]="operationIds()" [uniqueOperationIds]="uniqueOperationIds()" [appInstanceId]="appInstanceId()" />`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class LuLegalEntityEstablishmentHostComponent {
	readonly filters = signal<Record<string, string | number | boolean> | null>(null);
	readonly operationIds = signal<number[] | null>(null);
	readonly uniqueOperationIds = signal<number[] | null>(null);
	readonly appInstanceId = signal<number | null>(null);

	readonly multiSelect = viewChild.required<LuMultiSelectInputComponent<LuLegalEntityEstablishmentOption>>(LuMultiSelectInputComponent);
	readonly directive = viewChild.required(LuCoreSelectLegalEntitiesEstablishmentsDirective);
}

describe(LuCoreSelectLegalEntitiesEstablishmentsDirective.name, () => {
	let httpTestingController: HttpTestingController;
	let fixture: ComponentFixture<LuLegalEntityEstablishmentHostComponent>;
	let host: LuLegalEntityEstablishmentHostComponent;

	function openPanel(): void {
		host.multiSelect().openPanel();
		fixture.detectChanges();
		tick(20);
		fixture.detectChanges();
	}

	function flushLegalEntities(nextCursor: string | null = null): void {
		httpTestingController.expectOne((request) => request.url === legalEntitiesUrl).flush(collection([legalEntity('le-1', 'Lucca SAS'), legalEntity('le-2', 'Lucca Software GMBH')], nextCursor));
		tick();
		fixture.detectChanges();
	}

	function expandLegalEntity(id: string, name: string, expanded = true): void {
		host.multiSelect().optionExpandedChange$.next({ option: legalEntity(id, name), expanded });
	}

	function expandedIds(): string[] {
		return host
			.directive()
			.generateTrees([...host.multiSelect().dataSourceOptions()])
			.filter((tree) => tree.expanded)
			.map((tree) => tree.node.id);
	}

	function optionKeys(): unknown[] {
		const select = host.multiSelect();
		return select.dataSourceOptions().map((option) => select.optionKey()(option));
	}

	beforeEach(() => {
		TestBed.configureTestingModule({
			imports: [LuLegalEntityEstablishmentHostComponent],
			providers: [provideHttpClient(), provideHttpClientTesting()],
		});

		fixture = TestBed.createComponent(LuLegalEntityEstablishmentHostComponent);
		host = fixture.componentInstance;
		fixture.detectChanges();
		httpTestingController = TestBed.inject(HttpTestingController);
	});

	afterEach(() => {
		httpTestingController.verify();
	});

	it('should list the legal entities alone, establishments being loaded only on demand', fakeAsync(() => {
		openPanel();
		flushLegalEntities();

		expect(optionKeys()).toEqual(['legalEntity:le-1', 'legalEntity:le-2']);
		httpTestingController.expectNone((request) => request.url === establishmentsUrl);
	}));

	it('should pin the API version the collections require', fakeAsync(() => {
		openPanel();

		const request = httpTestingController.expectOne((candidate) => candidate.url === legalEntitiesUrl);
		expect(request.request.headers.get('Api-Version')).toBe('2024-11-01');
		request.flush(collection([]));
		tick();
	}));

	it('should key a legal entity and an establishment apart even when they share an id', fakeAsync(() => {
		openPanel();
		flushLegalEntities();

		const optionKey = host.multiSelect().optionKey();
		expect(optionKey(legalEntity('x', 'Lucca SAS'))).not.toBe(optionKey(establishment('x', 'Lucca Brest', 'le-1')));
	}));

	it('should splice the establishments of an unfolded legal entity right after it', fakeAsync(() => {
		openPanel();
		flushLegalEntities();

		expandLegalEntity('le-1', 'Lucca SAS');
		const request = httpTestingController.expectOne((candidate) => candidate.url === establishmentsUrl);
		expect(request.request.params.get('legalEntity.id')).toBe('le-1');
		request.flush(collection([establishment('be-10', 'Lucca Brest', 'le-1'), establishment('be-11', 'Lucca Nantes', 'le-1')]));
		tick();
		fixture.detectChanges();

		expect(optionKeys()).toEqual(['legalEntity:le-1', 'establishment:be-10', 'establishment:be-11', 'legalEntity:le-2']);
	}));

	it('should walk the pages of a legal entity with the cursor the API hands back', fakeAsync(() => {
		openPanel();
		flushLegalEntities();

		expandLegalEntity('le-1', 'Lucca SAS');
		// A next link means another page, whatever the length of this one
		httpTestingController.expectOne((candidate) => candidate.url === establishmentsUrl && !candidate.params.has('page')).flush(collection([establishment('be-10', 'Lucca Brest', 'le-1')], 'cursor-2'));
		tick();

		httpTestingController
			.expectOne((candidate) => candidate.url === establishmentsUrl && candidate.params.get('page') === 'cursor-2')
			.flush(collection([establishment('be-11', 'Lucca Nantes', 'le-1')]));
		tick();
		fixture.detectChanges();

		expect(optionKeys()).toEqual(['legalEntity:le-1', 'establishment:be-10', 'establishment:be-11', 'legalEntity:le-2']);
	}));

	it('should fetch a legal entity once, however many times it is unfolded', fakeAsync(() => {
		openPanel();
		flushLegalEntities();

		expandLegalEntity('le-2', 'Lucca Software GMBH');
		httpTestingController.expectOne((candidate) => candidate.url === establishmentsUrl).flush(collection([establishment('be-20', 'Lucca Munich', 'le-2')]));
		tick();

		expandLegalEntity('le-2', 'Lucca Software GMBH');
		httpTestingController.expectNone((candidate) => candidate.url === establishmentsUrl);
	}));

	/**
	 * A search queries both collections: the establishments the clue matched, and the legal entities
	 * whose own name it matched. Clearing the clue simply lists the legal entities again.
	 */
	function search(clue: string, matched: ReturnType<typeof establishment>[], embedded: Record<string, unknown> = {}, nameMatched: ReturnType<typeof legalEntity>[] = []): void {
		host.multiSelect().clueChanged(clue);
		fixture.detectChanges();
		tick(300);
		fixture.detectChanges();
		const legalEntities = clue ? nameMatched : [legalEntity('le-1', 'Lucca SAS'), legalEntity('le-2', 'Lucca Software GMBH')];
		httpTestingController
			.match((request) => request.url === establishmentsUrl)
			.filter((request) => !request.cancelled)
			.forEach((request) => request.flush(collection(matched, null, embedded)));
		httpTestingController
			.match((request) => request.url === legalEntitiesUrl)
			.filter((request) => !request.cancelled)
			.forEach((request) => request.flush(collection(legalEntities)));
		tick();
		fixture.detectChanges();
	}

	it('should build the searched list from the establishments, their legal entity coming from embedded', fakeAsync(() => {
		openPanel();
		flushLegalEntities();

		search('brest', [establishment('be-10', 'Lucca Brest', 'le-1')], { 'legal-entity': { 'le-1': legalEntity('le-1', 'Lucca SAS') } });

		// The legal entity does not match the clue itself, yet it has to show up to hold the match
		expect(optionKeys()).toEqual(['legalEntity:le-1', 'establishment:be-10']);
		expect(expandedIds()).toEqual(['le-1']);
	}));

	it('should list a legal entity whose own name the clue matched, with no match to unfold', fakeAsync(() => {
		openPanel();
		flushLegalEntities();

		search('lucca software', [], {}, [legalEntity('le-2', 'Lucca Software GMBH')]);

		// Matched for itself, so nothing forces it open: it holds no match, only establishments
		expect(optionKeys()).toEqual(['legalEntity:le-2']);
		expect(expandedIds()).toEqual([]);
	}));

	it('should mark a legal entity listed only to hold the matches, for the highlight to pass over it', fakeAsync(() => {
		openPanel();
		flushLegalEntities();

		search('lucca', [establishment('be-20', 'Lucca Munich', 'le-2')], { 'legal-entity': { 'le-2': legalEntity('le-2', 'Lucca Software GMBH') } }, [legalEntity('le-1', 'Lucca SAS')]);

		const trees = host.directive().generateTrees([...host.multiSelect().dataSourceOptions()]);
		const searchContextById = Object.fromEntries(trees.map((tree) => [tree.node.id, tree.ɵsearchContext]));
		// Lucca SAS is a match of its own; Lucca Software GMBH only holds one
		expect(searchContextById).toEqual({ 'le-1': false, 'le-2': true });
	}));

	it('should not mark any legal entity outside a search', fakeAsync(() => {
		openPanel();
		flushLegalEntities();

		const trees = host.directive().generateTrees([...host.multiSelect().dataSourceOptions()]);
		expect(trees.map((tree) => tree.ɵsearchContext)).toEqual([false, false]);
	}));

	it('should list a legal entity reached by both halves of the search only once', fakeAsync(() => {
		openPanel();
		flushLegalEntities();

		search('lucca', [establishment('be-10', 'Lucca Brest', 'le-1')], { 'legal-entity': { 'le-1': legalEntity('le-1', 'Lucca SAS') } }, [legalEntity('le-1', 'Lucca SAS')]);

		expect(optionKeys()).toEqual(['legalEntity:le-1', 'establishment:be-10']);
	}));

	it('should show every establishment of a legal entity matched by name, not only the matched ones', fakeAsync(() => {
		openPanel();
		flushLegalEntities();
		search('lucca sas', [], {}, [legalEntity('le-1', 'Lucca SAS')]);

		expandLegalEntity('le-1', 'Lucca SAS');
		httpTestingController
			.expectOne((candidate) => candidate.url === establishmentsUrl)
			.flush(collection([establishment('be-10', 'Lucca Brest', 'le-1'), establishment('be-11', 'Lucca Nantes', 'le-1')]));
		tick();
		fixture.detectChanges();

		expect(optionKeys()).toEqual(['legalEntity:le-1', 'establishment:be-10', 'establishment:be-11']);
	}));

	it('should ask both collections for pages of 50', fakeAsync(() => {
		openPanel();

		const request = httpTestingController.expectOne((candidate) => candidate.url === legalEntitiesUrl);
		expect(request.request.params.get('limit')).toBe('50');
		request.flush(collection([]));
		tick();
	}));

	it('should list a legal entity matched on two search pages once, children and all', fakeAsync(() => {
		openPanel();
		flushLegalEntities();

		host.multiSelect().clueChanged('lucca');
		fixture.detectChanges();
		tick(300);
		fixture.detectChanges();
		// Page 0: one match, with another page behind it on the establishments alone
		httpTestingController
			.match((request) => request.url === establishmentsUrl)
			.filter((request) => !request.cancelled)
			.forEach((request) => request.flush(collection([establishment('be-10', 'Lucca Brest', 'le-1')], 'est-2', { 'legal-entity': { 'le-1': legalEntity('le-1', 'Lucca SAS') } })));
		httpTestingController
			.match((request) => request.url === legalEntitiesUrl)
			.filter((request) => !request.cancelled)
			.forEach((request) => request.flush(collection([])));
		tick();
		fixture.detectChanges();

		host.multiSelect().nextPage$.next();
		tick();
		fixture.detectChanges();

		// The legal entities ran out at page 0: asking them again without a cursor would serve page 0 over
		httpTestingController.expectNone((request) => request.url === legalEntitiesUrl);
		httpTestingController
			.expectOne((request) => request.url === establishmentsUrl && request.params.get('page') === 'est-2')
			.flush(collection([establishment('be-11', 'Lucca Nantes', 'le-1')], null, { 'legal-entity': { 'le-1': legalEntity('le-1', 'Lucca SAS') } }));
		tick();
		fixture.detectChanges();

		// One row for the legal entity, however many of its establishments the clue reached
		expect(optionKeys()).toEqual(['legalEntity:le-1', 'establishment:be-10', 'establishment:be-11']);
	}));

	it('should leave a legal entity folded by hand during a search folded', fakeAsync(() => {
		openPanel();
		flushLegalEntities();
		search('brest', [establishment('be-10', 'Lucca Brest', 'le-1')], { 'legal-entity': { 'le-1': legalEntity('le-1', 'Lucca SAS') } });

		expandLegalEntity('le-1', 'Lucca SAS', false);
		fixture.detectChanges();

		// The match no longer forces it open: only the next clue will
		expect(expandedIds()).toEqual([]);
	}));

	it('should give a legal entity back its unfolding state when the search is cleared', fakeAsync(() => {
		openPanel();
		flushLegalEntities();
		expandLegalEntity('le-2', 'Lucca Software GMBH');
		httpTestingController.expectOne((candidate) => candidate.url === establishmentsUrl).flush(collection([establishment('be-20', 'Lucca Munich', 'le-2')]));
		tick();

		search('brest', [establishment('be-10', 'Lucca Brest', 'le-1')], { 'legal-entity': { 'le-1': legalEntity('le-1', 'Lucca SAS') } });
		expandLegalEntity('le-1', 'Lucca SAS', false);
		fixture.detectChanges();

		search('', []);

		// What the search did to the unfolding goes with it
		expect(expandedIds()).toEqual(['le-2']);
	}));

	it('should ask for the establishments of a legal entity once while they are on their way', fakeAsync(() => {
		openPanel();
		flushLegalEntities();

		expandLegalEntity('le-1', 'Lucca SAS');
		// Unfolded again before the first answer: the row reads as unfolded already, and the second
		// ask would walk the very same pages
		expandLegalEntity('le-1', 'Lucca SAS');

		httpTestingController.expectOne((candidate) => candidate.url === establishmentsUrl).flush(collection([establishment('be-10', 'Lucca Brest', 'le-1')]));
		tick();
		fixture.detectChanges();

		expect(optionKeys()).toEqual(['legalEntity:le-1', 'establishment:be-10', 'legalEntity:le-2']);
	}));

	it('should turn a legal entity into a leaf once it turns out to hold no establishment', fakeAsync(() => {
		openPanel();
		flushLegalEntities();

		const expandable = () =>
			host
				.directive()
				.generateTrees([...host.multiSelect().dataSourceOptions()])
				.map((tree) => tree.expandable);

		// Nothing is known before unfolding, so every legal entity may hold something
		expect(expandable()).toEqual([true, true]);

		expandLegalEntity('le-1', 'Lucca SAS');
		httpTestingController.expectOne((candidate) => candidate.url === establishmentsUrl).flush(collection([]));
		tick();
		fixture.detectChanges();

		// A chevron and aria-expanded="true" over nothing would announce children that are not there
		expect(expandable()).toEqual([false, true]);
	}));

	it('should keep a legal entity unfolded when the panel is closed and opened again', fakeAsync(() => {
		openPanel();
		flushLegalEntities();
		expandLegalEntity('le-1', 'Lucca SAS');
		httpTestingController.expectOne((candidate) => candidate.url === establishmentsUrl).flush(collection([establishment('be-10', 'Lucca Brest', 'le-1')]));
		tick();
		fixture.detectChanges();

		host.multiSelect().closePanel();
		fixture.detectChanges();
		openPanel();
		flushLegalEntities();

		// The state lives in the generator, which the panel does not own and does not take with it
		expect(expandedIds()).toEqual(['le-1']);
		expect(optionKeys()).toContain('establishment:be-10');
	}));

	it('should publish the two levels apart, as the API returned them', fakeAsync(() => {
		const onChange = vi.fn();
		// The directive widens the form-control contract, so the declared array signature is bypassed
		(host.multiSelect().registerOnChange as unknown as (fn: (value: LuLegalEntityEstablishmentSelection) => void) => void)(onChange);
		openPanel();
		flushLegalEntities();

		// Fields the select does not read are kept too: nothing is mapped or added on the way
		const lucca = { ...legalEntity('le-1', 'Lucca SAS'), type: 'legal-entity', countryCode: 'FRA' };
		const brest = { ...establishment('be-10', 'Lucca Brest', 'le-1'), type: 'business-establishment', isHeadquarters: true };
		host.multiSelect().updateValue([lucca, brest]);

		expect(onChange).toHaveBeenLastCalledWith({ legalEntities: [lucca], establishments: [brest] });
	}));

	it('should take the published shape back on write', fakeAsync(() => {
		openPanel();
		flushLegalEntities();

		const selection: LuLegalEntityEstablishmentSelection = { legalEntities: [legalEntity('le-2', 'Lucca Software GMBH')], establishments: [] };
		(host.multiSelect().writeValue as unknown as (value: LuLegalEntityEstablishmentSelection) => void)(selection);

		expect(host.multiSelect().valueLength()).toBe(1);
	}));

	it('should reject an empty selection, which Validators.required would let through', () => {
		const control = (value: LuLegalEntityEstablishmentSelection | null) => ({ value }) as never;

		expect(luLegalEntityEstablishmentRequired(control(null))).toEqual({ required: true });
		expect(luLegalEntityEstablishmentRequired(control({ legalEntities: [], establishments: [] }))).toEqual({ required: true });
		expect(luLegalEntityEstablishmentRequired(control({ legalEntities: [legalEntity('le-1', 'Lucca SAS')], establishments: [] }))).toBeNull();
	});

	describe('restrictions', () => {
		const restrictionsOf = (request: { request: { params: { get: (name: string) => string | null } } }) =>
			['operations', 'uniqueOperations', 'appInstanceId', 'isArchived'].map((name) => request.request.params.get(name));

		beforeEach(() => {
			host.filters.set({ isArchived: false });
			host.operationIds.set([1, 2]);
			host.uniqueOperationIds.set([3]);
			host.appInstanceId.set(4);
			fixture.detectChanges();
		});

		it('should restrict the list and the establishments of an unfolded legal entity', fakeAsync(() => {
			openPanel();
			const list = httpTestingController.expectOne((request) => request.url === legalEntitiesUrl);
			expect(restrictionsOf(list)).toEqual(['1,2', '3', '4', 'false']);
			list.flush(collection([legalEntity('le-1', 'Lucca SAS')]));
			tick();
			fixture.detectChanges();

			expandLegalEntity('le-1', 'Lucca SAS');
			const establishments = httpTestingController.expectOne((request) => request.url === establishmentsUrl);
			expect(restrictionsOf(establishments)).toEqual(['1,2', '3', '4', 'false']);
			expect(establishments.request.params.get('legalEntity.id')).toBe('le-1');
			establishments.flush(collection([]));
			tick();
		}));

		it('should restrict both halves of a search', fakeAsync(() => {
			openPanel();
			flushLegalEntities();

			host.multiSelect().clueChanged('lucca');
			fixture.detectChanges();
			tick(300);

			const requests = httpTestingController.match((request) => request.url === legalEntitiesUrl || request.url === establishmentsUrl);
			expect(requests.length).toBe(2);
			requests.forEach((request) => {
				expect(restrictionsOf(request)).toEqual(['1,2', '3', '4', 'false']);
				request.flush(collection([]));
			});
			tick();
		}));

		it('should fetch the establishments again once the restrictions change', fakeAsync(() => {
			openPanel();
			flushLegalEntities();
			expandLegalEntity('le-1', 'Lucca SAS');
			httpTestingController.expectOne((request) => request.url === establishmentsUrl).flush(collection([establishment('be-10', 'Lucca Brest', 'le-1')]));
			tick();

			host.uniqueOperationIds.set([5]);
			fixture.detectChanges();
			tick(300);
			fixture.detectChanges();
			flushLegalEntities();

			// The establishments fetched under the previous operations may not be selectable anymore
			expandLegalEntity('le-1', 'Lucca SAS', false);
			expandLegalEntity('le-1', 'Lucca SAS');
			const establishments = httpTestingController.expectOne((request) => request.url === establishmentsUrl);
			expect(establishments.request.params.get('uniqueOperations')).toBe('5');
			establishments.flush(collection([]));
			tick();
		}));
	});

	it('should flag a legal entity as loading while its establishments are on their way', fakeAsync(() => {
		openPanel();
		flushLegalEntities();

		const loading = () =>
			host
				.directive()
				.generateTrees([...host.multiSelect().dataSourceOptions()])
				.map((tree) => !!tree.loading);

		expandLegalEntity('le-1', 'Lucca SAS');
		expect(loading()).toEqual([true, false]);

		httpTestingController.expectOne((request) => request.url === establishmentsUrl).flush(collection([establishment('be-10', 'Lucca Brest', 'le-1')]));
		tick();
		fixture.detectChanges();

		expect(loading()).toEqual([false, false]);
	}));

	it('should tell the establishments a legal entity holds, loaded or not, from their own reference', () => {
		const directive = host.directive();
		const lucca = legalEntity('le-1', 'Lucca SAS');

		expect(directive.isDescendant(establishment('be-10', 'Lucca Brest', 'le-1'), lucca)).toBe(true);
		expect(directive.isDescendant(establishment('be-20', 'Lucca Munich', 'le-2'), lucca)).toBe(false);
		expect(directive.isDescendant(legalEntity('le-2', 'Lucca Software GMBH'), lucca)).toBe(false);
	});

	it('should nest establishments under their legal entity and ask the panel to fold them', fakeAsync(() => {
		openPanel();
		flushLegalEntities();

		const directive = host.directive();
		const trees = directive.generateTrees([legalEntity('le-1', 'Lucca SAS'), establishment('be-10', 'Lucca Brest', 'le-1'), establishment('be-20', 'Lucca Munich', 'le-2')]);

		expect(directive.collapsable).toBe(true);
		expect(trees.map((tree) => luLegalEntityEstablishmentLabel(tree.node))).toEqual(['Lucca SAS']);
		expect(trees[0].children?.map((child) => luLegalEntityEstablishmentLabel(child.node))).toEqual(['Lucca Brest']);
	}));
});
