import { OverlayContainer } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, getDebugNode, signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { LuDisabledOptionDirective, LuOptionDirective, ɵCoreSelectPanelElement, ɵLU_UNGROUPED_OPTIONS } from '@lucca-front/ng/core-select';
import { TreeSelectDirective } from '@lucca-front/ng/tree-select';
import { LuMultiSelectInputComponent } from '../input/select-input.component';

type Entity = { id: number; name: string };

describe('LuMultiSelectPanelComponent (listbox rendering)', () => {
	let fixture: ComponentFixture<LuMultiSelectInputComponent<Entity>>;
	let component: LuMultiSelectInputComponent<Entity>;
	let overlayContainerElement: HTMLElement;

	const options: Entity[] = [
		{ id: 1, name: 'Carotte' },
		{ id: 2, name: 'Poireau' },
		{ id: 3, name: 'Navet' },
	];

	function openPanel(opts: Entity[] = options): void {
		fixture.componentRef.setInput('options', opts);
		fixture.detectChanges();
		component.openPanel();
		fixture.detectChanges();
		tick(20);
		fixture.detectChanges();
	}

	beforeEach(() => {
		TestBed.configureTestingModule({
			imports: [LuMultiSelectInputComponent],
		});

		fixture = TestBed.createComponent<LuMultiSelectInputComponent<Entity>>(LuMultiSelectInputComponent);
		component = fixture.componentInstance;
		fixture.detectChanges();
		overlayContainerElement = TestBed.inject(OverlayContainer).getContainerElement();
	});

	it('should render a multiselectable lu-listbox carrying the listbox role', fakeAsync(() => {
		openPanel();

		const listbox = overlayContainerElement.querySelector('lu-listbox')!;
		expect(listbox).toBeTruthy();
		expect(listbox.getAttribute('role')).toBe('listbox');
		expect(listbox.getAttribute('aria-multiselectable')).toBe('true');
		expect(listbox.classList).toContain('mod-multiple');

		// The role moved from the scroll container to the listbox itself
		const pickerContent = overlayContainerElement.querySelector('.lu-select-panel-layout-content')!;
		expect(pickerContent.hasAttribute('role')).toBe(false);

		expect(overlayContainerElement.querySelectorAll('lu-select-option').length).toBe(3);
	}));

	it('should render a single checkbox per option', fakeAsync(() => {
		openPanel();

		const optionHost = overlayContainerElement.querySelector('lu-select-option')!;
		// lu-select-option is only the behavioural host; the option role lives on lu-listbox-option
		expect(optionHost.getAttribute('role')).toBe('presentation');
		expect(optionHost.querySelector('lu-listbox-option')!.getAttribute('role')).toBe('option');
		expect(optionHost.querySelectorAll('.checkboxField').length).toBe(1);
	}));

	it('should reflect selection on aria-selected and is-selected class of the listbox option', fakeAsync(() => {
		component.writeValue([options[1]]);
		openPanel();

		const listboxOptions = Array.from(overlayContainerElement.querySelectorAll('lu-listbox-option'));
		const selected = listboxOptions.filter((option) => option.getAttribute('aria-selected') === 'true');
		expect(selected.length).toBe(1);
		expect(selected[0].textContent).toContain('Poireau');
		expect(selected[0].classList).toContain('is-selected');
	}));

	it('should expose a partially selected option through aria-checked rather than aria-selected', fakeAsync(() => {
		openPanel();

		const host = overlayContainerElement.querySelectorAll<HTMLElement>('lu-select-option')[1];
		// The panel does not compute a partial state yet: drive it the way a parent row will
		getDebugNode(host)!.injector.get(ɵCoreSelectPanelElement).isMixed.set(true);
		fixture.detectChanges();

		const listboxOption = host.querySelector('lu-listbox-option')!;
		expect(listboxOption.getAttribute('aria-checked')).toBe('mixed');
		expect(listboxOption.hasAttribute('aria-selected')).toBe(false);
	}));

	it('should name each group by its label, with ids distinct from the group itself', fakeAsync(() => {
		component.groupingSignal.set({ selector: (option) => (option.id < 3 ? 'Légumes racines' : 'Autres'), content: 'Groupe' });
		openPanel();

		const groups = overlayContainerElement.querySelectorAll('lu-listbox-option[role="group"]');
		expect(groups.length).toBe(2);

		const firstGroup = groups[0];
		const labelId = firstGroup.getAttribute('aria-labelledby')!;
		// aria-labelledby is a space-separated id list, so the label id must not carry the group key
		expect(labelId).toMatch(/-group-label-0$/);
		// The group must be labelled by its label element, not by itself
		expect(firstGroup.getAttribute('id')).not.toBe(labelId);
		expect(overlayContainerElement.querySelectorAll(`[id="${labelId}"]`).length).toBe(1);
		const label = firstGroup.querySelector(`[id="${labelId}"]`)!;
		expect(label).toBeTruthy();
		expect(label.textContent).toContain('Groupe');
	}));

	it('should render ungrouped options at the top level, without a group header nor a group action', fakeAsync(() => {
		component.grouping = { selector: (option) => (option.id === 1 ? ɵLU_UNGROUPED_OPTIONS : 'Autres'), content: 'Groupe' };
		openPanel();

		const groups = overlayContainerElement.querySelectorAll('lu-listbox-option[role="group"]');
		expect(groups.length).toBe(1);
		expect(overlayContainerElement.querySelectorAll('[group-action]').length).toBe(1);

		const firstOption = overlayContainerElement.querySelector('lu-listbox-option[role="option"]')!;
		expect(firstOption.textContent).toContain('Carotte');
		expect(firstOption.closest('lu-listbox-option[role="group"]')).toBeNull();
	}));

	it('should toggle the clicked option in the emitted value', fakeAsync(() => {
		const onChange = vi.fn();
		component.registerOnChange(onChange);
		openPanel();

		const hosts = overlayContainerElement.querySelectorAll<HTMLElement>('lu-select-option');
		hosts[2].click();
		fixture.detectChanges();

		expect(onChange).toHaveBeenCalledWith([options[2]]);
	}));

	it('should unselect a selected option when it is clicked', fakeAsync(() => {
		const onChange = vi.fn();
		component.writeValue([options[0], options[1]]);
		component.registerOnChange(onChange);
		openPanel();

		const hosts = overlayContainerElement.querySelectorAll<HTMLElement>('lu-select-option');
		hosts[1].click();
		fixture.detectChanges();

		expect(onChange).toHaveBeenLastCalledWith([options[0]]);
	}));

	it('should display the empty state and keep the add option visible outside the listbox', fakeAsync(() => {
		fixture.componentRef.setInput('addOptionStrategy', 'always');
		openPanel([]);

		const listbox = overlayContainerElement.querySelector('lu-listbox')!;
		expect(listbox.querySelector('lu-listbox-option[aria-hidden="true"]')).toBeTruthy();

		const addOption = overlayContainerElement.querySelector<HTMLElement>('lu-listbox-option.mod-add')!;
		expect(addOption).toBeTruthy();
		expect(addOption.closest('lu-listbox')).toBeNull();
		expect(addOption.getAttribute('id')).toBe('picker-content-add');
	}));

	describe('listbox status', () => {
		function listbox(): HTMLElement {
			return overlayContainerElement.querySelector<HTMLElement>('lu-listbox')!;
		}

		it('should announce the loading state rather than the empty state while options are fetched', fakeAsync(() => {
			fixture.componentRef.setInput('loading', true);
			openPanel([]);

			// Loading takes precedence: the "no result" option must never flash during a fetch
			expect(listbox().querySelector('lu-listbox-option[empty]')).toBeNull();
			expect(listbox().textContent).toContain('Loading...');
		}));

		it('should tell that there are no options when nothing is searched', fakeAsync(() => {
			openPanel([]);

			expect(listbox().querySelector('lu-listbox-option[empty]')!.textContent).toContain('There are no values available.');
		}));

		it('should tell that the search has no results when a clue is typed', fakeAsync(() => {
			openPanel([]);

			component.clueChanged('zzz');
			fixture.detectChanges();
			tick(20);
			fixture.detectChanges();

			expect(listbox().querySelector('lu-listbox-option[empty]')!.textContent).toContain('We couldn’t find any results that match your search.');
		}));
	});

	describe('pagination', () => {
		function scrollContentTo(scrollTop: number): void {
			const content = overlayContainerElement.querySelector<HTMLElement>('.lu-select-panel-layout-content')!;
			// happy-dom does not lay out, so the scroll metrics are simulated
			Object.defineProperty(content, 'scrollHeight', { configurable: true, value: 500 });
			Object.defineProperty(content, 'clientHeight', { configurable: true, value: 200 });
			content.scrollTop = scrollTop;
			content.dispatchEvent(new Event('scroll'));
			fixture.detectChanges();
		}

		it('should request the next page only when scrolled to the bottom', fakeAsync(() => {
			const nextPage = vi.fn();
			component.nextPage.subscribe(nextPage);
			openPanel();

			scrollContentTo(100);
			expect(nextPage).not.toHaveBeenCalled();

			scrollContentTo(300);
			expect(nextPage).toHaveBeenCalledOnce();
		}));
	});
});

type TreeNodeEntity = { id: number; name: string; parentId: number | null };

describe('LuMultiSelectPanelComponent (tree mode)', () => {
	// One branch: "Red" (1) → "Tomato" (2), "Radish" (3)
	const red: TreeNodeEntity = { id: 1, name: 'Red', parentId: null };
	const tomato: TreeNodeEntity = { id: 2, name: 'Tomato', parentId: 1 };
	const radish: TreeNodeEntity = { id: 3, name: 'Radish', parentId: 1 };
	// A second root, so collapsing the first branch leaves somewhere for the keyboard to land
	const blue: TreeNodeEntity = { id: 4, name: 'Blue', parentId: null };
	const tree = [red, tomato, radish, blue];

	@Component({
		template: `<lu-multi-select
			[treeSelect]="groupingFn"
			[collapsable]="collapsable"
			[parentStandsForChildren]="parentStandsForChildren"
			[options]="options"
			[optionKey]="optionKey"
			[(ngModel)]="value"
		/>`,
		imports: [LuMultiSelectInputComponent, TreeSelectDirective, FormsModule],
		changeDetection: ChangeDetectionStrategy.OnPush,
	})
	class HostComponent {
		readonly options = tree;
		readonly optionKey = (node: TreeNodeEntity) => node.id;
		readonly groupingFn = (node: TreeNodeEntity): TreeNodeEntity | null => tree.find((candidate) => candidate.id === node.parentId) ?? null;
		value: TreeNodeEntity[] = [];
		collapsable = false;
		parentStandsForChildren = false;
	}

	let fixture: ComponentFixture<HostComponent>;
	let overlayContainerElement: HTMLElement;

	function openPanel(): void {
		fixture.detectChanges();
		const select = fixture.debugElement.children[0].componentInstance as LuMultiSelectInputComponent<TreeNodeEntity>;
		select.openPanel();
		fixture.detectChanges();
		tick(20);
		fixture.detectChanges();
	}

	const KEY_CODES: Record<string, number> = { ArrowLeft: 37, ArrowRight: 39, ArrowDown: 40 };

	function pressKey(key: string): KeyboardEvent {
		const host = fixture.debugElement.children[0].nativeElement as HTMLElement;
		// CDK's ActiveDescendantKeyManager reads event.keyCode, which happy-dom won't infer from `key`.
		const event = new KeyboardEvent('keydown', { key, keyCode: KEY_CODES[key], bubbles: true, cancelable: true });
		host.dispatchEvent(event);
		fixture.detectChanges();
		tick();
		fixture.detectChanges();
		return event;
	}

	function rootRow(): HTMLElement {
		return overlayContainerElement.querySelectorAll<HTMLElement>('lu-select-option')[0].querySelector('lu-listbox-option')!;
	}

	function clickBranchRoot(): void {
		// The first option is the root of the "Red" branch, its children are nested inside
		overlayContainerElement.querySelector<HTMLElement>('lu-select-option')!.click();
		fixture.detectChanges();
		tick();
		fixture.detectChanges();
	}

	beforeEach(() => {
		TestBed.configureTestingModule({ imports: [HostComponent] });
		fixture = TestBed.createComponent(HostComponent);
		overlayContainerElement = TestBed.inject(OverlayContainer).getContainerElement();
	});

	it('should select then unselect a whole branch when its root is clicked', fakeAsync(() => {
		fixture.detectChanges();
		const select = fixture.debugElement.children[0].componentInstance as LuMultiSelectInputComponent<TreeNodeEntity>;
		select.openPanel();
		fixture.detectChanges();
		tick(20);
		fixture.detectChanges();

		clickBranchRoot();
		expect(fixture.componentInstance.value).toEqual([red, tomato, radish]);

		clickBranchRoot();
		expect(fixture.componentInstance.value).toEqual([]);
	}));

	it('should fold a branch that holds children when the tree select is collapsable', fakeAsync(() => {
		fixture.componentInstance.collapsable = true;
		openPanel();

		const options = overlayContainerElement.querySelectorAll<HTMLElement>('lu-select-option');
		const root = options[0].querySelector('lu-listbox-option')!;
		expect(root.getAttribute('aria-expanded')).toBe('false');
		expect(root.querySelector('.listboxOption-content-disclosure')).toBeTruthy();

		// A leaf has nothing to fold, so it gets neither the state nor a chevron: only the empty slot
		// that keeps it aligned with the rows that have one
		const leaf = options[1].querySelector('lu-listbox-option')!;
		expect(leaf.hasAttribute('aria-expanded')).toBe(false);
		expect(leaf.querySelector('.listboxOption-content-disclosure')).toBeTruthy();
		expect(leaf.querySelector('.listboxOption-content-disclosure-icon')).toBeNull();
	}));

	it('should count the selected rows a folded branch holds on its row, and only while folded', fakeAsync(() => {
		fixture.componentInstance.collapsable = true;
		fixture.componentInstance.value = [tomato];
		openPanel();

		const badge = () => rootRow().querySelector(':scope > .listboxOption-content lu-numeric-badge');
		expect(badge()?.textContent?.trim()).toBe('1');
		// The badge is hidden from assistive technologies, which read the count from the row's own text
		expect(badge()?.getAttribute('aria-hidden')).toBe('true');
		expect(rootRow().querySelector(':scope > .listboxOption-content .pr-u-mask')?.textContent?.trim()).toBe('1 selected');

		// Unfolded, the selected rows show for themselves
		pressKey('ArrowRight');
		expect(badge()).toBeNull();
	}));

	it('should not count anything on a folded branch selected itself', fakeAsync(() => {
		fixture.componentInstance.collapsable = true;
		fixture.componentInstance.value = [red, tomato, radish];
		openPanel();

		expect(rootRow().querySelector('lu-numeric-badge')).toBeNull();
	}));

	it('should unfold and fold the highlighted branch with the arrow keys', fakeAsync(() => {
		fixture.componentInstance.collapsable = true;
		openPanel();

		// The first row is highlighted as soon as the panel opens
		expect(rootRow().getAttribute('aria-expanded')).toBe('false');

		expect(pressKey('ArrowRight').defaultPrevented).toBe(true);
		expect(rootRow().getAttribute('aria-expanded')).toBe('true');

		pressKey('ArrowLeft');
		expect(rootRow().getAttribute('aria-expanded')).toBe('false');
	}));

	function activeRowName(): string {
		const input = fixture.debugElement.children[0].nativeElement.querySelector('input') as HTMLInputElement;
		const active = document.getElementById(input.getAttribute('aria-activedescendant') ?? '');
		return active?.querySelector(':scope > .listboxOption-content .listboxOption-content-value')?.textContent?.trim() ?? '';
	}

	it('should move to the first child, then back to the parent, with the arrow keys', fakeAsync(() => {
		fixture.componentInstance.collapsable = true;
		openPanel();

		pressKey('ArrowRight');
		expect(rootRow().getAttribute('aria-expanded')).toBe('true');
		expect(activeRowName()).toBe('Red');

		// Already unfolded: the next press goes down into it
		pressKey('ArrowRight');
		expect(activeRowName()).toBe('Tomato');

		// A leaf has nothing to fold, so ArrowLeft climbs to its parent and leaves it unfolded
		pressKey('ArrowLeft');
		expect(activeRowName()).toBe('Red');
		expect(rootRow().getAttribute('aria-expanded')).toBe('true');
	}));

	it('should expose the depth and position of every row, and announce a tree', fakeAsync(() => {
		fixture.componentInstance.collapsable = true;
		openPanel();
		pressKey('ArrowRight');

		const rows = [...overlayContainerElement.querySelectorAll<HTMLElement>('lu-listbox-option[role="treeitem"]')];
		const describe = (row: HTMLElement) => ['aria-level', 'aria-posinset', 'aria-setsize'].map((name) => row.getAttribute(name)).join('/');
		expect(rows.map(describe)).toEqual(['1/1/2', '2/1/2', '2/2/2', '1/2/2']);

		const input = fixture.debugElement.children[0].nativeElement.querySelector('input') as HTMLInputElement;
		expect(input.getAttribute('aria-haspopup')).toBe('tree');
	}));

	it('should leave the arrow keys to the caret while a clue is typed', fakeAsync(() => {
		fixture.componentInstance.collapsable = true;
		openPanel();

		const select = fixture.debugElement.children[0].componentInstance as LuMultiSelectInputComponent<TreeNodeEntity>;
		// Set straight on the field rather than through clueChanged, which also resets the highlight:
		// what is pinned here is the guard alone, on an open panel whose first row is highlighted.
		select.clue = 'red';
		fixture.detectChanges();

		expect(select.isPanelOpen).toBe(true);
		// Not consumed: the caret must stay free to move through the text that was typed
		expect(pressKey('ArrowRight').defaultPrevented).toBe(false);
		expect(rootRow().getAttribute('aria-expanded')).toBe('false');
	}));

	it('should skip the rows a folded branch hides when navigating down', fakeAsync(() => {
		fixture.componentInstance.collapsable = true;
		openPanel();

		const hosts = overlayContainerElement.querySelectorAll<HTMLElement>('lu-select-option');
		// Red is folded, so Tomato and Radish are hidden and ArrowDown must reach the Blue root
		pressKey('ArrowDown');

		expect(hosts[1].classList).not.toContain('is-highlighted');
		expect(hosts[2].classList).not.toContain('is-highlighted');
		expect(hosts[3].textContent).toContain('Blue');
		expect(hosts[3].classList).toContain('is-highlighted');
	}));

	it('should publish a branch alone when it stands for what it holds', fakeAsync(() => {
		fixture.componentInstance.parentStandsForChildren = true;
		openPanel();

		clickBranchRoot();

		// A rule covers its children, including the ones added later: expanding it into the children
		// known right now would freeze the selection.
		expect(fixture.componentInstance.value).toEqual([red]);
	}));

	it('should show the children a rule covers as checked, without putting them in the value', fakeAsync(() => {
		fixture.componentInstance.parentStandsForChildren = true;
		openPanel();

		clickBranchRoot();

		const child = overlayContainerElement.querySelectorAll<HTMLElement>('lu-select-option')[1].querySelector('lu-listbox-option')!;
		// Covered by the rule, so it reads as checked — and stays actionable, unchecking it breaks the rule
		expect(child.getAttribute('aria-selected')).toBe('true');
		expect(child.getAttribute('aria-disabled')).toBe('false');
		expect(fixture.componentInstance.value).toEqual([red]);
	}));

	it('should absorb the rows it covers when the rule is selected after them', fakeAsync(() => {
		fixture.componentInstance.parentStandsForChildren = true;
		openPanel();

		// Tomato first, on its own, then the branch that stands for it
		overlayContainerElement.querySelectorAll<HTMLElement>('lu-select-option')[1].click();
		fixture.detectChanges();
		tick();
		expect(fixture.componentInstance.value).toEqual([tomato]);

		clickBranchRoot();

		// The rule covers it, so listing it next to the rule would say the same thing twice
		expect(fixture.componentInstance.value).toEqual([red]);
	}));

	it('should break the rule apart when one of the rows it covers is unchecked', fakeAsync(() => {
		fixture.componentInstance.parentStandsForChildren = true;
		openPanel();
		clickBranchRoot();

		// Tomato was covered by the rule; unchecking it turns that rule into the list it stood for,
		// minus the row just unchecked — Radish alone.
		overlayContainerElement.querySelectorAll<HTMLElement>('lu-select-option')[1].click();
		fixture.detectChanges();
		tick();
		fixture.detectChanges();

		expect(fixture.componentInstance.value).toEqual([radish]);
	}));

	function typeClue(clue: string): void {
		(fixture.debugElement.children[0].componentInstance as LuMultiSelectInputComponent<TreeNodeEntity>).clueChanged(clue);
		fixture.detectChanges();
		tick();
		fixture.detectChanges();
	}

	function tomatoRow(): HTMLElement {
		return overlayContainerElement.querySelectorAll<HTMLElement>('lu-select-option')[1].querySelector('lu-listbox-option')!;
	}

	it('should keep the rows a rule covers from being unchecked while a clue is typed', fakeAsync(() => {
		fixture.componentInstance.parentStandsForChildren = true;
		openPanel();
		clickBranchRoot();

		// A search may hide rows the rule covers: breaking it now would hand back the visible ones only
		typeClue('to');
		expect(tomatoRow().getAttribute('aria-disabled')).toBe('true');

		tomatoRow().click();
		fixture.detectChanges();
		tick();
		expect(fixture.componentInstance.value).toEqual([red]);

		typeClue('');
		expect(tomatoRow().getAttribute('aria-disabled')).toBe('false');
	}));

	it('should unfold every branch while a clue is typed, and fold them back once it is cleared', fakeAsync(() => {
		fixture.componentInstance.collapsable = true;
		openPanel();
		expect(rootRow().getAttribute('aria-expanded')).toBe('false');

		// A match must never stay hidden under a folded parent
		typeClue('to');
		expect(rootRow().getAttribute('aria-expanded')).toBe('true');

		// Folded by hand during the search: holds until the clue changes
		rootRow().querySelector<HTMLElement>('.listboxOption-content-disclosure')!.click();
		fixture.detectChanges();
		expect(rootRow().getAttribute('aria-expanded')).toBe('false');

		typeClue('tom');
		expect(rootRow().getAttribute('aria-expanded')).toBe('true');

		typeClue('');
		expect(rootRow().getAttribute('aria-expanded')).toBe('false');
	}));
});

describe('LuMultiSelectPanelComponent (tree mode, options changing)', () => {
	// "Europe" (1) → "France" (2) → "Paris" (3), and "Germany" (4) → "Berlin" (5)
	const europe: TreeNodeEntity = { id: 1, name: 'Europe', parentId: null };
	const france: TreeNodeEntity = { id: 2, name: 'France', parentId: 1 };
	const paris: TreeNodeEntity = { id: 3, name: 'Paris', parentId: 2 };
	const germany: TreeNodeEntity = { id: 4, name: 'Germany', parentId: 1 };
	const berlin: TreeNodeEntity = { id: 5, name: 'Berlin', parentId: 4 };
	const tree = [europe, france, paris, germany, berlin];

	@Component({
		template: `<lu-multi-select [treeSelect]="groupingFn" collapsable [options]="options()" [optionKey]="optionKey" [(ngModel)]="value" />`,
		imports: [LuMultiSelectInputComponent, TreeSelectDirective, FormsModule],
		changeDetection: ChangeDetectionStrategy.OnPush,
	})
	class HostComponent {
		readonly options = signal(tree);
		readonly optionKey = (node: TreeNodeEntity) => node.id;
		readonly groupingFn = (node: TreeNodeEntity): TreeNodeEntity | null => tree.find((candidate) => candidate.id === node.parentId) ?? null;
		value: TreeNodeEntity[] = [];
	}

	let fixture: ComponentFixture<HostComponent>;
	let overlayContainerElement: HTMLElement;

	function row(name: string): HTMLElement {
		return [...overlayContainerElement.querySelectorAll<HTMLElement>('lu-listbox-option')].find(
			(option) => option.querySelector(':scope > .listboxOption-content .listboxOption-content-value')?.textContent?.trim() === name,
		)!;
	}

	function unfold(name: string): void {
		row(name).querySelector<HTMLElement>(':scope > .listboxOption-content .listboxOption-content-disclosure')!.click();
		fixture.detectChanges();
	}

	beforeEach(fakeAsync(() => {
		TestBed.configureTestingModule({ imports: [HostComponent] });
		fixture = TestBed.createComponent(HostComponent);
		overlayContainerElement = TestBed.inject(OverlayContainer).getContainerElement();
		fixture.detectChanges();
		(fixture.debugElement.children[0].componentInstance as LuMultiSelectInputComponent<TreeNodeEntity>).openPanel();
		fixture.detectChanges();
		tick(20);
		fixture.detectChanges();
	}));

	it('should keep the unfolding of a branch with its own node when the options change', fakeAsync(() => {
		unfold('Europe');
		unfold('France');
		expect(row('France').getAttribute('aria-expanded')).toBe('true');
		expect(row('Germany').getAttribute('aria-expanded')).toBe('false');

		// France leaves: Germany takes its place, and must not inherit its unfolded state
		fixture.componentInstance.options.set([europe, germany, berlin]);
		fixture.detectChanges();
		tick();
		fixture.detectChanges();

		expect(row('Germany').getAttribute('aria-expanded')).toBe('false');
	}));
});

describe('LuMultiSelectPanelComponent (tree mode, three levels)', () => {
	// "Europe" (1) → "France" (2) → "Paris" (3), "Lyon" (4)
	const europe: TreeNodeEntity = { id: 1, name: 'Europe', parentId: null };
	const france: TreeNodeEntity = { id: 2, name: 'France', parentId: 1 };
	const paris: TreeNodeEntity = { id: 3, name: 'Paris', parentId: 2 };
	const lyon: TreeNodeEntity = { id: 4, name: 'Lyon', parentId: 2 };
	const tree = [europe, france, paris, lyon];

	@Component({
		template: `<lu-multi-select [treeSelect]="groupingFn" parentStandsForChildren [options]="options" [optionKey]="optionKey" [(ngModel)]="value" />`,
		imports: [LuMultiSelectInputComponent, TreeSelectDirective, FormsModule],
		changeDetection: ChangeDetectionStrategy.OnPush,
	})
	class HostComponent {
		readonly options = tree;
		readonly optionKey = (node: TreeNodeEntity) => node.id;
		readonly groupingFn = (node: TreeNodeEntity): TreeNodeEntity | null => tree.find((candidate) => candidate.id === node.parentId) ?? null;
		value: TreeNodeEntity[] = [];
	}

	let fixture: ComponentFixture<HostComponent>;
	let overlayContainerElement: HTMLElement;

	function clickRow(index: number): void {
		overlayContainerElement.querySelectorAll<HTMLElement>('lu-select-option')[index].click();
		fixture.detectChanges();
		tick();
		fixture.detectChanges();
	}

	beforeEach(fakeAsync(() => {
		TestBed.configureTestingModule({ imports: [HostComponent] });
		fixture = TestBed.createComponent(HostComponent);
		overlayContainerElement = TestBed.inject(OverlayContainer).getContainerElement();
		fixture.detectChanges();
		(fixture.debugElement.children[0].componentInstance as LuMultiSelectInputComponent<TreeNodeEntity>).openPanel();
		fixture.detectChanges();
		tick(20);
		fixture.detectChanges();
	}));

	it('should leave the unchecked row covered by nothing when the broken rule had levels below it', fakeAsync(() => {
		clickRow(0);
		expect(fixture.componentInstance.value).toEqual([europe]);

		// Paris was covered by the Europe rule. France cannot replace it: it stands for Paris too, so
		// it would cover the very row just unchecked — only Lyon is left standing.
		clickRow(2);

		expect(fixture.componentInstance.value).toEqual([lyon]);
	}));
});

describe('LuMultiSelectPanelComponent (tree mode, disabled rows)', () => {
	// "Red" (1) → "Tomato" (2, disabled), "Radish" (3)
	const red: TreeNodeEntity = { id: 1, name: 'Red', parentId: null };
	const tomato: TreeNodeEntity = { id: 2, name: 'Tomato', parentId: 1 };
	const radish: TreeNodeEntity = { id: 3, name: 'Radish', parentId: 1 };
	const tree = [red, tomato, radish];

	@Component({
		template: `
			<lu-multi-select #ref [treeSelect]="groupingFn" collapsable [options]="options" [optionKey]="optionKey" [(ngModel)]="value">
				<ng-template luOption [luOptionSelect]="ref" let-node>
					<span [luDisabledOption]="node.id === 2">{{ node.name }}</span>
				</ng-template>
			</lu-multi-select>
		`,
		imports: [LuMultiSelectInputComponent, TreeSelectDirective, LuOptionDirective, LuDisabledOptionDirective, FormsModule],
		changeDetection: ChangeDetectionStrategy.OnPush,
	})
	class HostComponent {
		readonly options = tree;
		readonly optionKey = (node: TreeNodeEntity) => node.id;
		readonly groupingFn = (node: TreeNodeEntity): TreeNodeEntity | null => tree.find((candidate) => candidate.id === node.parentId) ?? null;
		value: TreeNodeEntity[] = [];
	}

	let fixture: ComponentFixture<HostComponent>;
	let overlayContainerElement: HTMLElement;

	function pressArrowRight(): void {
		const host = fixture.debugElement.children[0].nativeElement as HTMLElement;
		host.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', keyCode: 39, bubbles: true, cancelable: true }));
		fixture.detectChanges();
		tick();
		fixture.detectChanges();
	}

	beforeEach(fakeAsync(() => {
		TestBed.configureTestingModule({ imports: [HostComponent] });
		fixture = TestBed.createComponent(HostComponent);
		overlayContainerElement = TestBed.inject(OverlayContainer).getContainerElement();
		fixture.detectChanges();
		(fixture.debugElement.children[0].componentInstance as LuMultiSelectInputComponent<TreeNodeEntity>).openPanel();
		fixture.detectChanges();
		tick(20);
		fixture.detectChanges();
	}));

	it('should pass over a disabled first child when ArrowRight goes down into a branch', fakeAsync(() => {
		pressArrowRight();
		pressArrowRight();

		const input = fixture.debugElement.children[0].nativeElement.querySelector('input') as HTMLInputElement;
		const active = document.getElementById(input.getAttribute('aria-activedescendant') ?? '');
		// Tomato is disabled: the arrow keys never stop on it, and neither does the move into the branch
		expect(active?.textContent?.trim()).toBe('Radish');
		expect(overlayContainerElement.querySelectorAll<HTMLElement>('lu-select-option')[1].classList).not.toContain('is-highlighted');
	}));
});
