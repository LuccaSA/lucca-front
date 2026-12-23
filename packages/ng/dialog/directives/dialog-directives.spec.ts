import { OverlayContainer } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { configureLuDialog } from '../dialog.providers';
import { LuDialogConfig } from '../model';
import { DialogCloseDirective } from './dialog-close.directive';
import { DialogDismissDirective } from './dialog-dismiss.directive';
import { DialogOpenDirective } from './dialog-open.directive';

@Component({
	selector: 'lu-harvest-dialog-host-test',
	imports: [DialogOpenDirective, DialogCloseDirective, DialogDismissDirective],
	template: `
		<button type="button" [luDialogOpen]="harvest" [luDialogConfig]="config">Plan the harvest</button>
		<ng-template #harvest>
			<button type="button" luDialogClose>Save</button>
			<button type="button" luDialogDismiss>Cancel</button>
		</ng-template>
		<button type="button" luDialogClose>Save outside</button>
		<button type="button" luDialogDismiss>Cancel outside</button>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class HarvestDialogHostComponent {
	allowDismiss = true;
	readonly config: Omit<LuDialogConfig<unknown>, 'content'> = { ariaLabel: 'Harvest plan', canDismiss: () => this.allowDismiss };
}

let fixture: ComponentFixture<HarvestDialogHostComponent>;

function setup(): void {
	TestBed.configureTestingModule({ providers: [configureLuDialog()] });
	fixture = TestBed.createComponent(HarvestDialogHostComponent);
	fixture.detectChanges();
}

/** Dialogs live in an overlay, outside the fixture */
function dialogElement(): HTMLElement | null {
	return TestBed.inject(OverlayContainer).getContainerElement().querySelector('[role="dialog"]');
}

function button(name: string, root: HTMLElement | null = fixture.nativeElement as HTMLElement): HTMLButtonElement {
	const match = Array.from(root?.querySelectorAll('button') ?? []).find((element) => element.textContent?.trim() === name);
	if (!match) {
		throw new Error(`No "${name}" button`);
	}
	return match;
}

function openDialog(): void {
	button('Plan the harvest').click();
	TestBed.tick();
}

describe(DialogOpenDirective.name, () => {
	beforeEach(setup);

	it('should tell assistive technologies that the button opens a dialog', () => {
		// Assert
		expect(button('Plan the harvest').getAttribute('aria-haspopup')).toBe('dialog');
	});

	it('should open the template in a dialog with the given config', () => {
		// Act
		openDialog();

		// Assert
		expect(dialogElement()?.getAttribute('aria-label')).toBe('Harvest plan');
		expect(button('Save', dialogElement())).toBeTruthy();
	});
});

describe(DialogCloseDirective.name, () => {
	beforeEach(setup);

	it('should close the dialog without asking canDismiss', () => {
		// Arrange
		fixture.componentInstance.allowDismiss = false;
		openDialog();

		// Act
		button('Save', dialogElement()).click();

		// Assert
		expect(dialogElement()).toBeNull();
	});
});

describe(DialogDismissDirective.name, () => {
	beforeEach(setup);

	it('should dismiss the dialog when canDismiss allows it', () => {
		// Arrange
		openDialog();

		// Act
		button('Cancel', dialogElement()).click();

		// Assert
		expect(dialogElement()).toBeNull();
	});

	it('should keep the dialog open when canDismiss refuses', () => {
		// Arrange
		fixture.componentInstance.allowDismiss = false;
		openDialog();

		// Act
		button('Cancel', dialogElement()).click();

		// Assert
		expect(dialogElement()).not.toBeNull();
	});
});

describe.each(['Save outside', 'Cancel outside'])('%s, outside any dialog', (name) => {
	beforeEach(setup);

	it('should do nothing', () => {
		// Act
		button(name).click();
		fixture.detectChanges();

		// Assert
		expect(dialogElement()).toBeNull();
	});
});
