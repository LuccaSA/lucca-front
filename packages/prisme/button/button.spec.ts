import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterLink } from '@angular/router';
import { LuTooltipTriggerDirective } from '@lucca/prisme/tooltip';
import { ButtonComponent } from './button.component';
import { ButtonState } from './button.type';

@Component({
	selector: 'lu-button-host',
	imports: [ButtonComponent, LuTooltipTriggerDirective],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form (submit)="submitted = submitted + 1; $event.preventDefault()" (click)="formClicks = formClicks + 1">
			<button luButton type="submit" [disabled]="disabled()" [state]="state()" [luTooltip]="tooltip()" [luTooltipDisabled]="tooltipDisabled()" (click)="clicks = clicks + 1">Save</button>
		</form>
	`,
})
class ButtonHostComponent {
	readonly disabled = signal(false);
	readonly state = signal<ButtonState>('default');
	readonly tooltip = signal('');
	readonly tooltipDisabled = signal(false);
	clicks = 0;
	formClicks = 0;
	submitted = 0;
}

@Component({
	selector: 'lu-button-plain-host',
	imports: [ButtonComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `<button luButton type="button" [disabled]="disabled()" aria-disabled="true">Save</button>`,
})
class ButtonPlainHostComponent {
	readonly disabled = signal(false);
}

@Component({
	selector: 'lu-button-link-host',
	imports: [ButtonComponent, LuTooltipTriggerDirective, RouterLink],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `<a luButton routerLink="/target" [disabled]="disabled()" luTooltip="You cannot open it yet">Open</a>`,
})
class ButtonLinkHostComponent {
	readonly disabled = signal(true);
}

@Component({
	selector: 'lu-button-plain-link-host',
	imports: [ButtonComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `<a luButton href="#target" disabled (auxclick)="auxClicks = auxClicks + 1">Open</a>`,
})
class ButtonPlainLinkHostComponent {
	auxClicks = 0;
}

@Component({
	selector: 'lu-button-bound-aria-host',
	imports: [ButtonComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `<button luButton type="button" [state]="state()" [attr.aria-disabled]="unavailable()">Save</button>`,
})
class ButtonBoundAriaHostComponent {
	readonly state = signal<ButtonState>('default');
	readonly unavailable = signal<string | null>('true');
}

describe(ButtonComponent.name, () => {
	it('Should init properly', () => {
		const button = TestBed.createComponent(ButtonComponent).componentInstance;
		expect(button).not.toBeUndefined();
	});

	describe('disabled', () => {
		function setup(config: { disabled?: boolean; state?: ButtonState; tooltip?: string; tooltipDisabled?: boolean } = {}) {
			const fixture = TestBed.createComponent(ButtonHostComponent);
			const host = fixture.componentInstance;
			host.disabled.set(config.disabled ?? false);
			host.state.set(config.state ?? 'default');
			host.tooltip.set(config.tooltip ?? '');
			host.tooltipDisabled.set(config.tooltipDisabled ?? false);
			fixture.detectChanges();
			const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
			return { fixture, host, button };
		}

		it('should use the native disabled attribute without a tooltip', () => {
			const { button } = setup({ disabled: true });

			expect(button.hasAttribute('disabled')).toBe(true);
			expect(button.hasAttribute('aria-disabled')).toBe(false);
		});

		it('should stay focusable with aria-disabled when it has a tooltip', () => {
			const { button } = setup({ disabled: true, tooltip: 'Fill in the form first' });

			expect(button.hasAttribute('disabled')).toBe(false);
			expect(button.getAttribute('aria-disabled')).toBe('true');
		});

		it('should use the native disabled attribute when its tooltip is disabled or empty', () => {
			expect(setup({ disabled: true, tooltip: 'Fill in the form first', tooltipDisabled: true }).button.hasAttribute('disabled')).toBe(true);
			expect(setup({ disabled: true, tooltip: '' }).button.hasAttribute('disabled')).toBe(true);
		});

		it('should stay focusable with aria-disabled while loading, even without a tooltip', () => {
			const { button } = setup({ state: 'loading' });

			expect(button.hasAttribute('disabled')).toBe(false);
			expect(button.getAttribute('aria-disabled')).toBe('true');
		});

		it('should set neither attribute when enabled', () => {
			const { button } = setup({ tooltip: 'Save the form' });

			expect(button.hasAttribute('disabled')).toBe(false);
			expect(button.hasAttribute('aria-disabled')).toBe(false);
		});

		it('should block the click listeners and the form submission of an aria-disabled button', () => {
			const { host, button } = setup({ disabled: true, tooltip: 'Fill in the form first' });

			button.click();

			expect(host.clicks).toBe(0);
			expect(host.formClicks).toBe(0);
			expect(host.submitted).toBe(0);
		});

		it('should block the clicks of a loading button', () => {
			const { host, button } = setup({ state: 'loading' });

			button.click();

			expect(host.clicks).toBe(0);
			expect(host.submitted).toBe(0);
		});

		it('should stay focusable with aria-disabled in success, even without a tooltip', () => {
			const { button } = setup({ state: 'success' });

			expect(button.hasAttribute('disabled')).toBe(false);
			expect(button.getAttribute('aria-disabled')).toBe('true');
		});

		// Enter or Space on the button, and Enter in a field of its form, reach the button as a click that `pointer-events: none` does not stop.
		it('should block the clicks and the form submission of a button in success', () => {
			const { host, button } = setup({ state: 'success' });

			button.click();

			expect(host.clicks).toBe(0);
			expect(host.formClicks).toBe(0);
			expect(host.submitted).toBe(0);
		});

		it('should let the clicks through again once the success is over', () => {
			const { fixture, host, button } = setup({ state: 'success' });

			host.state.set('default');
			fixture.detectChanges();
			button.click();

			expect(host.clicks).toBe(1);
			expect(host.submitted).toBe(1);
			expect(button.hasAttribute('aria-disabled')).toBe(false);
		});

		it('should let the clicks of an enabled button through', () => {
			const { host, button } = setup({ tooltip: 'Save the form' });

			button.click();

			expect(host.clicks).toBe(1);
			expect(host.formClicks).toBe(1);
			expect(host.submitted).toBe(1);
		});

		it('should let the clicks through again once enabled', () => {
			const { fixture, host, button } = setup({ disabled: true, tooltip: 'Fill in the form first' });

			host.disabled.set(false);
			fixture.detectChanges();
			button.click();

			expect(host.clicks).toBe(1);
			expect(button.hasAttribute('aria-disabled')).toBe(false);
		});

		it('should block the navigation of a disabled routerLink button, and let it through once enabled', () => {
			TestBed.configureTestingModule({ providers: [provideRouter([])] });
			const navigateByUrl = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
			const fixture = TestBed.createComponent(ButtonLinkHostComponent);
			fixture.detectChanges();
			const link = fixture.nativeElement.querySelector('a') as HTMLAnchorElement;

			link.click();
			expect(navigateByUrl).not.toHaveBeenCalled();

			fixture.componentInstance.disabled.set(false);
			fixture.detectChanges();
			link.click();
			expect(navigateByUrl).toHaveBeenCalledTimes(1);
		});

		it('should disable a link with aria-disabled even without a tooltip, and block its middle click', () => {
			const fixture = TestBed.createComponent(ButtonPlainLinkHostComponent);
			fixture.detectChanges();
			const link = fixture.nativeElement.querySelector('a') as HTMLAnchorElement;
			const middleClick = new MouseEvent('auxclick', { button: 1, bubbles: true, cancelable: true });

			link.dispatchEvent(middleClick);

			expect(link.hasAttribute('disabled')).toBe(false);
			expect(link.getAttribute('aria-disabled')).toBe('true');
			expect(middleClick.defaultPrevented).toBe(true);
			expect(fixture.componentInstance.auxClicks).toBe(0);
		});

		it('should restore an aria-disabled bound by the consumer after loading', () => {
			const fixture = TestBed.createComponent(ButtonBoundAriaHostComponent);
			fixture.detectChanges();
			const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;

			fixture.componentInstance.unavailable.set(null);
			fixture.detectChanges();
			fixture.componentInstance.state.set('loading');
			fixture.detectChanges();
			expect(button.getAttribute('aria-disabled')).toBe('true');

			fixture.componentInstance.state.set('default');
			fixture.detectChanges();
			expect(button.hasAttribute('aria-disabled')).toBe(false);

			fixture.componentInstance.unavailable.set('true');
			fixture.detectChanges();
			fixture.componentInstance.state.set('loading');
			fixture.detectChanges();
			fixture.componentInstance.state.set('default');
			fixture.detectChanges();
			expect(button.getAttribute('aria-disabled')).toBe('true');
		});

		it('should keep an aria-disabled set by the consumer', () => {
			const fixture = TestBed.createComponent(ButtonPlainHostComponent);
			fixture.detectChanges();
			const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;

			expect(button.getAttribute('aria-disabled')).toBe('true');
		});
	});
});
