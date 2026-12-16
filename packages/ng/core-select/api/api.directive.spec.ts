import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { LuSimpleSelectInputComponent } from '@lucca-front/ng/simple-select';
import { Observable, delay, map, of } from 'rxjs';
import type { MockInstance } from 'vitest';
import { ALuCoreSelectApiDirective, MAGIC_DEBOUNCE_DURATION } from './api.directive';

interface TestEntity {
	id: number;
	name: string;
}

@Directive({
	// eslint-disable-next-line @angular-eslint/directive-selector
	selector: 'lu-simple-select[testApi]',
})
class TestDirective extends ALuCoreSelectApiDirective<TestEntity> {
	protected override readonly params$ = this.clue$.pipe(
		map((clue) => ({
			...(clue ? { clue } : {}),
		})),
	);

	protected override optionKey = (option: TestEntity) => option.id;

	public override getOptions(): Observable<readonly TestEntity[]> {
		return of([{ id: 1, name: 'test' }]);
	}

	public setPageSize(size: number) {
		this.pageSize = size;
	}

	public override getOptionsPage(
		params: Record<string, string | number | boolean>,
		page: number,
	): Observable<{
		items: readonly TestEntity[];
		isLastPage: boolean;
	}> {
		return super.getOptionsPage(params, page);
	}
}

@Component({
	template: ` <lu-simple-select testApi />`,
	imports: [TestDirective, LuSimpleSelectInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class HostComponent {}

describe('ALuCoreSelectApiDirective', () => {
	let fixture: ComponentFixture<HostComponent>;
	let selectElement: HTMLElement;
	let select: LuSimpleSelectInputComponent<TestEntity>;
	let testApi: TestDirective;
	let getOptionsSpy: MockInstance;

	beforeEach(() => {
		TestBed.configureTestingModule({
			imports: [HostComponent],
		});

		fixture = TestBed.createComponent(HostComponent);

		const selectDebugElement = fixture.debugElement.query(By.directive(LuSimpleSelectInputComponent));
		selectElement = selectDebugElement.nativeElement as HTMLElement;
		select = selectDebugElement.componentInstance as LuSimpleSelectInputComponent<TestEntity>;
		testApi = fixture.debugElement.query(By.directive(TestDirective)).injector.get(TestDirective);
		getOptionsSpy = vi.spyOn(testApi, 'getOptions');
	});

	it('should query options when clicking on the select', fakeAsync(() => {
		selectElement.click();
		fixture.detectChanges();
		tick();

		expect(testApi.getOptions).toHaveBeenCalledTimes(1);
		expect(testApi.getOptions).toHaveBeenCalledWith({}, 0);
	}));

	it('should query options when ArrowDown keydown on the select', fakeAsync(() => {
		selectElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
		fixture.detectChanges();
		tick(10); // Wait for panel to be opened
		tick();

		expect(testApi.getOptions).toHaveBeenCalledTimes(1);
		expect(testApi.getOptions).toHaveBeenCalledWith({}, 0);
	}));

	it('should start the loader as soon as the panel opens', fakeAsync(() => {
		fixture.detectChanges(); // run ngOnInit first: the directive must observe the panel state before the assertion below
		tick(); // Component initialization uses a setTimeout :see_no_evil:
		getOptionsSpy.mockReturnValue(of([{ id: 1, name: 'test' }]).pipe(delay(300)));

		// Capture the loading state at the exact moment the panel opens: if the loader is off
		// at that point, the "no result" empty state flashes until the first fetch starts
		let loadingWhenPanelOpens: boolean | undefined;
		select.isPanelOpen$.subscribe((isOpen) => {
			if (isOpen) {
				loadingWhenPanelOpens = select.loading();
			}
		});

		select.openPanel();
		fixture.detectChanges();
		tick(); // openPanel defers its work in a setTimeout

		expect(loadingWhenPanelOpens).toBe(true);

		tick(300);
		tick();
		expect(select.loading()).toBe(false);
	}));

	it('should not restart the loader when the open state is re-emitted without a close', fakeAsync(() => {
		fixture.detectChanges();
		tick(); // Component initialization uses a setTimeout :see_no_evil:

		select.openPanel();
		fixture.detectChanges();
		tick(); // openPanel defers its work in a setTimeout
		tick();

		expect(select.loading()).toBe(false);

		// A filter pill whose popover closed without notifying the select re-emits `true` on the
		// next opening: no fetch runs on an open → open transition, so nothing would reset the loader
		select.onFilterPillOpened();
		fixture.detectChanges();
		tick();

		expect(select.loading()).toBe(false);
	}));

	it('should query options once when searching while the select is closed', fakeAsync(() => {
		tick(); // Component initialization uses a setTimeout :see_no_evil:
		select.clueChanged('test');
		fixture.detectChanges();
		tick(10); // Wait for panel to be opened
		tick(MAGIC_DEBOUNCE_DURATION);
		tick();

		expect(testApi.getOptions).toHaveBeenCalledTimes(1);
		expect(testApi.getOptions).toHaveBeenCalledWith({ clue: 'test' }, 0);

		tick(); // Avoid "1 periodic timer(s) still in the queue." because of the debounceTime(0) in the ALuCoreSelectApiDirective
	}));

	it('should debounce clue options', fakeAsync(() => {
		tick(); // Component initialization uses a setTimeout :see_no_evil:
		fixture.detectChanges();

		select.clueChanged('h');
		fixture.detectChanges();
		tick(MAGIC_DEBOUNCE_DURATION - 1);
		select.clueChanged('he');
		fixture.detectChanges();
		tick(MAGIC_DEBOUNCE_DURATION - 1);
		select.clueChanged('hey');
		fixture.detectChanges();
		tick(MAGIC_DEBOUNCE_DURATION);
		tick();

		expect(testApi.getOptions).toHaveBeenCalledTimes(1);
		expect(testApi.getOptions).toHaveBeenCalledWith({ clue: 'hey' }, 0);

		tick(); // Avoid "1 periodic timer(s) still in the queue." because of the debounceTime(0) in the ALuCoreSelectApiDirective
	}));

	it('should call each page will page not full', fakeAsync(() => {
		// Arrange
		tick(); // Component initialization uses a setTimeout :see_no_evil:
		testApi.setPageSize(2);

		// Act (Page 1)
		getOptionsSpy.mockReturnValue(
			of([
				{ id: 1, name: 'test 1' },
				{ id: 2, name: 'test 2' },
			]),
		);

		select.clueChanged('test');
		fixture.detectChanges();
		tick(10); // Wait for panel to be opened
		tick(MAGIC_DEBOUNCE_DURATION);

		// Act (Page 2)
		getOptionsSpy.mockReturnValue(
			of([
				{ id: 3, name: 'test 3' },
				{ id: 4, name: 'test 4' },
			]),
		);
		select.nextPage$.next();
		tick();

		// // Act (Page 3)
		getOptionsSpy.mockReturnValue(of([{ id: 5, name: 'test 5' }]));
		select.nextPage$.next();
		tick();

		// Act (do nothing)
		select.nextPage$.next();
		select.nextPage$.next();

		// // Assert
		expect(testApi.getOptions).toHaveBeenCalledTimes(3);

		let options: readonly TestEntity[] = [];

		options = select.dataSourceOptions();

		expect(options).toEqual([
			{ id: 1, name: 'test 1' },
			{ id: 2, name: 'test 2' },
			{ id: 3, name: 'test 3' },
			{ id: 4, name: 'test 4' },
			{ id: 5, name: 'test 5' },
		]);
	}));

	it('should accumulate pages that getOptions returns frozen', fakeAsync(() => {
		tick(); // Component initialization uses a setTimeout :see_no_evil:
		testApi.setPageSize(2);
		const firstPage = Object.freeze([
			{ id: 1, name: 'test 1' },
			{ id: 2, name: 'test 2' },
		]);
		const lastPage = Object.freeze([{ id: 3, name: 'test 3' }]);

		getOptionsSpy.mockReturnValue(of(firstPage));
		select.clueChanged('test');
		fixture.detectChanges();
		tick(10); // Wait for panel to be opened
		tick(MAGIC_DEBOUNCE_DURATION);

		getOptionsSpy.mockReturnValue(of(lastPage));
		select.nextPage$.next();
		tick();

		expect(select.dataSourceOptions()).toEqual([...firstPage, ...lastPage]);
	}));

	it('should allow multiple emission on same page', fakeAsync(() => {
		// Arrange
		tick(); // Component initialization uses a setTimeout :see_no_evil:
		testApi.setPageSize(2);

		const getPageSpy = vi.spyOn(testApi, 'getOptionsPage');
		getPageSpy.mockImplementation((_params, page) => {
			// Emit one list, then the same list with one more item
			return of(
				{
					items: [{ id: page * 2 + 1, name: `test ${page * 2 + 1}` }],
					isLastPage: false,
				},
				{
					items: [
						{ id: page * 2 + 1, name: `test ${page * 2 + 1}` },
						{ id: page * 2 + 2, name: `test ${page * 2 + 2}` },
					],
					isLastPage: false,
				},
			);
		});

		// Act (Page 1)
		select.openPanel();
		fixture.detectChanges();
		tick();

		// Act (Page 2)
		select.nextPage$.next();
		tick();

		// Assert
		let options: readonly TestEntity[] = [];
		options = select.dataSourceOptions();
		expect(options).toEqual([
			{ id: 1, name: 'test 1' },
			{ id: 2, name: 'test 2' },
			{ id: 3, name: 'test 3' },
			{ id: 4, name: 'test 4' },
		]);
	}));
});
