import { render } from '@testing-library/angular';
import { SkeletonIndexTableComponent } from './skeleton-index-table.component';

describe(SkeletonIndexTableComponent.name, () => {
	it('should make its body inert when it only renders the body of a host table', async () => {
		// Act
		const { container } = await render(`<table class="indexTable"><lu-skeleton-index-table tableBodyOnly /></table>`, { imports: [SkeletonIndexTableComponent] });

		// Assert
		expect(container.querySelector('tbody')?.hasAttribute('inert')).toBe(true);
	});

	it('should make its whole table inert when it renders the table', async () => {
		// Act
		const { container } = await render(`<lu-skeleton-index-table />`, { imports: [SkeletonIndexTableComponent] });

		// Assert
		expect(container.querySelector('table')?.hasAttribute('inert')).toBe(true);
		expect(container.querySelector('tbody')?.hasAttribute('inert')).toBe(false);
	});
});
