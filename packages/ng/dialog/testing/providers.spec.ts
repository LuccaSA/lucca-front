import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { injectDialogData } from '@lucca-front/ng/dialog';
import { provideLuDialogDataTesting } from './providers';

interface HarvestData {
	vegetable: string;
	quantity: number;
}

@Component({
	selector: 'lu-harvest-summary-test',
	template: '<p>{{ data.quantity }} {{ data.vegetable }}</p>',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class HarvestSummaryComponent {
	readonly data = injectDialogData<HarvestData>();
}

describe(provideLuDialogDataTesting.name, () => {
	it('should give its data to a dialog component rendered outside a dialog', () => {
		// Arrange
		TestBed.configureTestingModule({
			providers: [provideLuDialogDataTesting<HarvestSummaryComponent>({ vegetable: 'Carrot', quantity: 12 })],
		});

		// Act
		const fixture = TestBed.createComponent(HarvestSummaryComponent);
		fixture.detectChanges();

		// Assert
		expect((fixture.nativeElement as HTMLElement).textContent?.trim()).toBe('12 Carrot');
	});
});
