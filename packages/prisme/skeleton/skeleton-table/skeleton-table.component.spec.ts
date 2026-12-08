import { render } from '@testing-library/angular';
import { SkeletonTableComponent } from './skeleton-table.component';

describe(SkeletonTableComponent.name, () => {
	it('should make its body inert when it only renders the body of a host table', async () => {
		// Act
		const { container } = await render(`<table class="table"><lu-skeleton-table tableBodyOnly /></table>`, { imports: [SkeletonTableComponent] });

		// Assert
		expect(container.querySelector('tbody')?.hasAttribute('inert')).toBe(true);
	});

	it('should make its whole table inert when it renders the table', async () => {
		// Act
		const { container } = await render(`<lu-skeleton-table />`, { imports: [SkeletonTableComponent] });

		// Assert
		expect(container.querySelector('table')?.hasAttribute('inert')).toBe(true);
		expect(container.querySelector('tbody')?.hasAttribute('inert')).toBe(false);
	});
});
