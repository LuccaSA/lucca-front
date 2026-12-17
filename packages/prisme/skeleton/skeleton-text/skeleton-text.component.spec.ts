import { render } from '@testing-library/angular';
import { LU_RANDOM } from '@lucca/prisme/core';
import { SkeletonTextComponent } from './skeleton-text.component';

describe('SkeletonTextComponent', () => {
	const providers = [{ provide: LU_RANDOM, useValue: () => 0.5 }];

	function getWidths(container: Element): string[] {
		return Array.from(container.querySelectorAll<HTMLElement>('.skeleton-item')).map((item) => item.style.getPropertyValue('--components-skeleton-text-width'));
	}

	it('should render a shorter last line when several lines have no width', async () => {
		const { container } = await render(`<lu-skeleton-text lines="3" />`, { imports: [SkeletonTextComponent], providers });

		expect(getWidths(container)).toEqual(['99%', '99%', '49.5%']);
	});

	it('should keep a single line at the CSS default width', async () => {
		const { container } = await render(`<lu-skeleton-text />`, { imports: [SkeletonTextComponent], providers });

		expect(getWidths(container)).toEqual(['']);
	});

	it('should carry the skeleton root on the host, so custom properties set on it reach the lines', async () => {
		const { container } = await render(`<lu-skeleton-text dark />`, { imports: [SkeletonTextComponent], providers });

		const host = container.querySelector('lu-skeleton-text')!;
		expect(host.className).toBe('skeleton skeletonText is-loading mod-dark');
		expect(host.hasAttribute('inert')).toBe(true);
		expect(host.querySelectorAll('.skeleton')).toHaveLength(0);
	});

	it('should apply the given width to every line', async () => {
		const { container } = await render(`<lu-skeleton-text lines="2" width="40%" />`, { imports: [SkeletonTextComponent], providers });

		expect(getWidths(container)).toEqual(['40%', '40%']);
	});

	it('should draw a random width between 33% and 66% for width="random"', async () => {
		const { container } = await render(`<lu-skeleton-text lines="2" width="random" />`, { imports: [SkeletonTextComponent], providers });

		expect(getWidths(container)).toEqual(['49.5%', '49.5%']);
	});

	it('should apply the typography utility of the text style', async () => {
		const { container } = await render(`<lu-skeleton-text textStyle="h2" /><lu-skeleton-text textStyle="bodyS" /><lu-skeleton-text />`, {
			imports: [SkeletonTextComponent],
			providers,
		});

		const [h2, bodyS, bodyM] = Array.from(container.querySelectorAll('.skeleton-item'));
		expect(h2.classList).toContain('pr-u-h2');
		expect(bodyS.classList).toContain('pr-u-bodyS');
		expect(bodyM.className).toBe('skeleton-item');
	});
});
