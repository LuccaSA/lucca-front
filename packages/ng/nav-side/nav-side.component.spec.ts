import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, LOCALE_ID, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NavSideGroupComponent } from './group/nav-side-group.component';
import { NavSideItemComponent } from './item/nav-side-item.component';
import { NavSideLinkComponent } from './link/nav-side-link.component';
import { NavSideComponent } from './nav-side.component';

@Component({
	selector: 'lu-nav-side-test',
	imports: [NavSideComponent, NavSideItemComponent, NavSideGroupComponent, NavSideLinkComponent],
	template: `
		<lu-nav-side label="App" [(mobileOpen)]="mobileOpen">
			<lu-nav-side-item><a luNavSideLink href="/home" icon="home" [active]="true">Home</a></lu-nav-side-item>
			<lu-nav-side-group label="Settings" [active]="true">
				<lu-nav-side-item><a luNavSideLink href="/settings">General</a></lu-nav-side-item>
			</lu-nav-side-group>
			<lu-nav-side-item navSideBottom><button type="button" luNavSideLink>Help</button></lu-nav-side-item>
		</lu-nav-side>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class HostComponent {
	readonly mobileOpen = signal(false);
}

describe(NavSideComponent.name, () => {
	let fixture: ComponentFixture<HostComponent>;
	let element: HTMLElement;

	beforeEach(async () => {
		TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: 'fr' }] });
		fixture = TestBed.createComponent(HostComponent);
		element = fixture.nativeElement as HTMLElement;
		await fixture.whenStable();
	});

	it('should render the navSide structure with a translated mobile toggle', () => {
		// Assert
		expect(element.querySelector('lu-nav-side.navSide nav#navSide.navSide-wrapper')?.getAttribute('aria-label')).toBe('App');
		expect(element.querySelector('.mod-mobileToggle .navSide-item-link-title')?.textContent?.trim()).toBe('Menu');
		expect(element.querySelector('.navSide-bottomSection button.navSide-item-link')?.textContent?.trim()).toBe('Help');
	});

	it('should mark the active link as the current page', () => {
		// Assert
		const link = element.querySelector('a[href="/home"]');
		expect(link?.classList).toContain('navSide-item-link');
		expect(link?.classList).toContain('is-active');
		expect(link?.getAttribute('aria-current')).toBe('page');
		expect(link?.querySelector('.navSide-item-link-title')?.textContent?.trim()).toBe('Home');
	});

	it('should give list semantics to items, except in the bottom section', () => {
		// Assert
		const items = Array.from(element.querySelectorAll('lu-nav-side-item, lu-nav-side-group'));
		expect(items.map((item) => item.getAttribute('role'))).toEqual(['listitem', 'listitem', 'listitem', null]);
	});

	it('should use the submenu classes inside a group', () => {
		// Assert
		const link = element.querySelector('a[href="/settings"]');
		expect(link?.classList).toContain('navSide-item-subMenu-link');
		expect(link?.parentElement?.classList).toContain('navSide-item-subMenu-item');
	});

	it('should unfold a group and stop highlighting it', async () => {
		// Arrange
		const group = element.querySelector('lu-nav-side-group');
		const button = group?.querySelector<HTMLButtonElement>(':scope > button');
		expect(button?.classList).toContain('is-active');

		// Act
		button?.click();
		await fixture.whenStable();

		// Assert
		expect(group?.classList).toContain('is-open');
		expect(button?.getAttribute('aria-expanded')).toBe('true');
		expect(button?.classList).not.toContain('is-active');
	});

	it('should toggle the mobile menu and the hasMenu class of the document', async () => {
		// Arrange
		const html = TestBed.inject(DOCUMENT).documentElement;
		const toggle = element.querySelector<HTMLButtonElement>('.mod-mobileToggle button');

		// Act
		toggle?.click();
		await fixture.whenStable();

		// Assert
		expect(fixture.componentInstance.mobileOpen()).toBe(true);
		expect(element.querySelector('lu-nav-side')?.classList).toContain('is-open');
		expect(html.classList).toContain('hasMenu');
	});

	it('should close the mobile menu when a link is clicked', async () => {
		// Arrange
		const html = TestBed.inject(DOCUMENT).documentElement;
		fixture.componentInstance.mobileOpen.set(true);
		await fixture.whenStable();

		// Act
		element.querySelector<HTMLButtonElement>('.navSide-bottomSection button')?.click();
		await fixture.whenStable();

		// Assert
		expect(fixture.componentInstance.mobileOpen()).toBe(false);
		expect(html.classList).not.toContain('hasMenu');
	});

	it('should leave a hasMenu class it did not set', () => {
		// Arrange
		const html = TestBed.inject(DOCUMENT).documentElement;
		html.classList.add('hasMenu');

		// Act
		fixture.destroy();

		// Assert
		expect(html.classList).toContain('hasMenu');
		html.classList.remove('hasMenu');
	});

	it('should leave a hasMenu class it did not set when the menu closes', async () => {
		// Arrange
		const html = TestBed.inject(DOCUMENT).documentElement;
		html.classList.add('hasMenu');
		fixture.componentInstance.mobileOpen.set(true);
		await fixture.whenStable();

		// Act
		fixture.componentInstance.mobileOpen.set(false);
		await fixture.whenStable();
		fixture.destroy();

		// Assert
		expect(html.classList).toContain('hasMenu');
		html.classList.remove('hasMenu');
	});

	it('should remove the hasMenu class when destroyed', async () => {
		// Arrange
		const html = TestBed.inject(DOCUMENT).documentElement;
		fixture.componentInstance.mobileOpen.set(true);
		await fixture.whenStable();

		// Act
		fixture.destroy();

		// Assert
		expect(html.classList).not.toContain('hasMenu');
	});
});
