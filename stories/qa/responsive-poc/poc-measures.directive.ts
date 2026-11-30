import { afterNextRender, DestroyRef, Directive, ElementRef, inject } from '@angular/core';

// Same values as `$breakpoints` in packages/scss/src/commons/config.scss
// Components whose responsive behavior the stories demonstrate
const DEMO_SELECTOR = 'poc-segmented, lu-footer';

const BREAKPOINTS: Record<string, number> = { XXXS: 320, XXS: 480, XS: 640, S: 800, M: 1024, L: 1280, XL: 1366, XXL: 1600, XXXL: 1920 };

/**
 * POC — not meant to be merged as is.
 * Displays only the measures relevant to the story, declared by attributes of the host:
 * - `data-poc-zone`: width of each zone queried by a demonstrated component (its nearest ancestor with the container name `zone`);
 * - `data-poc-viewport`: width of the viewport, between the example and its documentation.
 * An absent attribute displays nothing. Its value lists the breakpoints to draw (`"XXS S"`), or none for the width only:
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
			zones.forEach((zone) => {
				zone.classList.add('pocMeasures-zone');
				const tag = this.#createTag('pocMeasures-zoneTag', zone);
				// Zone lines cover the zone in height, and run from the start of its content box to the end of the viewport:
				// a line beyond the zone shows how far the zone has to grow to switch
				const zoneLines = this.#createLines('pocMeasures-zoneLines', zoneBreakpoints!, this.#host);
				lines.push(zoneLines);
				layouts.push(() => {
					const style = getComputedStyle(zone);
					const zoneBox = zone.getBoundingClientRect();
					const hostBox = this.#host.getBoundingClientRect();
					// Container queries measure the content box, in the em of the zone
					const contentStart = zoneBox.left + parseFloat(style.borderInlineStartWidth) + parseFloat(style.paddingInlineStart);
					zoneLines.style.fontSize = style.fontSize;
					zoneLines.style.insetBlockStart = `${zoneBox.top - hostBox.top}px`;
					zoneLines.style.blockSize = `${zoneBox.height}px`;
					zoneLines.style.insetInlineStart = `${contentStart - hostBox.left}px`;
					zoneLines.style.inlineSize = `${window.innerWidth - contentStart}px`;
				});
				tags.push({ element: zone, tag, label: () => `zone ${Math.round(zone.getBoundingClientRect().width)}px` });
			});

			const update = () => {
				tags.forEach(({ tag, label }) => (tag.textContent = label()));
				layouts.forEach((layout) => layout());
				// A line beyond the viewport is hidden with its label, which would otherwise stay visible before it.
				// Its position comes from its breakpoint, not from its box: a hidden line has no box to measure
				lines.forEach((layer) => {
					const { left, right } = layer.getBoundingClientRect();
					const fontSize = parseFloat(getComputedStyle(layer).fontSize);
					layer.querySelectorAll<HTMLElement>('.pocMeasures-line').forEach((line) => {
						const position = left + parseFloat(line.dataset['em']!) * fontSize;
						line.classList.toggle('is-outside', position < left || position > right);
					});
				});
			};
			const observer = new ResizeObserver(update);
			// The host too: its height moves the viewport width, where the viewport lines end
			[this.#host, ...tags.map(({ element }) => element)].forEach((element) => observer.observe(element));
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
	#breakpoints(name: 'pocZone' | 'pocViewport'): string[] | null {
		const value = this.#host.dataset[name];
		return value === undefined ? null : value.split(/\s+/).filter((breakpoint) => breakpoint in BREAKPOINTS);
	}

	#createLines(className: string, breakpoints: string[], parent: HTMLElement): HTMLElement {
		const lines = document.createElement('span');
		lines.className = `pocMeasures-lines ${className}`;
		lines.setAttribute('aria-hidden', 'true');
		breakpoints.forEach((name) => {
			const line = document.createElement('span');
			line.className = 'pocMeasures-line';
			// In em, like the queries generated by the media and container mixins
			line.dataset['em'] = `${BREAKPOINTS[name] / 16}`;
			line.style.setProperty('--pocMeasures-line-insetInlineStart', `${BREAKPOINTS[name] / 16}em`);
			const label = document.createElement('span');
			label.className = 'pocMeasures-lineLabel';
			label.textContent = `${name} ${BREAKPOINTS[name]}px`;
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
