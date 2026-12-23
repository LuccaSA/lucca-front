import { OverlayContainer } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { LuOptionComparer, TreeGroupingFn, ɵLU_UNGROUPED_OPTIONS } from '@lucca-front/ng/core-select';
import { TreeSelectDirective } from '@lucca-front/ng/tree-select';
import { LuSimpleSelectInputComponent } from '../input/select-input.component';

type Entity = { id: number; name: string };
type TreeEntity = { id: number; name: string; parentId?: number };

describe('LuSelectPanelComponent (listbox rendering)', () => {
	let fixture: ComponentFixture<LuSimpleSelectInputComponent<Entity>>;
	let component: LuSimpleSelectInputComponent<Entity>;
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
			imports: [LuSimpleSelectInputComponent],
		});

		fixture = TestBed.createComponent<LuSimpleSelectInputComponent<Entity>>(LuSimpleSelectInputComponent);
		component = fixture.componentInstance;
		fixture.detectChanges();
		overlayContainerElement = TestBed.inject(OverlayContainer).getContainerElement();
	});

	it('should render options inside a lu-listbox', fakeAsync(() => {
		openPanel();

		const listbox = overlayContainerElement.querySelector('lu-listbox')!;
		expect(listbox).toBeTruthy();
		expect(listbox.getAttribute('role')).toBe('listbox');
		expect(listbox.classList).toContain('listboxOptionWrapper');

		const renderedOptions = overlayContainerElement.querySelectorAll('lu-select-option');
		expect(renderedOptions.length).toBe(3);
		expect(overlayContainerElement.textContent).toContain('Carotte');
	}));

	it('should keep the panel element host presentational and option semantics on the inner listbox option', fakeAsync(() => {
		openPanel();

		// lu-select-option is only the behavioural host (key manager, click); all the ARIA lives on lu-listbox-option
		const optionHost = overlayContainerElement.querySelector('lu-select-option')!;
		expect(optionHost.getAttribute('role')).toBe('presentation');
		expect(optionHost.hasAttribute('id')).toBe(false);

		const listboxOption = optionHost.querySelector('lu-listbox-option')!;
		expect(listboxOption).toBeTruthy();
		expect(listboxOption.getAttribute('role')).toBe('option');
		expect(listboxOption.getAttribute('id')).toBeTruthy();
		expect(listboxOption.hasAttribute('aria-selected')).toBe(true);
	}));

	it('should reflect selection with aria-selected and is-selected class on the listbox option', fakeAsync(() => {
		component.writeValue(options[1]);
		openPanel();

		const listboxOptions = Array.from(overlayContainerElement.querySelectorAll('lu-listbox-option'));
		const selected = listboxOptions.filter((option) => option.getAttribute('aria-selected') === 'true');
		expect(selected.length).toBe(1);
		expect(selected[0].textContent).toContain('Poireau');
		expect(selected[0].classList).toContain('is-selected');
	}));

	it('should bridge keyboard highlight to the is-hovered visual state', fakeAsync(() => {
		openPanel();
		tick();
		fixture.detectChanges();

		// The key manager highlights the first option on init
		const firstOption = overlayContainerElement.querySelector('lu-select-option')!;
		expect(firstOption.classList).toContain('is-highlighted');
		expect(firstOption.querySelector('.listboxOption-content')!.classList).toContain('is-hovered');
	}));

	it('should display the empty state through the listbox status option', fakeAsync(() => {
		openPanel([]);

		const listbox = overlayContainerElement.querySelector('lu-listbox')!;
		const emptyOption = listbox.querySelector('lu-listbox-option[aria-hidden="true"]')!;
		expect(emptyOption).toBeTruthy();
		expect(listbox.getAttribute('aria-describedby')).toBe(emptyOption.getAttribute('id'));
	}));

	it('should render groups as listbox group options with deterministic label ids', fakeAsync(() => {
		component.grouping = { selector: (option) => (option.id < 3 ? 'Légumes racines' : 'Autres'), content: 'Groupe' };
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
		expect(firstGroup.querySelectorAll('lu-listbox-option[role="option"]').length).toBe(2);
		expect(firstGroup.querySelector('[optgroup]')!.classList).toContain('listboxOptionWrapper');
	}));

	it('should render ungrouped options at the top level, without a group header', fakeAsync(() => {
		component.grouping = { selector: (option) => (option.id === 1 ? ɵLU_UNGROUPED_OPTIONS : 'Autres'), content: 'Groupe' };
		openPanel();

		const groups = overlayContainerElement.querySelectorAll('lu-listbox-option[role="group"]');
		expect(groups.length).toBe(1);
		expect(groups[0].querySelectorAll('lu-listbox-option[role="option"]').length).toBe(2);

		const firstOption = overlayContainerElement.querySelector('lu-listbox-option[role="option"]')!;
		expect(firstOption.textContent).toContain('Carotte');
		expect(firstOption.closest('lu-listbox-option[role="group"]')).toBeNull();
	}));

	it('should render the add option as a listbox option outside the listbox, visible even when empty', fakeAsync(() => {
		const onAddOption = vi.fn();
		component.addOption.subscribe(onAddOption);
		fixture.componentRef.setInput('addOptionStrategy', 'always');
		openPanel([]);

		const addOption = overlayContainerElement.querySelector<HTMLElement>('lu-listbox-option.mod-add')!;
		expect(addOption).toBeTruthy();
		// It must stay outside the lu-listbox so the empty state does not hide it
		expect(addOption.closest('lu-listbox')).toBeNull();
		expect(addOption.getAttribute('role')).toBe('option');
		expect(addOption.getAttribute('id')).toBe('picker-content-add');
		expect(addOption.hasAttribute('aria-selected')).toBe(false);

		addOption.click();
		expect(onAddOption).toHaveBeenCalled();
	}));

	it('should render tree branches with the listbox visuals', fakeAsync(() => {
		component.treeGenerator = {
			generateTrees: (items) => [{ node: items[0], children: [{ node: items[1] }, { node: items[2] }] }],
		};
		openPanel();

		const branches = overlayContainerElement.querySelectorAll('lu-tree-branch');
		expect(branches.length).toBe(3);

		const hosts = overlayContainerElement.querySelectorAll('lu-select-option');
		expect(hosts.length).toBe(3);
		hosts.forEach((host) => {
			// Inside a tree listbox each listbox option carries the treeitem role, the host stays presentational
			expect(host.getAttribute('role')).toBe('presentation');
			expect(host.querySelector('lu-listbox-option')!.getAttribute('role')).toBe('treeitem');
		});

		// The parent branch nests its children inside a listbox group wrapper; the listbox itself
		// derives the indentation from the DOM nesting of these wrappers
		const wrapper = overlayContainerElement.querySelector<HTMLElement>('lu-tree-branch .listboxOptionWrapper[role="group"]')!;
		expect(wrapper).toBeTruthy();
		expect(wrapper.querySelectorAll('lu-tree-branch').length).toBe(2);

		const nested = overlayContainerElement.querySelectorAll('lu-tree-branch lu-tree-branch lu-select-option');
		expect(nested.length).toBe(2);
	}));

	it('should emit the clicked option as new value', fakeAsync(() => {
		const onChange = vi.fn();
		component.registerOnChange(onChange);
		openPanel();

		const hosts = overlayContainerElement.querySelectorAll<HTMLElement>('lu-select-option');
		hosts[2].click();
		fixture.detectChanges();

		expect(onChange).toHaveBeenCalledWith(options[2]);
	}));

	it('should emit only the clicked node in tree mode and mark it as the selected tree item', fakeAsync(() => {
		const onChange = vi.fn();
		component.registerOnChange(onChange);
		component.writeValue(options[1]);
		component.treeGenerator = {
			generateTrees: (items) => [{ node: items[0], children: [{ node: items[1] }, { node: items[2] }] }],
		};
		openPanel();

		// Only the child is selected, its parent branch is not
		const selected = Array.from(overlayContainerElement.querySelectorAll('lu-listbox-option[aria-selected="true"]'));
		expect(selected.length).toBe(1);
		expect(selected[0].closest('lu-tree-branch lu-tree-branch')).not.toBeNull();
		expect(selected[0].textContent).toContain('Poireau');

		// In a simple select, clicking a parent selects that node alone, never its children
		overlayContainerElement.querySelector<HTMLElement>('lu-select-option')!.click();
		fixture.detectChanges();

		expect(onChange).toHaveBeenCalledExactlyOnceWith(options[0]);
	}));

	describe('initial highlight', () => {
		function highlightedOptionText(): string | null | undefined {
			return overlayContainerElement.querySelector('lu-select-option.is-highlighted')?.textContent;
		}

		it('should highlight the selected option on open', fakeAsync(() => {
			component.writeValue(options[2]);
			openPanel();
			tick();
			fixture.detectChanges();

			expect(highlightedOptionText()).toContain('Navet');
		}));

		it('should not highlight the selected option when the panel is opened with a clue', fakeAsync(() => {
			component.writeValue(options[2]);
			fixture.componentRef.setInput('options', options);
			fixture.detectChanges();

			component.clueChanged('a');
			fixture.detectChanges();
			tick(20);
			fixture.detectChanges();

			// The key manager falls back to the first option
			expect(highlightedOptionText()).toContain('Carotte');
		}));
	});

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

describe('LuSelectPanelComponent (initial highlight)', () => {
	@Component({
		selector: 'lu-simple-select-no-value-host',
		imports: [FormsModule, LuSimpleSelectInputComponent],
		changeDetection: ChangeDetectionStrategy.OnPush,
		template: ` <lu-simple-select [ngModel]="selected" [options]="options" [optionComparer]="comparer" /> `,
	})
	class NoValueHostComponent {
		selected: Entity | undefined = undefined;

		options: Entity[] = [
			{ id: 1, name: 'Carotte' },
			{ id: 2, name: 'Poireau' },
		];

		// a comparer only ever receives options, so it is free to dereference them
		comparer: LuOptionComparer<Entity> = (a, b) => a.id === b.id;
	}

	@Component({
		selector: 'lu-simple-select-no-value-tree-host',
		imports: [FormsModule, LuSimpleSelectInputComponent, TreeSelectDirective],
		changeDetection: ChangeDetectionStrategy.OnPush,
		template: ` <lu-simple-select [ngModel]="selected" [options]="options" [optionComparer]="comparer" [treeSelect]="groupingFn" /> `,
	})
	class NoValueTreeHostComponent {
		selected: TreeEntity | undefined = undefined;

		options: TreeEntity[] = [
			{ id: 1, name: 'Légumes' },
			{ id: 2, name: 'Carotte', parentId: 1 },
		];

		comparer: LuOptionComparer<TreeEntity> = (a, b) => a.id === b.id;

		groupingFn: TreeGroupingFn<TreeEntity> = (item, all) => all.find((o) => o.id === item.parentId) ?? null;
	}

	it('should open the panel without calling the option comparer when the control has no value', fakeAsync(() => {
		const fixture = TestBed.configureTestingModule({ imports: [NoValueHostComponent] }).createComponent(NoValueHostComponent);
		fixture.detectChanges();
		tick();

		const select = fixture.debugElement.query(By.directive(LuSimpleSelectInputComponent)).componentInstance as LuSimpleSelectInputComponent<Entity>;

		expect(() => {
			select.openPanel();
			fixture.detectChanges();
			tick(20);
			fixture.detectChanges();
		}).not.toThrow();
	}));

	it('should open the tree panel without calling the option comparer when the control has no value', fakeAsync(() => {
		const fixture = TestBed.configureTestingModule({ imports: [NoValueTreeHostComponent] }).createComponent(NoValueTreeHostComponent);
		fixture.detectChanges();
		tick();

		const select = fixture.debugElement.query(By.directive(LuSimpleSelectInputComponent)).componentInstance as LuSimpleSelectInputComponent<TreeEntity>;

		expect(() => {
			select.openPanel();
			fixture.detectChanges();
			tick(20);
			fixture.detectChanges();
		}).not.toThrow();

		expect(TestBed.inject(OverlayContainer).getContainerElement().querySelectorAll('lu-tree-branch').length).toBe(2);
	}));
});
