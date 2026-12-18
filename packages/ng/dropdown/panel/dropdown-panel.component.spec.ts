import { OverlayContainer } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, inject, TemplateRef, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { configureLuDialog, LuDialogService, provideLuDialog } from '@lucca-front/ng/dialog';
import { LuDropdownItemDirective } from '../item/index';
import { LuDropdownTriggerDirective } from '../trigger/index';
import { LuDropdownPanelComponent } from './dropdown-panel.component';

@Component({
	selector: 'lu-dropdown-panel-test',
	imports: [LuDropdownTriggerDirective, LuDropdownPanelComponent, LuDropdownItemDirective],
	template: `
		<button type="button" [luDropdown]="menu">Trigger</button>
		<lu-dropdown #menu>
			<button type="button" luDropdownItem (onSelect)="openDialog()">Open dialog</button>
		</lu-dropdown>
		<ng-template #dialogTpl><button type="button">Dialog button</button></ng-template>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class DropdownPanelTestComponent {
	readonly #dialogService = inject(LuDialogService);
	readonly dialogTpl = viewChild.required<TemplateRef<unknown>>('dialogTpl');

	openDialog(): void {
		this.#dialogService.open({ content: this.dialogTpl() });
	}
}

describe(LuDropdownPanelComponent.name, () => {
	let fixture: ComponentFixture<DropdownPanelTestComponent>;
	let overlayContainer: HTMLElement;

	/** Lets the debounced item selection, the dialog and its focus settle. */
	const settle = async () => {
		fixture.detectChanges();
		await new Promise((resolve) => setTimeout(resolve, 50));
		await fixture.whenStable();
	};

	/** Selects the item as a click or Enter would, the item having the focus */
	const selectItem = () => {
		const item = overlayContainer.querySelector<HTMLButtonElement>('[luDropdownItem]')!;
		item.focus();
		item.click();
	};

	beforeEach(() => {
		TestBed.configureTestingModule({
			imports: [DropdownPanelTestComponent],
			providers: [provideNoopAnimations(), configureLuDialog(), provideLuDialog()],
		});

		fixture = TestBed.createComponent(DropdownPanelTestComponent);
		overlayContainer = TestBed.inject(OverlayContainer).getContainerElement();
	});

	afterEach(() => {
		overlayContainer.remove();
	});

	it('should leave the focus in a dialog opened from an item', async () => {
		// Arrange
		fixture.detectChanges();
		fixture.nativeElement.querySelector('button').click();
		await settle();
		// Act
		selectItem();
		await settle();
		// Assert
		expect(overlayContainer.querySelector('[luDropdownItem]')).toBeNull();
		expect(document.activeElement?.closest('[role="dialog"]')).not.toBeNull();
	});

	it('should give the focus back to the trigger once the dialog opened from an item closes', async () => {
		// Arrange
		fixture.detectChanges();
		const trigger = fixture.nativeElement.querySelector('button');
		trigger.click();
		await settle();
		selectItem();
		await settle();
		// Act
		document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await settle();
		// Assert
		expect(overlayContainer.querySelector('[role="dialog"]')).toBeNull();
		expect(document.activeElement).toBe(trigger);
	});
});
