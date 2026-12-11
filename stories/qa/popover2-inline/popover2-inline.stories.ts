import { finn } from '@/stories/users/user.mocks';
import { HttpInterceptorFn, HttpResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { provideAnimations } from '@angular/platform-browser/animations';
import { ButtonComponent } from '@lucca-front/ng/button';
import { DialogComponent, DialogContentComponent, DialogHeaderComponent, LuDialogService, provideLuDialog } from '@lucca-front/ng/dialog';
import { DropdownActionComponent, DropdownItemComponent, DropdownMenuComponent, LuDropdownTriggerDirective } from '@lucca-front/ng/dropdown';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { MultilanguageInputComponent, MultilanguageTranslation } from '@lucca-front/ng/forms';
import { configureLuPopover, LU_POPOVER2_LOCATION, PopoverDirective, PopoverLocation } from '@lucca-front/ng/popover2';
import { LuUserPopoverDirective } from '@lucca-front/ng/user-popover';
import { LuSimpleSelectInputComponent } from '@lucca-front/ng/simple-select';
import { DateInputComponent } from '@lucca-front/ng/date2';
import { OVERLAY_DEFAULT_CONFIG } from '@angular/cdk/overlay';

import { FormsModule } from '@angular/forms';
import { applicationConfig, Meta, StoryObj } from '@storybook/angular-vite';
import { of } from 'rxjs';

// POC: compares popover2 rendered at the end of the document (global) and right after its trigger (inline).

const employeeProfileCardInterceptor: HttpInterceptorFn = (req, next) => {
	if (!req.url.startsWith('/work-locations/api/employee-profile-card/')) {
		return next(req);
	}
	return of(new HttpResponse({ body: { ...finn, leaveEndIsFirstHalfDay: false, pictureHref: finn.pictureHref ?? finn.picture?.href } }));
};

@Component({
	selector: 'pr-story-popover-in-dialog',
	imports: [DialogComponent, DialogHeaderComponent, DialogContentComponent, PopoverDirective, ButtonComponent],
	template: `
		<lu-dialog>
			<lu-dialog-header><h1>Dialog</h1></lu-dialog-header>
			<lu-dialog-content>
				<button type="button" luButton data-case="lu-dialog" [luPopover2]="content">Popover in lu-dialog</button>
				<ng-template #content
					><p>Popover opened from a lu-dialog.</p>
					<button type="button" luButton>Inside</button></ng-template
				>
			</lu-dialog-content>
		</lu-dialog>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class PopoverInDialogComponent {}

@Component({
	selector: 'pr-story-popover2-inline',
	imports: [
		PopoverDirective,
		ButtonComponent,
		LuDropdownTriggerDirective,
		DropdownMenuComponent,
		DropdownItemComponent,
		DropdownActionComponent,
		LuUserPopoverDirective,
		MultilanguageInputComponent,
		FormFieldComponent,
		ReactiveFormsModule,
		LuSimpleSelectInputComponent,
		DateInputComponent,
		FormsModule,
	],
	styles: `
		.poc {
			display: grid;
			gap: 2rem;
			max-inline-size: 60rem;
		}
		.poc section {
			border: 1px dashed #999;
			padding: 1rem;
		}
		.poc h2 {
			font-size: 1rem;
			margin: 0 0 0.5rem;
		}
		.poc .clickable {
			cursor: pointer;
			padding: 0.5rem;
			background: #eef;
		}
		.poc table {
			border-collapse: collapse;
		}
		.poc td {
			border: 1px solid #ccc;
			padding: 0.5rem;
		}
		.poc .context {
			white-space: nowrap;
			text-align: center;
			font-style: italic;
			color: darkred;
			text-transform: uppercase;
			letter-spacing: 0.2em;
			line-height: 3;
		}
		.poc .context-descendant p {
			outline: 2px solid orange;
		}
		.poc .siblings > :last-child {
			outline: 3px solid red;
		}
		.poc .siblings button + * {
			outline: 3px dashed blue;
		}
		.poc .ancestor:focus-within {
			background: gold;
		}
		.poc .ancestor:hover {
			box-shadow: 0 0 0 4px green;
		}
		.poc .clipped {
			overflow: hidden;
			transform: translateZ(0);
			position: relative;
			z-index: 1;
			block-size: 3rem;
		}
		.poc .log {
			font-family: monospace;
			min-block-size: 2rem;
			background: #f4f4f4;
		}
	`,
	template: `
		<div class="poc">
			<p>
				Location: <strong data-testid="location">{{ location }}</strong>
			</p>
			<ol class="log" data-testid="log">
				@for (entry of log(); track $index) {
					<li>{{ entry }}</li>
				}
			</ol>
			<button type="button" luButton="outlined" (click)="log.set([])">Clear log</button>

			<ng-template #simple
				><p>Popover content with a <a href="#">link</a>.</p>
				<button type="button" luButton>Inside</button></ng-template
			>

			<section>
				<h2>1. Tab order</h2>
				<button type="button" data-case="before">Before</button>
				<button type="button" luButton data-case="tab" [luPopover2]="simple">Trigger</button>
				<button type="button" data-case="after">After</button>
			</section>

			<section>
				<h2>2. Events bubbling to ancestors</h2>
				<table>
					<tr class="clickable" (click)="push('row click')" (keydown)="push('row keydown ' + $event.key)">
						<td>Clickable row</td>
						<td><button type="button" luButton data-case="row" [luPopover2]="simple">Popover in row</button></td>
					</tr>
				</table>
				<div class="clickable" (click)="push('card click')">Clickable card <button type="button" luButton data-case="card" [luPopover2]="simple">Popover in card</button></div>
				<form (submit)="push('form submit'); $event.preventDefault()">
					<button type="button" luButton data-case="form" [luPopover2]="formContent">Popover in form</button>
					<ng-template #formContent>
						<input data-testid="form-input" aria-label="Field in popover" />
						<button data-testid="form-untyped">Untyped button</button>
					</ng-template>
				</form>
			</section>

			<section>
				<h2>3. Inherited CSS and descendant selectors</h2>
				<table>
					<tr>
						<td class="context context-descendant">Nowrap cell <button type="button" luButton data-case="context" [luPopover2]="longText">Popover in styled cell</button></td>
					</tr>
				</table>
				<ng-template #longText><p data-testid="long-text">A long text that should wrap normally on several lines, and keep the default color, style and case.</p></ng-template>
			</section>

			<section>
				<h2>4. Sibling selectors</h2>
				<div class="siblings">
					<span>First</span>
					<button type="button" luButton data-case="siblings" [luPopover2]="simple">Last child trigger</button>
				</div>
			</section>

			<section>
				<h2>5. :focus-within / :hover of ancestors</h2>
				<div class="ancestor" data-testid="ancestor">Ancestor <button type="button" luButton data-case="ancestor" [luPopover2]="simple">Popover in ancestor</button></div>
			</section>

			<section>
				<h2>6. Trigger direct child of a list, anchor different from the trigger</h2>
				<ul data-testid="list">
					<li tabindex="0" data-case="list" [luPopover2]="simple">List item trigger</li>
					<li>Next item</li>
				</ul>
				<div #anchor data-testid="anchor" style="display: inline-block; padding: 0.5rem; border: 1px solid">
					Anchor wrapper <button type="button" luButton data-case="anchor" [luPopover2]="simple" [luPopoverAnchor]="anchor">Trigger</button>
				</div>
				<button type="button" data-case="after-anchor">After anchor</button>
			</section>

			<section>
				<h2>7. Clipping ancestor (overflow, transform, z-index)</h2>
				<div class="clipped">
					<button type="button" luButton data-case="clipped" [luPopover2]="simple" luPopoverPosition="below">Popover in clipped box</button>
				</div>
			</section>

			<section>
				<h2>8. Dialogs</h2>
				<button type="button" luButton data-case="open-lu-dialog" (click)="openDialog()">Open lu-dialog</button>
				<button type="button" luButton data-case="open-native-dialog" (click)="nativeDialog.showModal()">Open native dialog</button>
				<dialog #nativeDialog data-testid="native-dialog">
					<p>Native dialog (showModal)</p>
					<button type="button" luButton data-case="native-dialog" [luPopover2]="simple">Popover in native dialog</button>
					<button type="button" (click)="nativeDialog.close()">Close</button>
				</dialog>
			</section>

			<section>
				<h2>9. Consumers</h2>
				<button type="button" luButton data-case="dropdown" [luDropdown]="menu">Dropdown</button>
				<ng-template #menu>
					<lu-dropdown-menu>
						<lu-dropdown-item><button lu-dropdown-action type="button">Action 1</button></lu-dropdown-item>
						<lu-dropdown-item><button lu-dropdown-action type="button">Action 2</button></lu-dropdown-item>
					</lu-dropdown-menu>
				</ng-template>
				<button type="button" class="userPopover_trigger" data-case="user-popover" [luUserPopover]="user">User popover</button>
				<lu-form-field label="Multilanguage">
					<lu-multilanguage-input [formControl]="translations" />
				</lu-form-field>
			</section>

			<section>
				<h2>10. Overlays opened from a popover</h2>
				<button type="button" luButton data-case="nested" [luPopover2]="nested">Popover with select and dialog</button>
				<ng-template #nested>
					<lu-form-field label="Legume"><lu-simple-select data-testid="select" [options]="options" [(ngModel)]="selected" /></lu-form-field>
					<button type="button" luButton data-testid="open-dialog-from-popover" (click)="openDialog()">Open lu-dialog</button>
				</ng-template>
				<button type="button" luButton data-case="second" [luPopover2]="simple">Second popover</button>
				<p data-testid="outside">Outside text</p>
			</section>

			<section>
				<h2>11. SVG triggers</h2>
				<svg data-case="svg" width="40" height="24" tabindex="0" role="button" aria-label="SVG trigger" [luPopover2]="simple"><rect width="40" height="24" fill="teal" /></svg>
				<svg width="40" height="24"><circle data-case="svg-child" cx="12" cy="12" r="12" fill="purple" tabindex="0" role="button" aria-label="SVG child trigger" [luPopover2]="simple" /></svg>
			</section>

			<section>
				<h2>12. Form fields with a popover, in a form</h2>
				<form (ngSubmit)="push('ngSubmit')" data-testid="app-form">
					<lu-form-field label="Multilanguage in form">
						<lu-multilanguage-input [formControl]="translations2" data-testid="ml-in-form" />
					</lu-form-field>
					<lu-form-field label="Date in form">
						<lu-date-input [formControl]="date" data-testid="date-in-form" />
					</lu-form-field>
					<button type="submit" luButton>Save</button>
				</form>
			</section>

			<section>
				<h2>13. Split button: dropdown trigger last in a buttonGroup</h2>
				<div class="button-group">
					<button type="button" class="button">Main action</button>
					<button type="button" class="button" data-case="split" [luDropdown]="menu">More</button>
				</div>
			</section>

			<section>
				<h2>14. Popover in a popover</h2>
				<button type="button" luButton data-case="outer" [luPopover2]="outer">Outer</button>
				<ng-template #outer>
					<p>Outer content</p>
					<button type="button" luButton data-case="inner" [luPopover2]="simple">Inner</button>
				</ng-template>
			</section>

			<section>
				<h2>15. Scroll container</h2>
				<div data-testid="scroller" style="block-size: 6rem; overflow: auto; border: 1px solid">
					<div style="block-size: 20rem; padding-block-start: 4rem">
						<button type="button" luButton data-case="scrolled" [luPopover2]="simple" luPopoverPosition="below">In scroll container</button>
					</div>
				</div>
			</section>
		</div>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class Popover2InlineStory {
	readonly location = inject(LU_POPOVER2_LOCATION);
	readonly #dialog = inject(LuDialogService);
	readonly log = signal<string[]>([]);
	readonly user = finn;
	readonly options = ['Carrot', 'Leek', 'Turnip'];
	selected: string | null = null;
	readonly translations2 = new FormControl<MultilanguageTranslation[]>([
		{ cultureCode: 'invariant', value: 'Inv' },
		{ cultureCode: 'fr-FR', value: 'Fr' },
	]);
	readonly date = new FormControl<Date | null>(null);
	readonly translations = new FormControl<MultilanguageTranslation[]>([
		{ cultureCode: 'invariant', value: 'Invariant value' },
		{ cultureCode: 'fr-FR', value: 'Valeur en français' },
		{ cultureCode: 'en-US', value: 'English value' },
	]);

	push(entry: string): void {
		this.log.update((log) => [...log, entry]);
	}

	openDialog(): void {
		this.#dialog.open({ content: PopoverInDialogComponent, size: 'S' });
	}
}

@Component({
	selector: 'pr-story-popover2-screen-reader',
	imports: [PopoverDirective, ButtonComponent, LuUserPopoverDirective],
	template: `
		<p>
			Location: <strong data-testid="location">{{ location }}</strong>
		</p>
		<ng-template #simple
			><p>Popover content with a <a href="#">link</a>.</p>
			<button type="button" luButton>Inside</button></ng-template
		>
		<button type="button" data-case="before">Before</button>
		<button type="button" luButton data-case="tab" [luPopover2]="simple">Trigger</button>
		<button type="button" data-case="after">After</button>
		<hr />
		<button type="button" data-case="before-user">Before user</button>
		<button type="button" class="userPopover_trigger" data-case="user-popover" [luUserPopover]="user">User popover</button>
		<button type="button" data-case="after-user">After user</button>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class Popover2ScreenReaderStory {
	readonly location = inject(LU_POPOVER2_LOCATION);
	readonly user = finn;
}

function storyFor(location: PopoverLocation, usePopover = true): StoryObj<Popover2InlineStory> {
	return {
		decorators: [
			applicationConfig({
				providers: [
					configureLuPopover(),
					provideLuDialog(),
					provideAnimations(),
					provideHttpClient(withInterceptors([employeeProfileCardInterceptor])),
					{ provide: LU_POPOVER2_LOCATION, useValue: location },
					...(usePopover ? [] : [{ provide: OVERLAY_DEFAULT_CONFIG, useValue: { usePopover: false } }]),
				],
			}),
		],
	};
}

export default {
	title: 'QA/Popover2 inline (POC)',
	component: Popover2InlineStory,
} as Meta;

export const Global = storyFor('global');

export const Inline = storyFor('inline');

export const InlineWithoutTopLayer = storyFor('inline', false);

const screenReader = (location: PopoverLocation): StoryObj<Popover2InlineStory> => ({
	...storyFor(location),
	render: () => ({ template: '<pr-story-popover2-screen-reader />', moduleMetadata: { imports: [Popover2ScreenReaderStory] } }),
});

export const ScreenReaderGlobal = screenReader('global');

export const ScreenReaderInline = screenReader('inline');
