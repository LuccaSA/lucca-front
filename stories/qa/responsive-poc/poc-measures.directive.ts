import { afterNextRender, DestroyRef, Directive, ElementRef, inject } from '@angular/core';

// Same values as `$breakpoints` in packages/scss/src/commons/config.scss
// Components whose responsive behavior the stories demonstrate
const DEMO_SELECTOR = 'poc-segmented, lu-footer, .section, .filterBar, .approbationInbox-detail-header-main, .emptyState';

const BREAKPOINTS: Record<string, number> = { XXXS: 320, XXS: 480, XS: 640, S: 800, M: 1024, L: 1280, XL: 1366, XXL: 1600, XXXL: 1920 };

/**
 * POC — not meant to be merged as is.
 * Displays only the measures relevant to the story, declared by attributes of the host:
 * - `data-poc-zone`: width of each zone queried by a demonstrated component (its nearest ancestor with the container name `zone`);
 * - `data-poc-viewport`: width of the viewport, between the example and its documentation.
 * - `data-poc-main`: width of the zone named `main` (the page, followed by the layouts), when the story has one;
 * - `data-poc-tags-above`: a selector, for an element at the bottom of a zone (a footer) that the labels of the zone stay above.
 * An absent attribute displays nothing. Its value lists the breakpoints to draw, named or in rem (`"XXS S"`, `"44rem"`), or none for the width only:
 * a vertical line in each zone, from the start of its content box (container queries), or in the viewport (media queries).
 * The component switches when the edge of the zone, or of the viewport, crosses the line.
 */
@Directive({
	selector: '[pocMeasures]',
})
export class PocMeasuresDirective {
	readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	constructor() {
		const destroyRef = inject(DestroyRef);

		afterNextRender(() => {
			const tags: { element: HTMLElement; tag: HTMLElement; label: () => string }[] = [];

			const lines: HTMLElement[] = [];
			const zoneBreakpoints = this.#breakpoints('pocZone');
			const mainBreakpoints = this.#breakpoints('pocMain');
			const tagsAbove = this.#host.dataset['pocTagsAbove'];
			const observed: HTMLElement[] = [];
			const viewportBreakpoints = this.#breakpoints('pocViewport');

			// Every line is drawn over the host, positioned by `layouts`: a zone can be in an element that clips its overflow
			this.#host.classList.add('pocMeasures-host');
			const layouts: (() => void)[] = [];

			// Viewport lines run from the top of the canvas down to the viewport width, where their labels line up with it
			if (viewportBreakpoints) {
				const viewportTag = this.#createTag('pocMeasures-viewport', this.#host, this.#host.querySelector('.pocDoc'));
				tags.push({ element: document.documentElement, tag: viewportTag, label: () => `viewport ${window.innerWidth}px` });
				const viewportLines = this.#createLines('pocMeasures-viewportLines', viewportBreakpoints, this.#host);
				lines.push(viewportLines);
				layouts.push(() => (viewportLines.style.blockSize = `${viewportTag.getBoundingClientRect().bottom - viewportLines.getBoundingClientRect().top}px`));
			}

			// Only the zones that a demonstrated component queries: the nearest zone around it
			const zones = zoneBreakpoints
				? [...new Set([...this.#host.querySelectorAll<HTMLElement>(DEMO_SELECTOR)].map((component) => this.#nearestZone(component)))].filter((zone): zone is HTMLElement => !!zone)
				: [];
			const drawZone = (zone: HTMLElement, breakpoints: string[], name: 'zone' | 'main') => {
				zone.classList.add('pocMeasures-zone');
				const tag = this.#createTag(name === 'main' ? 'pocMeasures-zoneTag mod-main' : 'pocMeasures-zoneTag', zone);
				// Zone lines cover the zone in height, and run from the start of its content box to the end of the viewport:
				// a line beyond the zone shows how far the zone has to grow to switch
				const zoneLines = this.#createLines(name === 'main' ? 'pocMeasures-zoneLines mod-main' : 'pocMeasures-zoneLines', breakpoints, this.#host);
				lines.push(zoneLines);
				layouts.push(() => {
					const style = getComputedStyle(zone);
					const zoneBox = zone.getBoundingClientRect();
					const hostBox = this.#host.getBoundingClientRect();
					// Container queries measure the content box
					const contentStart = zoneBox.left + parseFloat(style.borderInlineStartWidth) + parseFloat(style.paddingInlineStart);
					zoneLines.style.insetBlockStart = `${zoneBox.top - hostBox.top}px`;
					zoneLines.style.blockSize = `${zoneBox.height}px`;
					zoneLines.style.insetInlineStart = `${contentStart - hostBox.left}px`;
					zoneLines.style.inlineSize = `${window.innerWidth - contentStart}px`;
					// The labels of the zone go above the element at its bottom
					const below = tagsAbove ? zone.querySelector<HTMLElement>(tagsAbove) : null;
					const offset = below ? `${Math.max(0, zoneBox.bottom - below.getBoundingClientRect().top)}px` : '';
					zone.style.setProperty('--pocMeasures-tagsOffset', offset);
					zoneLines.style.setProperty('--pocMeasures-tagsOffset', offset);
				});
				tags.push({ element: zone, tag, label: () => `${name} ${Math.round(zone.getBoundingClientRect().width)}px` });
				const below = tagsAbove ? zone.querySelector<HTMLElement>(tagsAbove) : null;
				if (below) {
					observed.push(below);
				}
			};
			zones.forEach((zone) => drawZone(zone, zoneBreakpoints!, 'zone'));
			// The zone named main: the page, followed by the layouts, whatever the components inside
			if (mainBreakpoints) {
				[...this.#host.querySelectorAll<HTMLElement>('*')]
					.filter((element) => getComputedStyle(element).containerName.split(' ').includes('main'))
					.forEach((zone) => drawZone(zone, mainBreakpoints, 'main'));
			}

			const update = () => {
				tags.forEach(({ tag, label }) => (tag.textContent = label()));
				layouts.forEach((layout) => layout());
				// A line beyond the viewport is hidden with its label, which would otherwise stay visible before it.
				// Its position comes from its breakpoint, not from its box: a hidden line has no box to measure
				lines.forEach((layer) => {
					const { left, right } = layer.getBoundingClientRect();
					const fontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
					layer.querySelectorAll<HTMLElement>('.pocMeasures-line').forEach((line) => {
						const position = left + parseFloat(line.dataset['em']!) * fontSize;
						line.classList.toggle('is-outside', position < left || position > right);
					});
				});
			};
			const observer = new ResizeObserver(update);
			// The host too: its height moves the viewport width, where the viewport lines end
			[this.#host, ...tags.map(({ element }) => element), ...observed].forEach((element) => observer.observe(element));
			window.addEventListener('resize', update);
			update();

			destroyRef.onDestroy(() => {
				observer.disconnect();
				window.removeEventListener('resize', update);
				tags.forEach(({ tag }) => tag.remove());
				lines.forEach((line) => line.remove());
				this.#host.classList.remove('pocMeasures-host');
			});
		});
	}

	#nearestZone(element: HTMLElement): HTMLElement | null {
		for (let ancestor = element.parentElement; ancestor; ancestor = ancestor.parentElement) {
			if (getComputedStyle(ancestor).containerName.split(' ').includes('zone')) {
				return ancestor;
			}
			if (ancestor === this.#host) {
				return null;
			}
		}
		return null;
	}

	// Breakpoints listed in the attribute, or null when the attribute is absent
	#breakpoints(name: 'pocZone' | 'pocMain' | 'pocViewport'): string[] | null {
		const value = this.#host.dataset[name];
		return value === undefined ? null : value.split(/\s+/).filter((breakpoint) => breakpoint in BREAKPOINTS || /^\d+(\.\d+)?rem$/.test(breakpoint));
	}

	// Width of a breakpoint in px: a named one, or an explicit value in rem
	#px(breakpoint: string): number {
		return breakpoint in BREAKPOINTS ? BREAKPOINTS[breakpoint] : parseFloat(breakpoint) * 16;
	}

	#createLines(className: string, breakpoints: string[], parent: HTMLElement): HTMLElement {
		const lines = document.createElement('span');
		lines.className = `pocMeasures-lines ${className}`;
		lines.setAttribute('aria-hidden', 'true');
		breakpoints.forEach((name) => {
			const line = document.createElement('span');
			line.className = 'pocMeasures-line';
			// In rem: the font size of the page, which the queries follow (em in @media, rem in @container)
			line.dataset['em'] = `${this.#px(name) / 16}`;
			line.style.setProperty('--pocMeasures-line-insetInlineStart', `${this.#px(name) / 16}rem`);
			const label = document.createElement('span');
			label.className = 'pocMeasures-lineLabel';
			label.textContent = `${name} ${this.#px(name)}px`;
			line.append(label);
			lines.append(line);
		});
		parent.append(lines);
		return lines;
	}

	#createTag(className: string, parent: HTMLElement, before: Element | null = null): HTMLElement {
		const tag = document.createElement('span');
		tag.className = `pocMeasures-tag ${className}`;
		tag.setAttribute('aria-hidden', 'true');
		parent.insertBefore(tag, before);
		return tag;
	}
}
