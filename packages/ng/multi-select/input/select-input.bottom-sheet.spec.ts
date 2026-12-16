import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { ApplicationRef, ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { LuCoreSelectTotalCountDirective } from '@lucca-front/ng/core-select';
import { SELECT_RESPONSIVE_DIALOG } from '@lucca-front/ng/core-select';
import { DialogComponent, LuDialogService } from '@lucca-front/ng/dialog';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { PopoverDirective } from '@lucca-front/ng/popover2';
import { BehaviorSubject, map, Observable } from 'rxjs';
import { vi } from 'vitest';
import { LuMultiSelection } from '../select.model';
import { LuMultiSelectWithSelectAllDirective } from './select-all/with-select-all.directive';
import { LuMultiSelectInputComponent } from './select-input.component';

type Entity = { id: number; name: string };

const options: Entity[] = [
	{ id: 1, name: 'test 1' },
	{ id: 2, name: 'test 2' },
];

/**
 * The select observes `injectMediaMinBreakpoint('XS', true)`, which matches while the viewport is *below*
 * the XS breakpoint, so this single subject drives bottom sheet mode.
 */
class FakeBreakpointObserver {
	readonly belowExtraSmallBreakpoint = new BehaviorSubject(false);

	observe(): Observable<BreakpointState> {
		return this.belowExtraSmallBreakpoint.pipe(map((matches) => ({ matches, breakpoints: {} })));
	}

	isMatched(): boolean {
		return this.belowExtraSmallBreakpoint.value;
	}
}

@Component({
	selector: 'lu-multi-select-bottom-sheet-host',
	imports: [FormsModule, LuMultiSelectInputComponent, FormFieldComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<lu-form-field label="Options">
			<lu-multi-select [ngModel]="selected" [options]="options" />
		</lu-form-field>
	`,
})
class HostComponent {
	selected: Entity[] = [];

	options: Entity[] = options;
}

@Component({
	selector: 'lu-multi-select-required-bottom-sheet-host',
	imports: [FormsModule, LuMultiSelectInputComponent, FormFieldComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<lu-form-field label="Options">
			<lu-multi-select [ngModel]="selected" [options]="options" required />
		</lu-form-field>
	`,
})
class RequiredHostComponent {
	selected: Entity[] = [];

	options: Entity[] = options;
}

@Component({
	selector: 'lu-multi-select-searchable-bottom-sheet-host',
	imports: [FormsModule, LuMultiSelectInputComponent, FormFieldComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	// Binding `clueChange` is what makes a select searchable: `searchable` is `clueChange$.observed`.
	template: `
		<lu-form-field label="Options">
			<lu-multi-select [ngModel]="selected" [options]="options" (clueChange)="clue = $event" />
		</lu-form-field>
	`,
})
class SearchableHostComponent {
	selected: Entity[] = [];

	options: Entity[] = options;

	clue = '';
}

@Component({
	selector: 'lu-multi-select-all-bottom-sheet-host',
	imports: [FormsModule, LuMultiSelectInputComponent, FormFieldComponent, LuMultiSelectWithSelectAllDirective, LuCoreSelectTotalCountDirective],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<lu-form-field label="Options">
			<lu-multi-select [ngModel]="selected" [options]="options" withSelectAll withSelectAllDisplayerLabel="options" [totalCount]="options.length" />
		</lu-form-field>
	`,
})
class SelectAllHostComponent {
	selected: LuMultiSelection<Entity> = { mode: 'none' };

	options: Entity[] = options;
}

/**
 * Pages of 10 options out of 25, the way a paginated consumer does it: `nextPage` extends the
 * `[options]` array, and asking for a page past the end leaves it unchanged.
 */
@Component({
	selector: 'lu-multi-select-paginated-bottom-sheet-host',
	imports: [FormsModule, LuMultiSelectInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: ` <lu-multi-select [ngModel]="selected" [options]="options" (nextPage)="loadNextPage()" /> `,
})
class PaginatedHostComponent {
	readonly allOptions: Entity[] = Array.from({ length: 25 }, (_, index) => ({ id: index, name: `test ${index}` }));

	selected: Entity[] = [];

	options: Entity[] = this.allOptions.slice(0, 10);

	nextPageCount = 0;

	loadNextPage(): void {
		this.nextPageCount++;
		this.options = this.allOptions.slice(0, this.options.length + 10);
	}
}

@Component({
	selector: 'lu-multi-select-stacked-dialog-host',
	imports: [FormsModule, LuMultiSelectInputComponent, DialogComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<lu-dialog stacked>
			<lu-multi-select [ngModel]="selected" [options]="options" />
		</lu-dialog>
	`,
})
class StackedDialogHostComponent {
	readonly select = viewChild.required(LuMultiSelectInputComponent<Entity>);

	selected: Entity[] = [];

	options: Entity[] = options;
}

@Component({
	selector: 'lu-multi-select-plain-dialog',
	imports: [DialogComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `<lu-dialog>Plain dialog</lu-dialog>`,
})
class PlainDialogComponent {}

@Component({
	selector: 'lu-multi-select-popover-in-stacked-dialog-host',
	imports: [FormsModule, LuMultiSelectInputComponent, DialogComponent, PopoverDirective],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<lu-dialog stacked>
			<button type="button" [luPopover2]="content">Open</button>
			<ng-template #content>
				<lu-multi-select [ngModel]="selected" [options]="options" />
			</ng-template>
		</lu-dialog>
	`,
})
class PopoverInStackedDialogHostComponent {
	readonly popover = viewChild.required(PopoverDirective);

	readonly select = viewChild.required(LuMultiSelectInputComponent<Entity>);

	selected: Entity[] = [];

	options: Entity[] = options;
}

describe(`${LuMultiSelectInputComponent.name} bottom sheet`, () => {
	let breakpointObserver: FakeBreakpointObserver;

	beforeEach(() => {
		breakpointObserver = new FakeBreakpointObserver();
		// The whole system is behind `SELECT_RESPONSIVE_DIALOG`, which is off unless the app provides it.
		TestBed.configureTestingModule({
			providers: [
				{ provide: BreakpointObserver, useValue: breakpointObserver },
				{ provide: SELECT_RESPONSIVE_DIALOG, useValue: true },
			],
		});
	});

	function createSelect(belowExtraSmallBreakpoint: boolean): { fixture: ComponentFixture<HostComponent>; select: LuMultiSelectInputComponent<Entity> } {
		breakpointObserver.belowExtraSmallBreakpoint.next(belowExtraSmallBreakpoint);
		const fixture = TestBed.createComponent(HostComponent);
		fixture.detectChanges();
		const select = fixture.debugElement.query(By.directive(LuMultiSelectInputComponent)).componentInstance as LuMultiSelectInputComponent<Entity>;
		return { fixture, select };
	}

	describe('overlay', () => {
		it('should open the panel as a dialog in sheet mode below the XS breakpoint', () => {
			// Arrange
			const { select } = createSelect(true);

			// Act
			select.openPanel();

			// Assert
			const pane = document.querySelector('.cdk-overlay-pane');
			expect(pane).toHaveClass('dialog');
			expect(pane).toHaveClass('mod-sheet');
			expect(pane).toHaveClass('mod-maxContent');
			// Scopes the select-specific dialog header tweaks (centered title, close button pulled out of
			// flow) so they don't leak onto unrelated `lu-dialog-header` usages elsewhere in the app.
			expect(pane).toHaveClass('mod-select');
			expect(document.querySelector('.dialog_backdrop')).not.toBeNull();
		});

		it('should keep anchoring the panel to the field when the SELECT_RESPONSIVE_DIALOG flag is left to its default', () => {
			// Arrange — what a consumer providing nothing gets: the flag defaults to false
			TestBed.resetTestingModule();
			breakpointObserver = new FakeBreakpointObserver();
			TestBed.configureTestingModule({ providers: [{ provide: BreakpointObserver, useValue: breakpointObserver }] });
			const { select } = createSelect(true);

			// Act
			select.openPanel();

			// Assert
			expect(select.bottomSheetMode()).toBe(false);
			expect(document.querySelector('.cdk-overlay-pane')).not.toHaveClass('mod-sheet');
		});

		it('should keep anchoring the panel to the field above the XS breakpoint', () => {
			// Arrange
			const { select } = createSelect(false);

			// Act
			select.openPanel();

			// Assert
			expect(document.querySelector('.cdk-overlay-pane')).not.toHaveClass('dialog');
			expect(document.querySelector('.dialog_backdrop')).toBeNull();
		});
	});

	describe('resizing across the breakpoint while the panel stays open', () => {
		/**
		 * The panel's own ref (`SelectPanelSheetRef` vs `SelectPanelRef`) is picked once at open time —
		 * `bottomSheetMode()` changing afterwards must not make the panel's template try to switch which
		 * surface it renders (it was never actually attached as a CDK dialog), which used to crash with
		 * `NG0201: No provider found for LuDialogRef`. Instead, the panel closes outright.
		 */
		it('should close, rather than crash, when going from the desktop overlay to below the XS breakpoint', () => {
			// Arrange
			const { fixture, select } = createSelect(false);
			select.openPanel();
			expect(select.isPanelOpen).toBe(true);

			// Act
			breakpointObserver.belowExtraSmallBreakpoint.next(true);
			expect(() => fixture.detectChanges()).not.toThrow();

			// Assert
			expect(select.isPanelOpen).toBe(false);
		});

		it('should close, rather than crash, when going from the sheet to above the XS breakpoint', () => {
			// Arrange
			const { fixture, select } = createSelect(true);
			select.openPanel();
			expect(select.isPanelOpen).toBe(true);

			// Act
			breakpointObserver.belowExtraSmallBreakpoint.next(false);
			expect(() => fixture.detectChanges()).not.toThrow();

			// Assert
			expect(select.isPanelOpen).toBe(false);
		});

		it('should still resolve the panel title on the next open, even though the trigger was torn down and rebuilt as button/input while the breakpoint round-tripped', () => {
			// Arrange
			const { fixture, select } = createSelect(true);
			select.openPanel();
			expect(select.panelTitle()).toBe('Options');

			// Act — round trip through desktop, which auto-closes the panel and rebuilds the trigger
			// (button below the XS breakpoint, input above it) each way
			breakpointObserver.belowExtraSmallBreakpoint.next(false);
			fixture.detectChanges();
			breakpointObserver.belowExtraSmallBreakpoint.next(true);
			fixture.detectChanges();
			select.openPanel();
			TestBed.inject(ApplicationRef).tick();

			// Assert
			expect(select.panelTitle()).toBe('Options');
		});
	});

	describe('trigger element', () => {
		function trigger(fixture: ComponentFixture<HostComponent>): HTMLElement | null {
			return fixture.nativeElement.querySelector('.multipleSelect-displayer-search');
		}

		it('should be a button below the XS breakpoint, so tapping it on iOS does not raise the keyboard', () => {
			// Act
			const { fixture } = createSelect(true);

			// Assert
			expect(trigger(fixture)?.tagName).toBe('BUTTON');
			// Without this an implicit submit fires when the field sits in a form
			expect(trigger(fixture)).toHaveAttribute('type', 'button');
		});

		it('should stay a searchable text input above the XS breakpoint', () => {
			// Act
			const { fixture } = createSelect(false);

			// Assert
			expect(trigger(fixture)?.tagName).toBe('INPUT');
			expect(trigger(fixture)).toHaveAttribute('type', 'text');
			expect(trigger(fixture)).toHaveAttribute('role', 'combobox');
		});

		it('should announce that it opens the sheet rather than an inline listbox', () => {
			// Arrange
			const { fixture, select } = createSelect(true);

			// Act
			select.openPanel();
			fixture.detectChanges();

			// Assert
			expect(trigger(fixture)).toHaveAttribute('aria-haspopup', 'dialog');
			expect(trigger(fixture)).toHaveAttribute('aria-expanded', 'true');
			expect(trigger(fixture)).not.toHaveAttribute('role');
		});

		it('should drop the input-only attributes a button has no use for', () => {
			// Act
			const { fixture } = createSelect(true);

			// Assert
			expect(trigger(fixture)).not.toHaveAttribute('placeholder');
			expect(trigger(fixture)).not.toHaveAttribute('readonly');
			expect(trigger(fixture)).not.toHaveAttribute('aria-activedescendant');
		});

		it('should render the placeholder as text, a button having no placeholder of its own', () => {
			// Act
			const { fixture } = createSelect(true);

			// Assert
			expect(trigger(fixture)?.textContent?.trim()).toBeTruthy();
		});

		// The select-all displayer is a fourth displayer variant, easy to leave behind when the three
		// others swap their input for a button: it kept rendering an `<input>`, whose placeholder the
		// directive nulls out below the XS breakpoint, so the field showed nothing at all.
		it('should render the placeholder as text on the select-all displayer too', () => {
			// Arrange
			breakpointObserver.belowExtraSmallBreakpoint.next(true);

			// Act
			const fixture = TestBed.createComponent(SelectAllHostComponent);
			fixture.detectChanges();

			// Assert
			const selectAllTrigger = fixture.nativeElement.querySelector('.multipleSelect-displayer-search') as HTMLElement | null;
			expect(selectAllTrigger?.tagName).toBe('BUTTON');
			expect(selectAllTrigger?.textContent?.trim()).toBeTruthy();
		});
	});

	describe('focus', () => {
		it('should not send focus back to the covered displayer below the XS breakpoint', () => {
			// Arrange
			const { select } = createSelect(true);
			const focusRequest = vi.spyOn(select.focusInput$, 'next');

			// Act — this runs after every selection, and would steal focus from the sheet's own search input
			select.focusInput();

			// Assert
			expect(focusRequest).not.toHaveBeenCalled();
		});

		it('should send focus to the displayer above the XS breakpoint', () => {
			// Arrange
			const { select } = createSelect(false);
			const focusRequest = vi.spyOn(select.focusInput$, 'next');

			// Act
			select.focusInput();

			// Assert
			expect(focusRequest).toHaveBeenCalledWith({ keepClue: true });
		});
	});

	describe('sheet header', () => {
		function sheet(): HTMLElement | null {
			return document.querySelector<HTMLElement>('cdk-dialog-container');
		}

		it('should mark the sheet as a modal dialog named after the field, with its own search input', () => {
			// Arrange
			const { fixture, select } = createSelect(true);

			// Act
			select.openPanel();
			fixture.detectChanges();
			TestBed.inject(ApplicationRef).tick();

			// Assert
			expect(sheet()).toHaveAttribute('role', 'dialog');
			expect(sheet()).toHaveAttribute('aria-modal', 'true');
			expect(sheet()).toHaveAttribute('aria-label', 'Options');
			expect(sheet()?.querySelector('h1')?.textContent?.trim()).toBe('Options');
		});

		it('should echo the label required marker in the title when the field is required', () => {
			// Arrange
			breakpointObserver.belowExtraSmallBreakpoint.next(true);
			const fixture = TestBed.createComponent(RequiredHostComponent);
			fixture.detectChanges();
			const select = fixture.debugElement.query(By.directive(LuMultiSelectInputComponent)).componentInstance as LuMultiSelectInputComponent<Entity>;

			// Act
			select.openPanel();
			fixture.detectChanges();
			TestBed.inject(ApplicationRef).tick();

			// Assert
			expect(sheet()?.querySelector('h1 .formLabel-required')).toHaveAttribute('aria-hidden', 'true');
			expect(sheet()?.querySelector('h1 .formLabel-required')?.textContent).toBe('*');
			// A single asterisk: the label's own `.formLabel-required` marker must not leak into the plain
			// title text (`panelTitle`) on top of the one rendered here, or it would show up twice.
			expect(sheet()?.querySelector('h1')?.textContent?.trim()).toBe('Options*');
		});

		it('should not show the required marker when the field is not required', () => {
			// Arrange
			const { fixture, select } = createSelect(true);

			// Act
			select.openPanel();
			fixture.detectChanges();
			TestBed.inject(ApplicationRef).tick();

			// Assert
			expect(sheet()?.querySelector('h1 .formLabel-required')).toBeNull();
		});

		it('should focus the search input synchronously so the tap that opened the sheet also raises the iOS keyboard', () => {
			// Arrange
			const { fixture, select } = createSelect(true);

			// Act
			select.openPanel();
			fixture.detectChanges();

			// Assert
			const searchInput = sheet()?.querySelector('.textField-input-value');
			expect(searchInput).not.toBeNull();
			expect(document.activeElement).toBe(searchInput);
		});

		it('should mask its search field when the select has no search, there being nothing to type into', () => {
			// Arrange
			const { fixture, select } = createSelect(true);

			// Act
			select.openPanel();
			fixture.detectChanges();
			TestBed.inject(ApplicationRef).tick();

			// Assert
			expect(sheet()?.querySelector('.textField')).toHaveClass('pr-u-mask');
			// Masked, not removed: the input still carries the combobox semantics, is still the element the
			// sheet focuses, and its `keydown` handler is still what navigates the options.
			expect(sheet()?.querySelector('.textField-input-value')).not.toBeNull();
		});

		it('should show its search field when the select is searchable', () => {
			// Arrange
			breakpointObserver.belowExtraSmallBreakpoint.next(true);
			const fixture = TestBed.createComponent(SearchableHostComponent);
			fixture.detectChanges();
			const select = fixture.debugElement.query(By.directive(LuMultiSelectInputComponent)).componentInstance as LuMultiSelectInputComponent<Entity>;

			// Act
			select.openPanel();
			fixture.detectChanges();
			TestBed.inject(ApplicationRef).tick();

			// Assert
			expect(sheet()?.querySelector('.textField')).not.toHaveClass('pr-u-mask');
		});

		it('should not render a sheet above the XS breakpoint', () => {
			// Arrange
			const { fixture, select } = createSelect(false);

			// Act
			select.openPanel();
			fixture.detectChanges();
			TestBed.inject(ApplicationRef).tick();

			// Assert
			expect(document.querySelector('.lu-select-panel-layout')).not.toBeNull();
			expect(sheet()).toBeNull();
		});
	});
	describe('pagination', () => {
		function createPaginatedSelect(belowExtraSmallBreakpoint: boolean): { fixture: ComponentFixture<PaginatedHostComponent>; select: LuMultiSelectInputComponent<Entity> } {
			breakpointObserver.belowExtraSmallBreakpoint.next(belowExtraSmallBreakpoint);
			const fixture = TestBed.createComponent(PaginatedHostComponent);
			fixture.detectChanges();
			const select = fixture.debugElement.query(By.directive(LuMultiSelectInputComponent)).componentInstance as LuMultiSelectInputComponent<Entity>;
			return { fixture, select };
		}

		/**
		 * Each page request is deferred by a microtask and only the next render measures the viewport
		 * again, so the two are alternated until the panel stops asking — with a bound, so a panel that
		 * never stops fails the test instead of hanging it.
		 */
		async function drainPageRequests(fixture: ComponentFixture<PaginatedHostComponent>): Promise<void> {
			for (let previous = -1, rounds = 0; previous !== fixture.componentInstance.nextPageCount && rounds < 10; rounds++) {
				previous = fixture.componentInstance.nextPageCount;
				await Promise.resolve();
				TestBed.inject(ApplicationRef).tick();
			}
		}

		it('should keep asking for the next page while the sheet has nothing to scroll, and stop once the options are exhausted', async () => {
			// Arrange
			const { fixture, select } = createPaginatedSelect(true);

			// Act
			select.openPanel();
			fixture.detectChanges();
			TestBed.inject(ApplicationRef).tick();
			await drainPageRequests(fixture);

			// Assert: a sheet taller than its first page never scrolls, so the scroll handler alone would
			// leave pagination stuck on page 1 — and asking for a page that brings nothing back stops it.
			expect(fixture.componentInstance.options.length).toBe(25);
			expect(fixture.componentInstance.nextPageCount).toBe(3);
		});

		it('should leave pagination to the scroll handler above the XS breakpoint', async () => {
			// Arrange
			const { fixture, select } = createPaginatedSelect(false);

			// Act
			select.openPanel();
			fixture.detectChanges();
			TestBed.inject(ApplicationRef).tick();
			await drainPageRequests(fixture);

			// Assert: the popover caps its content at 20rem, which a page of options always overflows.
			expect(fixture.componentInstance.nextPageCount).toBe(0);
		});
	});
	describe('stacked dialog underneath', () => {
		it('should join the stack when the dialog underneath is stacked', () => {
			// Arrange
			breakpointObserver.belowExtraSmallBreakpoint.next(true);
			TestBed.configureTestingModule({ providers: [LuDialogService] });
			const dialogRef = TestBed.inject(LuDialogService).open({ content: StackedDialogHostComponent });
			TestBed.inject(ApplicationRef).tick();

			// Act
			dialogRef.instance!.select().openPanel();

			// Assert
			expect(document.querySelector('.dialog.mod-select')?.closest('.cdk-global-overlay-wrapper')).toHaveClass('mod-stacked');
		});

		it('should join the stack of the dialog holding the select when another overlay opened after it', () => {
			// Arrange: a popup, or a sheet still in its closing animation, comes between the dialog and the sheet
			breakpointObserver.belowExtraSmallBreakpoint.next(true);
			TestBed.configureTestingModule({ providers: [LuDialogService] });
			const dialogService = TestBed.inject(LuDialogService);
			const dialogRef = dialogService.open({ content: StackedDialogHostComponent });
			dialogService.open({ content: PlainDialogComponent });
			TestBed.inject(ApplicationRef).tick();

			// Act
			dialogRef.instance!.select().openPanel();

			// Assert
			expect(document.querySelector('.dialog.mod-select')?.closest('.cdk-global-overlay-wrapper')).toHaveClass('mod-stacked');
		});

		it('should join the stack of the dialog when the select is in a popover opened from it', () => {
			// Arrange: the popover content is rendered next to the dialog in the overlay container, not inside it
			breakpointObserver.belowExtraSmallBreakpoint.next(true);
			TestBed.configureTestingModule({ providers: [LuDialogService] });
			const dialogRef = TestBed.inject(LuDialogService).open({ content: PopoverInStackedDialogHostComponent });
			TestBed.inject(ApplicationRef).tick();
			dialogRef.instance!.popover().openPopover();
			TestBed.inject(ApplicationRef).tick();

			// Act
			dialogRef.instance!.select().openPanel();

			// Assert
			expect(document.querySelector('.dialog.mod-select')?.closest('.cdk-global-overlay-wrapper')).toHaveClass('mod-stacked');
		});
	});
});
