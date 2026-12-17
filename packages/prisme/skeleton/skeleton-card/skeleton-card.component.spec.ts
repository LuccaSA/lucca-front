import { render, screen } from '@testing-library/angular';
import { SkeletonCardComponent } from './skeleton-card.component';

describe('SkeletonCardComponent', () => {
	it('should leave the title to the default random width and give the description lines a nearly full width', async () => {
		const { container } = await render(`<lu-skeleton-card descriptionLines="2" />`, { imports: [SkeletonCardComponent] });

		expect(screen.getByRole('heading').getAttribute('style')).toBeNull();
		const lines = Array.from(container.querySelectorAll<HTMLElement>('.pr-u-bodyS'));
		expect(lines.map((line) => line.style.getPropertyValue('--components-skeleton-text-widthMin'))).toEqual(['98%', '98%']);
		expect(lines.map((line) => line.style.getPropertyValue('--components-skeleton-text-widthMax'))).toEqual(['100%', '100%']);
	});
});
