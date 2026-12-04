import { booleanAttribute, ChangeDetectionStrategy, Component, ElementRef, input, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { ButtonComponent } from '@lucca-front/ng/button';
import { IconComponent } from '@lucca-front/ng/icon';
import { MainLayoutComponent } from '@lucca-front/ng/main-layout';

/**
 * POC — not meant to be merged as is.
 * Simulated application shell, with the dimensions of the Figma mockups of the new navigation (pr-AppLayout):
 * rail (48px) | solution navigation (240px, 40px or none) + lu-main-layout | resizable push panel (Ask Lucca).
 * Only lu-main-layout is a real Lucca Front component: the rail, the navigation and the panel are simulated.
 *
 * Slots are passed through to lu-main-layout: `[mainLayoutSidebar]` and default (content).
 * The panel holds no Lucca Front component: it only takes width from the content.
 */
@Component({
	selector: 'poc-shell',
	styleUrl: './poc-shell.component.scss',
	encapsulation: ViewEncapsulation.None,
	imports: [ButtonComponent, IconComponent, MainLayoutComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="pocShell">
			<div class="pocShell-banner">
				<button type="button" luButton="ghost" size="S" aria-controls="pocNavSide" [attr.aria-expanded]="navShown()" (click)="navShown.set(!navShown())">
					<lu-icon icon="menuBurger" alt="Navigation de la solution" />
				</button>
				<button #askButton type="button" luButton="ghost" size="S" aria-controls="pocPanel" [attr.aria-expanded]="open()" (click)="open.set(!open())">
					<lu-icon icon="weatherStars" alt="Ask Lucca" />
				</button>
			</div>
			<div class="pocShell-main">
				@if (navShown()) {
					<nav class="pocShell-navSide" id="pocNavSide" aria-label="Navigation de la solution" [class.is-collapsed]="navCollapsed()" animate.leave="is-leaving">
						<button type="button" luButton="ghost" size="S" (click)="navCollapsed.set(!navCollapsed())">
							<lu-icon [icon]="navCollapsed() ? 'arrowChevronRight' : 'arrowChevronLeft'" [alt]="navCollapsed() ? 'Déplier la navigation' : 'Replier la navigation'" />
						</button>
					</nav>
				}
				<lu-main-layout class="pocShell-content" [contentZone]="contentZone()" [sidebarZone]="sidebarZone()">
					<ng-content select="[mainLayoutSidebar]" ngProjectAs="[mainLayoutSidebar]" />
					<ng-content />
				</lu-main-layout>
			</div>
			@if (open()) {
				<aside class="pocPanel" id="pocPanel" aria-label="Ask Lucca" [style.--pocPanel-inlineSize]="width() + 'rem'" [class.is-resizing]="resizing()" animate.leave="is-leaving">
					<div
						class="pocPanel-handle"
						role="separator"
						tabindex="0"
						aria-orientation="vertical"
						aria-label="Redimensionner le panneau"
						aria-controls="pocPanelContent"
						[attr.aria-valuenow]="width()"
						[attr.aria-valuetext]="width() + 'rem'"
						[attr.aria-valuemin]="min"
						[attr.aria-valuemax]="max"
						(keydown)="onKeydown($event)"
						(pointerdown)="startResize($event)"
						(pointermove)="resize($event)"
						(pointerup)="stopResize()"
					></div>
					<div class="pocPanel-content" id="pocPanelContent">
						<p class="pocLabel">Panneau Ask Lucca ({{ width() }}rem)</p>
					</div>
				</aside>
			}
		</div>
	`,
})
export class PocShellComponent {
	readonly min = 16;
	readonly max = 40;

	// Initial state from the Figma mockups; everything is then driven from the interface
	// The content of lu-main-layout is a zone, as an application that switched to container queries declares it
	readonly contentZone = input(true, { transform: booleanAttribute });
	// The sidebar of lu-main-layout is a zone too, with a width of its own on a wide layout
	readonly sidebarZone = input(false, { transform: booleanAttribute });

	readonly navShown = signal(true);
	readonly navCollapsed = signal(false);
	readonly open = signal(true);
	// Reopening the panel restores the width the user chose
	readonly width = signal(25);

	readonly askButton = viewChild.required('askButton', { read: ElementRef<HTMLElement> });

	// No transition while the user drags the handle
	readonly resizing = signal(false);

	#resizeStart: { x: number; width: number } | null = null;

	setWidth(value: number) {
		this.width.set(Math.round(Math.min(this.max, Math.max(this.min, value))));
	}

	// The handle disappears with the panel: focus goes back to the button that reopens it
	close() {
		this.stopResize();
		this.open.set(false);
		this.askButton().nativeElement.focus();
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
			this.setWidth(this.width() + steps[event.key]);
		}
	}

	startResize(event: PointerEvent) {
		(event.target as HTMLElement).setPointerCapture(event.pointerId);
		this.#resizeStart = { x: event.clientX, width: this.width() };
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
