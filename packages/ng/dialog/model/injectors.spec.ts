import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { expectTypeOf } from 'vitest';
import { configureLuDialog, provideLuDialog } from '../dialog.providers';
import { LuDialogService } from '../dialog.service';
import { dialogRouteFactory } from '../dialog-routing/dialog-routing.utils';
import { LuDialogData } from './dialog-config';
import { injectDialogData } from './injectors';

interface Harvest {
	name: string;
}

/** Edits a harvest, or creates one when opened with `null` */
@Component({
	selector: 'lu-harvest-form-dialog-test',
	template: '',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class HarvestFormDialogComponent {
	readonly harvest = injectDialogData<Harvest | null>();
}

@Component({
	selector: 'lu-harvest-dialog-test',
	template: '',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class HarvestDialogComponent {
	readonly harvest = injectDialogData<Harvest>();
}

@Component({
	selector: 'lu-optional-harvest-dialog-test',
	template: '',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class OptionalHarvestDialogComponent {
	readonly harvest = injectDialogData<Harvest | undefined>();
}

@Component({
	selector: 'lu-season-dialog-test',
	template: '',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class SeasonDialogComponent {
	readonly season = injectDialogData<string>();
}

@Component({
	selector: 'lu-untyped-dialog-test',
	template: '',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class UntypedDialogComponent {
	readonly data = injectDialogData();
}

@Component({
	selector: 'lu-dataless-dialog-test',
	template: '',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class DatalessDialogComponent {
	readonly title = 'Garden';
}

describe(injectDialogData.name, () => {
	let service: LuDialogService;

	beforeEach(() => {
		TestBed.configureTestingModule({ providers: [configureLuDialog(), provideLuDialog()] });
		service = TestBed.inject(LuDialogService);
	});

	function openedComponent<C>(ref: { instance: C | null }): C | null {
		TestBed.tick();
		return ref.instance;
	}

	describe('with nullable data', () => {
		it('should give null to a dialog opened with null', () => {
			// Act
			const dialog = openedComponent(service.open({ content: HarvestFormDialogComponent, data: null }));

			// Assert
			expect(dialog?.harvest).toBeNull();
		});

		it('should give the data to a dialog opened with a value', () => {
			// Arrange
			const harvest: Harvest = { name: 'Tomatoes' };

			// Act
			const dialog = openedComponent(service.open({ content: HarvestFormDialogComponent, data: harvest }));

			// Assert
			expect(dialog?.harvest).toBe(harvest);
		});

		it('should keep null in the data type expected by open()', () => {
			expectTypeOf<LuDialogData<HarvestFormDialogComponent>>().toEqualTypeOf<Harvest | null>();
		});

		it('should keep null in the data type seen by the dialog', () => {
			expectTypeOf<HarvestFormDialogComponent['harvest']>().toExtend<Harvest | null>();
			expectTypeOf<null>().toExtend<HarvestFormDialogComponent['harvest']>();
		});

		it('should keep undefined in the data type', () => {
			expectTypeOf<LuDialogData<OptionalHarvestDialogComponent>>().toEqualTypeOf<Harvest | undefined>();
			expectTypeOf<undefined>().toExtend<OptionalHarvestDialogComponent['harvest']>();
		});

		it('should let a routed dialog resolve null', () => {
			dialogRouteFactory(HarvestFormDialogComponent)({ path: 'harvest', dataFactory: () => null });
		});
	});

	describe('with non-nullable data', () => {
		it('should expect the data type as declared', () => {
			expectTypeOf<LuDialogData<HarvestDialogComponent>>().toEqualTypeOf<Harvest>();
			expectTypeOf<LuDialogData<SeasonDialogComponent>>().toEqualTypeOf<string>();
		});

		it('should still reject null', () => {
			// @ts-expect-error null is not a Harvest
			expectTypeOf<null>().toExtend<LuDialogData<HarvestDialogComponent>>();
		});

		it('should give the data as is to the dialog', () => {
			expectTypeOf<HarvestDialogComponent['harvest']>().toExtend<Harvest>();
		});
	});

	describe('with inferred data', () => {
		it('should still reject null when the data type is not given', () => {
			// @ts-expect-error the data type defaults to unknown, which the dialog reads as non-nullable
			expectTypeOf<null>().toExtend<LuDialogData<UntypedDialogComponent>>();
		});
	});

	describe('without data', () => {
		it('should expect no data', () => {
			expectTypeOf<LuDialogData<DatalessDialogComponent>>().toBeNever();
		});
	});
});
