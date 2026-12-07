import { render } from '@testing-library/angular';
import { SkeletonDataTableComponent } from './skeleton-data-table.component';

describe(SkeletonDataTableComponent.name, () => {
	it('should make its body inert when it only renders the body of a host table', async () => {
		// Act
		const { container } = await render(`<table class="dataTable"><lu-skeleton-data-table dataTableBodyOnly /></table>`, { imports: [SkeletonDataTableComponent] });

		// Assert
		expect(container.querySelector('tbody')?.hasAttribute('inert')).toBe(true);
	});

	it('should make its whole table inert when it renders the table', async () => {
		// Act
		const { container } = await render(`<lu-skeleton-data-table />`, { imports: [SkeletonDataTableComponent] });

		// Assert
		expect(container.querySelector('table')?.hasAttribute('inert')).toBe(true);
		expect(container.querySelector('tbody')?.hasAttribute('inert')).toBe(false);
	});
});
