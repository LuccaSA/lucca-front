import { scrollIntoViewWithinList } from './panel.utils';

describe(scrollIntoViewWithinList.name, () => {
	function setup(option: { top: number; bottom: number }): { list: HTMLElement; element: HTMLElement } {
		const list = document.createElement('div');
		list.style.overflowY = 'auto';
		const element = document.createElement('div');
		list.appendChild(element);
		document.body.appendChild(list);
		list.scrollTop = 100;
		vi.spyOn(list, 'getBoundingClientRect').mockReturnValue({ top: 0, bottom: 300 } as DOMRect);
		vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(option as DOMRect);
		return { list, element };
	}

	afterEach(() => {
		document.body.innerHTML = '';
	});

	describe('with block: nearest', () => {
		it('should leave an element taller than the list alone when it already spans both edges', () => {
			// Arrange
			const { list, element } = setup({ top: -50, bottom: 400 });

			// Act
			scrollIntoViewWithinList(element, { block: 'nearest' });

			// Assert
			expect(list.scrollTop).toBe(100);
		});

		it('should align the bottom edge of an element taller than the list that sticks out above it', () => {
			// Arrange
			const { list, element } = setup({ top: -100, bottom: 250 });

			// Act
			scrollIntoViewWithinList(element, { block: 'nearest' });

			// Assert
			expect(list.scrollTop).toBe(50);
		});

		it('should align the top edge of an element taller than the list that sticks out below it', () => {
			// Arrange
			const { list, element } = setup({ top: 50, bottom: 400 });

			// Act
			scrollIntoViewWithinList(element, { block: 'nearest' });

			// Assert
			expect(list.scrollTop).toBe(150);
		});

		it('should align the top edge of a shorter element above the list', () => {
			// Arrange
			const { list, element } = setup({ top: -40, bottom: 0 });

			// Act
			scrollIntoViewWithinList(element, { block: 'nearest' });

			// Assert
			expect(list.scrollTop).toBe(60);
		});
	});
});
