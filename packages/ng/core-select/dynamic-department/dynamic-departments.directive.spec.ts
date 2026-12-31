import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { TreeNode } from '@lucca-front/ng/core-select';
import { ILuDepartment } from '@lucca-front/ng/department';
import { LuMultiSelectInputComponent } from '@lucca-front/ng/multi-select';
import { LuCoreSelectDynamicDepartmentsDirective } from './dynamic-departments.directive';
import { LuDynamicDepartment } from './models';

const board = { id: 1, name: 'Board' };
const engineering = { id: 2, name: 'Engineering' };
const front = { id: 3, name: 'Front' };
const back = { id: 4, name: 'Back' };
const marketing = { id: 5, name: 'Marketing' };
const tree: TreeNode<ILuDepartment>[] = [{ node: board, children: [{ node: engineering, children: [{ node: front }, { node: back }] }, { node: marketing }] }];

const rule = (department: ILuDepartment): LuDynamicDepartment => ({ ...department, includeChildren: true });
const alone = (department: ILuDepartment): LuDynamicDepartment => ({ ...department, includeChildren: false });

@Component({
	selector: 'lu-dynamic-departments-host',
	imports: [LuMultiSelectInputComponent, LuCoreSelectDynamicDepartmentsDirective, FormsModule],
	template: `<lu-multi-select dynamicDepartments clearable [defaultValue]="defaultValue()" [(ngModel)]="value" />`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class HostComponent {
	readonly value = signal<LuDynamicDepartment[]>([]);
	readonly defaultValue = signal<LuDynamicDepartment[] | null>(null);
	readonly select = viewChild.required<LuMultiSelectInputComponent<ILuDepartment>>(LuMultiSelectInputComponent);
}

describe(LuCoreSelectDynamicDepartmentsDirective.name, () => {
	let httpTestingController: HttpTestingController;
	let fixture: ComponentFixture<HostComponent>;
	let host: HostComponent;
	let overlay: HTMLElement;

	beforeEach(() => {
		TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
		httpTestingController = TestBed.inject(HttpTestingController);
		overlay = TestBed.inject(OverlayContainer).getContainerElement();
		fixture = TestBed.createComponent(HostComponent);
		host = fixture.componentInstance;
	});

	function settle(): void {
		fixture.detectChanges();
		tick(300);
		httpTestingController.match((request) => request.url.endsWith('/tree')).forEach((request) => !request.cancelled && request.flush({ children: tree }));
		fixture.detectChanges();
		tick();
		fixture.detectChanges();
	}

	function openWith(value: LuDynamicDepartment[] = []): void {
		host.value.set(value);
		settle();
		host.select().openPanel();
		settle();
	}

	function rowOf({ name }: ILuDepartment): HTMLElement {
		return [...overlay.querySelectorAll<HTMLElement>('lu-select-option')].find((row) => row.querySelector('.listboxOption-content-value')?.textContent?.trim() === name)!;
	}

	function toggle(department: ILuDepartment): void {
		rowOf(department).click();
		settle();
	}

	function only(what: 'parent' | 'children', department: ILuDepartment): void {
		rowOf(department).querySelector<HTMLElement>(`.mod-${what}`)!.click();
		settle();
	}

	function checked(): string[] {
		return [board, engineering, front, back, marketing].filter((department) => rowOf(department).querySelector('lu-listbox-option')!.getAttribute('aria-selected') === 'true').map(({ name }) => name);
	}

	function chips(): string[] {
		return [...(fixture.nativeElement as HTMLElement).querySelectorAll('lu-chip')].map((chip) => chip.querySelector('lu-dynamic-department-displayer')!.textContent!.trim());
	}

	it('should store a rule and check the sub-departments it covers', fakeAsync(() => {
		openWith();
		toggle(engineering);

		expect(host.value()).toEqual([rule(engineering)]);
		expect(checked()).toEqual(['Engineering', 'Front', 'Back']);
		expect(chips()).toEqual(['Engineering and sub-departments']);
	}));

	it('should name a department without sub-departments plainly', fakeAsync(() => {
		openWith();
		toggle(marketing);

		expect(host.value()).toEqual([rule(marketing)]);
		expect(chips()).toEqual(['Marketing']);
	}));

	it('should select a department without its sub-departments, then unselect it', fakeAsync(() => {
		openWith([rule(engineering)]);
		only('parent', engineering);

		expect(host.value()).toEqual([alone(engineering)]);
		expect(checked()).toEqual(['Engineering']);
		expect(chips()).toEqual(['Engineering only']);

		only('parent', engineering);
		expect(host.value()).toEqual([]);
	}));

	it('should select the sub-departments without their department, then unselect them', fakeAsync(() => {
		openWith([rule(engineering)]);
		only('children', engineering);

		expect(host.value()).toEqual([alone(front), alone(back)]);
		expect(checked()).toEqual(['Front', 'Back']);

		only('children', engineering);
		expect(host.value()).toEqual([]);
	}));

	it('should keep a fixed list, department included, when a sub-department is unchecked', fakeAsync(() => {
		openWith([rule(board)]);
		toggle(front);

		expect(host.value()).toEqual([alone(board), alone(engineering), alone(back), alone(marketing)]);
		expect(checked()).toEqual(['Board', 'Engineering', 'Back', 'Marketing']);
	}));

	it('should uncheck what an unchecked sub-department holds too', fakeAsync(() => {
		openWith([rule(board)]);
		toggle(engineering);

		expect(host.value()).toEqual([alone(board), alone(marketing)]);
	}));

	it('should absorb the sub-departments already selected', fakeAsync(() => {
		openWith();
		toggle(front);
		toggle(marketing);
		toggle(board);

		expect(host.value()).toEqual([rule(board)]);
	}));

	it('should absorb the ones a search hides too', fakeAsync(() => {
		openWith([alone(marketing)]);
		host.select().clueChanged('front');
		settle();
		expect(rowOf(marketing)).toBeUndefined();

		toggle(board);

		expect(host.value()).toEqual([rule(board)]);
	}));

	it('should only offer the actions of the departments a rule does not cover', fakeAsync(() => {
		openWith([rule(board)]);

		const hasActions = (department: ILuDepartment) => !!rowOf(department).querySelector(':scope > lu-listbox-option > .listboxOption-content .listboxOption-content-treeActions');
		expect(hasActions(board)).toBe(true);
		expect(hasActions(engineering)).toBe(false);
		expect(hasActions(marketing)).toBe(false);
	}));

	it('should name the actions after departments', fakeAsync(() => {
		openWith();

		const actions = [...rowOf(engineering).querySelectorAll('.listboxOption-content-treeActions .pr-u-mask')].map((action) => action.textContent);
		expect(actions).toEqual(['Only this department (Ctrl + Enter)', 'Only sub-departments (Shift + Enter)']);
	}));

	it('should tell a rule from its department alone when comparing with the default value', fakeAsync(() => {
		host.defaultValue.set([rule(engineering)]);
		openWith([rule(engineering)]);
		expect(host.select().isFilterPillDefault()).toBe(true);

		only('parent', engineering);
		expect(host.value()).toEqual([alone(engineering)]);
		expect(host.select().isFilterPillDefault()).toBe(false);

		host.select().clearValue(new MouseEvent('click'));
		settle();
		expect(host.value()).toEqual([rule(engineering)]);
		expect(host.select().isFilterPillDefault()).toBe(true);
	}));

	it('should name a written rule before the tree is loaded', fakeAsync(() => {
		host.value.set([rule(engineering)]);
		settle();

		expect(chips()).toEqual(['Engineering and sub-departments']);
	}));
});
