import { afterNextRender, DestroyRef, Directive, ElementRef, inject } from '@angular/core';

// Screen breakpoints of the `mod-narrowAtMediaMax*` classes of the footer (config.$breakpoints)
const BREAKPOINTS: Record<string, string> = { XXS: '30em', XS: '40em', S: '50em', M: '64em' };

/**
 * POC — not meant to be merged as is.
 * Displays over the first segmented control, footer or section inside the host the width states that apply, in real time,
 * read from the rendered styles: `vertical`, `narrow`, `wide`, the `XS` and `S` bands of a section, with their origin: a class, or a breakpoint in @media or @container,
 * found by looking for the stylesheet rules that set the state and match right now.
 */
@Directive({
	selector: '[pocStates]',
	host: { class: 'pocStates' },
})
export class PocStatesDirective {
	readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	constructor() {
		const destroyRef = inject(DestroyRef);

		afterNextRender(() => {
			const component = this.#host.querySelector<HTMLElement>('.segmentedControl, .footer, .section');
			if (!component) {
				return;
			}
			const tag = document.createElement('span');
			tag.className = 'pocStates-tag';
			tag.setAttribute('aria-hidden', 'true');
			this.#host.append(tag);

			const update = () => (tag.textContent = this.#describe(component));
			const observer = new ResizeObserver(update);
			observer.observe(this.#host);
			window.addEventListener('resize', update);
			update();

			destroyRef.onDestroy(() => {
				observer.disconnect();
				window.removeEventListener('resize', update);
			});
		});
	}

	#describe(component: HTMLElement): string {
		const style = getComputedStyle(component);
		const rootFontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
		const states: string[] = [];

		if (component.classList.contains('segmentedControl')) {
			if (style.flexDirection === 'column') {
				states.push(`vertical (${component.classList.contains('mod-vertical') ? 'classe' : this.#origin(component, '--components-segmentedControl-direction')})`);
			}
		} else if (component.classList.contains('section')) {
			const bands: [string, string][] = [
				['XS', '--pr-t-spacings-200'],
				['S', '--pr-t-spacings-400'],
			];
			const band = bands.find(([, token]) => parseFloat(style.getPropertyValue(token)) * rootFontSize === parseFloat(style.paddingInlineStart));
			if (band) {
				states.push(`${band[0]} (${this.#origin(component, '--components-section-paddingInline')})`);
			}
		} else {
			if (style.flexDirection === 'column') {
				states.push(`narrow (${this.#forcedNarrow(component) ? 'classe' : this.#origin(component, '--components-footer-direction')})`);
			}
			const wide = parseFloat(style.getPropertyValue('--pr-t-spacings-400')) * rootFontSize;
			if (parseFloat(style.paddingInlineStart) === wide) {
				// The margins of the page: on the screen by default (root variables), on the zone when the application calls the mixin of the container
				const origin = this.#origin(component, '--commons-container-paddingInline');
				states.push(`wide (${origin === 'palier' ? '@media' : origin})`);
			}
		}

		return states.join(' · ');
	}

	// Where the breakpoint of a state comes from: the rules that set its variable and match right now.
	// A @container rule wins over a @media one: the mixin rules are in a layer above the default rules.
	#origin(component: HTMLElement, property: string): string {
		const origins = new Set<string>();
		const visit = (rules: CSSRuleList, conditions: string[]) => {
			for (const rule of Array.from(rules)) {
				if (rule instanceof CSSMediaRule) {
					if (window.matchMedia(rule.media.mediaText).matches) {
						visit(rule.cssRules, [...conditions, '@media']);
					}
				} else if (rule instanceof CSSContainerRule) {
					if (this.#containerMatches(component, rule)) {
						visit(rule.cssRules, [...conditions, '@container']);
					}
				} else if (rule instanceof CSSLayerBlockRule || rule instanceof CSSSupportsRule) {
					visit(rule.cssRules, conditions);
				} else if (rule instanceof CSSStyleRule && conditions.length) {
					const value = rule.style.getPropertyValue(property).trim();
					if (value && value !== 'revert-layer' && component.matches(rule.selectorText)) {
						origins.add(conditions.includes('@container') ? '@container' : '@media');
					}
				}
			}
		};
		for (const sheet of Array.from(document.styleSheets)) {
			try {
				visit(sheet.cssRules, []);
			} catch {
				// Stylesheet from another origin: not readable
			}
		}
		return origins.has('@container') ? '@container' : origins.has('@media') ? '@media' : 'palier';
	}

	// Only the queries written by media.query, on a named zone: `(min-width: Xem)`, `not (min-width: Xem)`,
	// and outside a range `(not (min-width: Xem)) or (min-width: Yem)`
	#containerMatches(component: HTMLElement, rule: CSSContainerRule): boolean {
		let zone: HTMLElement | null = null;
		for (let parent = component.parentElement; parent && !zone; parent = parent.parentElement) {
			if (getComputedStyle(parent).containerName.split(' ').includes(rule.containerName)) {
				zone = parent;
			}
		}
		if (!zone) {
			return false;
		}
		const width = zone.getBoundingClientRect().width;
		const fontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
		return rule.containerQuery.split(/\s+or\s+/).some((part) => {
			const query = part.replace(/^\((not .*)\)$/, '$1').match(/^(not\s+)?\(min-width:\s*([\d.]+)r?em\)$/);
			if (!query) {
				return false;
			}
			const isAbove = width >= parseFloat(query[2]) * fontSize;
			return query[1] ? !isAbove : isAbove;
		});
	}

	// A forced class applies: mod-narrow, or mod-narrowAtMediaMax* below its screen breakpoint
	#forcedNarrow(component: HTMLElement): boolean {
		if (component.classList.contains('mod-narrow')) {
			return true;
		}
		const atMediaMax = [...component.classList].find((name) => name.startsWith('mod-narrowAtMediaMax'));
		const breakpoint = atMediaMax && BREAKPOINTS[atMediaMax.replace('mod-narrowAtMediaMax', '')];
		return !!breakpoint && window.matchMedia(`not all and (min-width: ${breakpoint})`).matches;
	}
}
