import { render, screen } from '@testing-library/angular';
import { PaginationComponent } from './pagination.component';

describe(PaginationComponent.name, () => {
	it('should not expose a navigation landmark when there is a single page', async () => {
		// Act
		await render(`<lu-pagination isFirstPage isLastPage [from]="1" [to]="10" [itemsCount]="10" />`, { imports: [PaginationComponent] });

		// Assert
		expect(screen.queryByRole('navigation')).toBeNull();
	});

	it('should keep the results count when there is a single page', async () => {
		// Act
		const { container } = await render(`<lu-pagination isFirstPage isLastPage [from]="1" [to]="10" [itemsCount]="10" />`, { imports: [PaginationComponent] });

		// Assert
		expect(container.querySelector('.pagination-count')).not.toBeNull();
	});

	it.each([
		['the first page', 'isFirstPage'],
		['the last page', 'isLastPage'],
		['a middle page', ''],
	])('should expose a navigation landmark on %s of several', async (_, pageInput) => {
		// Act
		await render(`<lu-pagination ${pageInput} [from]="1" [to]="10" [itemsCount]="30" />`, { imports: [PaginationComponent] });

		// Assert
		expect(screen.getByRole('navigation')).toBeTruthy();
	});

	it('should not name its navigation landmark with a technical value', async () => {
		// Act
		await render(`<lu-pagination isFirstPage [from]="1" [to]="10" [itemsCount]="30" />`, { imports: [PaginationComponent] });

		// Assert
		expect(screen.getByRole('navigation').hasAttribute('aria-label')).toBe(false);
	});
});
