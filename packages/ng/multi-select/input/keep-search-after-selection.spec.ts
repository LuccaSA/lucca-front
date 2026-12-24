import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component, signal, viewChildren } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LuCoreSelectDepartmentsDirective } from '@lucca-front/ng/core-select/department';
import { LuCoreSelectEstablishmentsDirective } from '@lucca-front/ng/core-select/establishment';
import { LuCoreSelectJobQualificationsDirective } from '@lucca-front/ng/core-select/job-qualification';
import { LuMultiSelectInputComponent } from './select-input.component';

// Order of the selects in both hosts
const selects = ['no directive', 'establishments', 'departments', 'jobQualifications'];
const directives = [LuCoreSelectEstablishmentsDirective, LuCoreSelectDepartmentsDirective, LuCoreSelectJobQualificationsDirective];

@Component({
	selector: 'lu-keep-search-default-host',
	imports: [LuMultiSelectInputComponent, ...directives],
	template: `
		<lu-multi-select />
		<lu-multi-select establishments />
		<lu-multi-select departments />
		<lu-multi-select jobQualifications />
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class DefaultHostComponent {
	readonly selects = viewChildren<LuMultiSelectInputComponent<unknown>>(LuMultiSelectInputComponent);
}

@Component({
	selector: 'lu-keep-search-bound-host',
	imports: [LuMultiSelectInputComponent, ...directives],
	template: `
		<lu-multi-select [keepSearchAfterSelection]="keepSearch()" />
		<lu-multi-select establishments [keepSearchAfterSelection]="keepSearch()" />
		<lu-multi-select departments [keepSearchAfterSelection]="keepSearch()" />
		<lu-multi-select jobQualifications [keepSearchAfterSelection]="keepSearch()" />
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class BoundHostComponent {
	readonly keepSearch = signal<boolean | undefined>(undefined);
	readonly selects = viewChildren<LuMultiSelectInputComponent<unknown>>(LuMultiSelectInputComponent);
}

describe('keepSearchAfterSelection', () => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
	});

	/** Searches then selects an option in each select, and returns the names of those that kept the search. */
	function selectsKeepingSearch(fixture: ComponentFixture<DefaultHostComponent | BoundHostComponent>): string[] {
		fixture.detectChanges();
		return selects.filter((_, index) => {
			const select = fixture.componentInstance.selects()[index];
			select.clueChanged('par', true);
			select.updateValue([{ id: 1, name: 'Paris' }], true);
			return select.clue === 'par';
		});
	}

	it('should keep the search by default with the establishments, departments and jobQualifications directives only', () => {
		expect(selectsKeepingSearch(TestBed.createComponent(DefaultHostComponent))).toEqual(['establishments', 'departments', 'jobQualifications']);
	});

	it('should let the input override the default of the directives', () => {
		const fixture = TestBed.createComponent(BoundHostComponent);

		fixture.componentInstance.keepSearch.set(false);
		expect(selectsKeepingSearch(fixture)).toEqual([]);

		fixture.componentInstance.keepSearch.set(true);
		expect(selectsKeepingSearch(fixture)).toEqual(selects);
	});

	it('should fall back to the default when the input is undefined', () => {
		expect(selectsKeepingSearch(TestBed.createComponent(BoundHostComponent))).toEqual(['establishments', 'departments', 'jobQualifications']);
	});
});
