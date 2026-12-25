import {
	afterNextRender,
	booleanAttribute,
	ChangeDetectionStrategy,
	Component,
	computed,
	DestroyRef,
	ElementRef,
	inject,
	input,
	linkedSignal,
	signal,
	viewChild,
	ViewEncapsulation,
} from '@angular/core';
import { ButtonComponent } from '@lucca-front/ng/button';
import { IconComponent } from '@lucca-front/ng/icon';
import { MainLayoutComponent } from '@lucca-front/ng/main-layout';

/**
 * POC — not meant to be merged as is.
 * Simulated application shell, with the dimensions of the Figma mockups of the new navigation (pr-AppLayout):
 * rail (48px) | solution navigation (240px, 40px or none) + lu-main-layout | resizable push panel (Ask Lucca).
 * Only lu-main-layout is a real Lucca Front component: the rail, the navigation and the panel are simulated.
 *
 * Slots are passed through to lu-main-layout: `[mainLayoutSidebar]`, `[mainLayoutHeader]`, default (content) and `[mainLayoutFooter]`.
 * The panel holds no Lucca Front component: it only takes width from the content.
 */
@Component({
	selector: 'poc-shell',
	styleUrl: './poc-shell.component.scss',
	encapsulation: ViewEncapsulation.None,
	imports: [ButtonComponent, IconComponent, MainLayoutComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #shell class="pocShell">
			@if (leftFits()) {
				<div class="pocShell-banner">
					<button type="button" luButton="ghost" size="S" aria-controls="pocNavSide" [attr.aria-expanded]="navShown()" (click)="navShown.set(!navShown())">
						<lu-icon icon="menuBurger" alt="Navigation de la solution" />
					</button>
					@if (panelFits()) {
						<button #askButton type="button" luButton="ghost" size="S" aria-controls="pocPanel" [attr.aria-expanded]="open()" (click)="open.set(!open())">
							<lu-icon icon="weatherStars" alt="Ask Lucca" />
						</button>
					}
				</div>
			}
			<div class="pocShell-main">
				@if (navShown() && leftFits()) {
					<nav class="pocShell-navSide" id="pocNavSide" aria-label="Navigation de la solution" [class.is-collapsed]="navShownCollapsed()" animate.leave="is-leaving">
						@if (!navForcedCollapsed()) {
							<button type="button" luButton="ghost" size="S" (click)="navCollapsed.set(!navCollapsed())">
								<lu-icon [icon]="navCollapsed() ? 'arrowChevronRight' : 'arrowChevronLeft'" [alt]="navCollapsed() ? 'Étendre la navigation' : 'Réduire la navigation'" />
							</button>
						}
					</nav>
				}
				<div class="pocShell-appMain" [class.is-zone]="mainZone()">
					<lu-main-layout class="pocShell-content" [contentZone]="contentZone()" [sidebarZone]="sidebarZone()" [responsive]="responsive()">
						<ng-content select="[mainLayoutSidebar]" ngProjectAs="[mainLayoutSidebar]" />
						<ng-content select="[mainLayoutHeader]" ngProjectAs="[mainLayoutHeader]" />
						<ng-content />
						<ng-content select="[mainLayoutFooter]" ngProjectAs="[mainLayoutFooter]" />
					</lu-main-layout>
				</div>
			</div>
			@if (panelShown()) {
				<aside class="pocPanel" id="pocPanel" aria-label="Ask Lucca" [style.--pocPanel-inlineSize]="shownWidth() + 'rem'" [class.is-resizing]="resizing()" animate.leave="is-leaving">
					<div
						class="pocPanel-handle"
						role="separator"
						tabindex="0"
						aria-orientation="vertical"
						aria-label="Redimensionner le panneau"
						aria-controls="pocPanelContent"
						[attr.aria-valuenow]="shownWidth()"
						[attr.aria-valuetext]="shownWidth() + 'rem'"
						[attr.aria-valuemin]="min"
						[attr.aria-valuemax]="maxAvailable()"
						(keydown)="onKeydown($event)"
						(pointerdown)="startResize($event)"
						(pointermove)="resize($event)"
						(pointerup)="stopResize()"
					></div>
					<div class="pocPanel-content" id="pocPanelContent">
						<p class="pocLabel">Panneau Ask Lucca ({{ shownWidth() }}rem)</p>
					</div>
				</aside>
			}
		</div>
	`,
})
export class PocShellComponent {
	readonly min = 16;
	readonly max = 40;
	// The page always keeps at least this width (rem): the reflow minimum of RGAA (320px).
	// Which behaviour the real application has below it (overlay, navigation collapsed…) is still to be designed.
	readonly pageMin = 20;
	// Width of the whole shell (rem), measured: it does not move with the animations of the navigation and the panel
	readonly shellWidth = signal(Infinity);
	readonly shell = viewChild.required('shell', { read: ElementRef<HTMLElement> });

	// Largest width the panel can take while leaving pageMin to the page, from the target widths of the rail and the navigation
	readonly maxAvailable = computed(() => {
		const navigation = !this.navShown() ? 0 : this.navShownCollapsed() ? 2.5 : 15;
		return Math.max(this.min, Math.min(this.max, Math.floor(this.shellWidth() - 3 - navigation - this.pageMin)));
	});

	// Initial state from the Figma mockups; everything is then driven from the interface
	// The content of lu-main-layout is a zone, as an application that switched to container queries declares it
	readonly contentZone = input(true, { transform: booleanAttribute });
	// The sidebar of lu-main-layout is a zone too, with a width of its own on a wide layout
	readonly sidebarZone = input(false, { transform: booleanAttribute });
	// Passed through to lu-main-layout: wideM puts the sidebar and the content in a row from the M breakpoint
	readonly responsive = input<'wideM' | null>(null);
	// Parent of lu-main-layout as a zone named main, as .appLayout-main would be, followed by the layouts only (prototype)
	readonly mainZone = input(false, { transform: booleanAttribute });

	// State on load only: the navigation and the panel can then be opened from the interface
	readonly navClosed = input(false, { transform: booleanAttribute });
	readonly panelClosed = input(false, { transform: booleanAttribute });
	readonly navStartsCollapsed = input(false, { transform: booleanAttribute });
	readonly navShown = linkedSignal(() => !this.navClosed());
	readonly navCollapsed = linkedSignal(() => this.navStartsCollapsed());
	// Expanded, the navigation would leave less than pageMin to the page, even with the panel at its minimum: it stays collapsed
	// Even with the navigation collapsed and the panel at its minimum, the page would have less than pageMin: the panel leaves.
	// Its open state is kept, and it comes back when the room does. What it becomes instead (overlay, full screen…) is still to be designed.
	readonly panelFits = computed(() => this.shellWidth() - 3 - (this.navShown() ? 2.5 : 0) - this.min >= this.pageMin);
	readonly panelShown = computed(() => this.open() && this.panelFits());
	readonly navForcedCollapsed = computed(() => this.shellWidth() - 3 - 15 - (this.panelShown() ? this.min : 0) < this.pageMin);
	// Even with the navigation collapsed (and the panel already gone), the rail and the navigation would leave less than pageMin to the page:
	// they leave, and the page takes the whole width. What replaces them (a menu button, an overlay…) is still to be designed.
	readonly leftFits = computed(() => this.shellWidth() - 3 - 2.5 >= this.pageMin);
	readonly navShownCollapsed = computed(() => this.navCollapsed() || this.navForcedCollapsed());
	readonly open = linkedSignal(() => !this.panelClosed());
	// Width the user chose: kept when the page lacks room, and given back when the room comes back
	readonly width = signal(25);
	readonly shownWidth = computed(() => Math.min(this.width(), this.maxAvailable()));

	readonly askButton = viewChild('askButton', { read: ElementRef<HTMLElement> });

	// No transition while the user drags the handle
	readonly resizing = signal(false);

	#resizeStart: { x: number; width: number } | null = null;

	constructor() {
		const destroyRef = inject(DestroyRef);
		afterNextRender(() => {
			const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
			const observer = new ResizeObserver(([entry]) => this.shellWidth.set(entry.contentRect.width / rem));
			observer.observe(this.shell().nativeElement);
			destroyRef.onDestroy(() => observer.disconnect());
		});
	}

	setWidth(value: number) {
		this.width.set(Math.round(Math.min(this.maxAvailable(), Math.max(this.min, value))));
	}

	// The handle disappears with the panel: focus goes back to the button that reopens it
	close() {
		this.stopResize();
		this.open.set(false);
		this.askButton()?.nativeElement.focus();
	}

	onKeydown(event: KeyboardEvent) {
		if (event.key === 'Enter') {
			event.preventDefault();
			this.close();
			return;
		}
		const steps: Record<string, number> = { ArrowLeft: 1, ArrowRight: -1 };
		if (event.key in steps) {
			event.preventDefault();
			this.setWidth(this.shownWidth() + steps[event.key]);
		}
	}

	startResize(event: PointerEvent) {
		(event.target as HTMLElement).setPointerCapture(event.pointerId);
		this.#resizeStart = { x: event.clientX, width: this.shownWidth() };
		this.resizing.set(true);
	}

	resize(event: PointerEvent) {
		if (this.#resizeStart) {
			// The handle is on the panel’s start edge: dragging towards the start widens it
			this.setWidth(this.#resizeStart.width + (this.#resizeStart.x - event.clientX) / 16);
		}
	}

	stopResize() {
		this.#resizeStart = null;
		this.resizing.set(false);
	}
}
