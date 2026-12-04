import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { LuMultiSelectInputComponent } from '@lucca-front/ng/multi-select';
import { LuCoreSelectLegalEntityEstablishmentDirective } from './legal-entity-establishment.directive';
import { luLegalEntityEstablishmentRequired } from './legal-entity-establishment.validators';
import { LuLegalEntityEstablishmentOption, LuLegalEntityEstablishmentSelection, luEstablishmentOption, luLegalEntityOption } from './models';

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
	imports: [LuMultiSelectInputComponent, LuCoreSelectLegalEntityEstablishmentDirective],
	template: `<lu-multi-select legalEntityEstablishment />`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class LuLegalEntityEstablishmentHostComponent {
	readonly multiSelect = viewChild.required<LuMultiSelectInputComponent<LuLegalEntityEstablishmentOption>>(LuMultiSelectInputComponent);
	readonly directive = viewChild.required(LuCoreSelectLegalEntityEstablishmentDirective);
}

describe(LuCoreSelectLegalEntityEstablishmentDirective.name, () => {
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
		host.multiSelect().optionExpandedChange$.next({ option: luLegalEntityOption({ id, name }), expanded });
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
		expect(optionKey(luLegalEntityOption({ id: 'x', name: 'Lucca SAS' }))).not.toBe(optionKey(luEstablishmentOption({ id: 'x', name: 'Lucca Brest', legalEntityId: 'le-1' })));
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

	it('should publish the two levels apart', fakeAsync(() => {
		const onChange = vi.fn();
		// The directive widens the form-control contract, so the declared array signature is bypassed
		(host.multiSelect().registerOnChange as unknown as (fn: (value: LuLegalEntityEstablishmentSelection) => void) => void)(onChange);
		openPanel();
		flushLegalEntities();

		host.multiSelect().updateValue([luLegalEntityOption({ id: 'le-1', name: 'Lucca SAS' }), luEstablishmentOption({ id: 'be-10', name: 'Lucca Brest', legalEntityId: 'le-1' })]);

		expect(onChange).toHaveBeenLastCalledWith({
			legalEntities: [{ kind: 'legalEntity', id: 'le-1', name: 'Lucca SAS' }],
			establishments: [{ kind: 'establishment', id: 'be-10', name: 'Lucca Brest', legalEntityId: 'le-1' }],
		});
	}));

	it('should take the published shape back on write', fakeAsync(() => {
		openPanel();
		flushLegalEntities();

		const selection: LuLegalEntityEstablishmentSelection = { legalEntities: [luLegalEntityOption({ id: 'le-2', name: 'Lucca Software GMBH' })], establishments: [] };
		(host.multiSelect().writeValue as unknown as (value: LuLegalEntityEstablishmentSelection) => void)(selection);

		expect(host.multiSelect().valueLength()).toBe(1);
	}));

	it('should reject an empty selection, which Validators.required would let through', () => {
		const control = (value: LuLegalEntityEstablishmentSelection | null) => ({ value }) as never;

		expect(luLegalEntityEstablishmentRequired(control(null))).toEqual({ required: true });
		expect(luLegalEntityEstablishmentRequired(control({ legalEntities: [], establishments: [] }))).toEqual({ required: true });
		expect(luLegalEntityEstablishmentRequired(control({ legalEntities: [luLegalEntityOption({ id: 'le-1', name: 'Lucca SAS' })], establishments: [] }))).toBeNull();
	});

	it('should nest establishments under their legal entity and ask the panel to fold them', fakeAsync(() => {
		openPanel();
		flushLegalEntities();

		const directive = host.directive();
		const trees = directive.generateTrees([
			luLegalEntityOption({ id: 'le-1', name: 'Lucca SAS' }),
			luEstablishmentOption({ id: 'be-10', name: 'Lucca Brest', legalEntityId: 'le-1' }),
			luEstablishmentOption({ id: 'be-20', name: 'Lucca Munich', legalEntityId: 'le-2' }),
		]);

		expect(directive.collapsable).toBe(true);
		expect(trees.map((tree) => tree.node.name)).toEqual(['Lucca SAS']);
		expect(trees[0].children?.map((child) => child.node.name)).toEqual(['Lucca Brest']);
	}));
});
