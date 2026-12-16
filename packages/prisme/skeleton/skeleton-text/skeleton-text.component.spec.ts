import { LU_RANDOM } from '@lucca/prisme/core';
import { render } from '@testing-library/angular';
import { SkeletonTextComponent } from './skeleton-text.component';

describe('SkeletonTextComponent', () => {
	function getStyles(container: Element, property: string): string[] {
		return Array.from(container.querySelectorAll<HTMLElement>('.skeleton-item')).map((item) => item.style.getPropertyValue(property));
	}

	function getWidths(container: Element): string[] {
		return getStyles(container, '--components-skeleton-text-width');
	}

	it('should give nearly full bounds to every line but the last when several lines have no width', async () => {
		const { container } = await render(`<lu-skeleton-text lines="3" />`, { imports: [SkeletonTextComponent] });

		expect(getWidths(container)).toEqual(['', '', '']);
		expect(getStyles(container, '--components-skeleton-text-widthMin')).toEqual(['98%', '98%', '']);
		expect(getStyles(container, '--components-skeleton-text-widthMax')).toEqual(['100%', '100%', '']);
	});

	it('should leave a single line to the CSS default random width', async () => {
		const { container } = await render(`<lu-skeleton-text />`, { imports: [SkeletonTextComponent] });

		expect(container.querySelector('.skeleton-item')!.getAttribute('style')).toBeNull();
	});

	it('should carry the skeleton root on the host, so custom properties set on it reach the lines', async () => {
		const { container } = await render(`<lu-skeleton-text dark />`, { imports: [SkeletonTextComponent] });

		const host = container.querySelector('lu-skeleton-text')!;
		expect(host.className).toBe('skeleton is-loading mod-dark');
		expect(host.hasAttribute('inert')).toBe(true);
		expect(host.querySelectorAll('.skeleton')).toHaveLength(0);
	});

	it('should leave the widths to the CSS draw when the app does not provide LU_RANDOM', async () => {
		const { container } = await render(`<lu-skeleton-text />`, { imports: [SkeletonTextComponent] });

		const host = container.querySelector<HTMLElement>('lu-skeleton-text')!;
		expect(host.style.getPropertyValue('--components-skeleton-text-widthRandomKey')).toBe('');
	});

	it('should freeze the widths with the value of LU_RANDOM when the app provides one', async () => {
		const { container } = await render(`<lu-skeleton-text />`, {
			imports: [SkeletonTextComponent],
			providers: [{ provide: LU_RANDOM, useValue: () => 0.25 }],
		});

		const host = container.querySelector<HTMLElement>('lu-skeleton-text')!;
		expect(host.style.getPropertyValue('--components-skeleton-text-widthRandomKey')).toBe('fixed 0.25');
	});

	it('should apply the given width to every line', async () => {
		const { container } = await render(`<lu-skeleton-text lines="2" width="40%" />`, { imports: [SkeletonTextComponent] });

		expect(getWidths(container)).toEqual(['40%', '40%']);
	});

	it('should leave every line to the CSS default random width for width="random"', async () => {
		const { container } = await render(`<lu-skeleton-text lines="2" width="random" />`, { imports: [SkeletonTextComponent] });

		expect(Array.from(container.querySelectorAll('.skeleton-item')).map((item) => item.getAttribute('style'))).toEqual([null, null]);
	});

	it('should apply the typography utility of the text style', async () => {
		const { container } = await render(`<lu-skeleton-text textStyle="h2" /><lu-skeleton-text textStyle="bodyS" /><lu-skeleton-text />`, {
			imports: [SkeletonTextComponent],
		});

		const [h2, bodyS, bodyM] = Array.from(container.querySelectorAll('.skeleton-item'));
		expect(h2.classList).toContain('pr-u-h2');
		expect(bodyS.classList).toContain('pr-u-bodyS');
		expect(bodyM.className).toBe('skeleton-item');
	});
});
