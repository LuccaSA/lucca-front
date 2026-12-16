import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PortalContent } from '@lucca-front/ng/core';
import { HighlightDataComponent } from './highlight-data.component';

@Component({
	selector: 'lu-single-host',
	imports: [HighlightDataComponent],
	template: `
		<lu-highlight-data [heading]="heading()" value="350 €" subText="After the assignment">
			<button type="button">Details</button>
		</lu-highlight-data>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class SingleHostComponent {
	readonly heading = signal<PortalContent | undefined>('Balance');
}

@Component({
	selector: 'lu-nested-host',
	imports: [HighlightDataComponent],
	template: `
		<lu-highlight-data [value]="figures" />
		<ng-template #figures>
			<lu-highlight-data heading="Before" value="150 €" nested />
			<lu-highlight-data heading="After" value="350 €" nested />
		</ng-template>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class NestedHostComponent {}

describe(HighlightDataComponent.name, () => {
	const textOf = (root: Element, selector: string) => Array.from(root.querySelectorAll(selector)).map((element) => element.textContent?.trim());

	describe('with a single block', () => {
		let fixture: ComponentFixture<SingleHostComponent>;
		let element: HTMLElement;

		beforeEach(async () => {
			fixture = TestBed.createComponent(SingleHostComponent);
			element = fixture.nativeElement as HTMLElement;
			await fixture.whenStable();
		});

		it('should describe the value with the heading in a description list', () => {
			expect(textOf(element, 'dl.highlightData-content > dt')).toEqual(['Balance']);
			expect(textOf(element, 'dl.highlightData-content > dd')).toEqual(['350 €', 'After the assignment', 'Details']);
		});

		it.each([undefined, ''])('should render no description list when the heading is %j', async (heading) => {
			fixture.componentInstance.heading.set(heading);
			await fixture.whenStable();

			expect(element.querySelector('dl, dt, dd')).toBeNull();
			expect(element.querySelector('.highlightData-content-title')).toBeNull();
			expect(textOf(element, '.highlightData-content > .highlightData-content-value')).toEqual(['350 €']);
			expect(textOf(element, '.highlightData-content > .highlightData-content-subText')).toEqual(['After the assignment']);
			expect(textOf(element, '.highlightData-content > .highlightData-content-action')).toEqual(['Details']);
		});

		it('should keep the projected action when the heading comes and goes', async () => {
			const button = element.querySelector('button');

			fixture.componentInstance.heading.set(undefined);
			await fixture.whenStable();
			expect(element.querySelector('.highlightData-content-action > button')).toBe(button);

			fixture.componentInstance.heading.set('Balance');
			await fixture.whenStable();
			expect(element.querySelector('.highlightData-content-action > button')).toBe(button);
		});
	});

	it('should only render the description lists of the nested blocks when the outer one has no heading', async () => {
		const fixture = TestBed.createComponent(NestedHostComponent);
		const element = fixture.nativeElement as HTMLElement;
		await fixture.whenStable();

		expect(textOf(element, 'dt')).toEqual(['Before', 'After']);
		expect(element.querySelectorAll('dl')).toHaveLength(2);
		expect(element.querySelector('dl dl')).toBeNull();
	});
});
