import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MobileNavigationItemComponent } from './item/mobile-navigation-item.component';
import { MobileNavigationLinkComponent } from './link/mobile-navigation-link.component';
import { MobileNavigationComponent } from './mobile-navigation.component';

@Component({
	selector: 'lu-mobile-navigation-test',
	imports: [MobileNavigationComponent, MobileNavigationItemComponent, MobileNavigationLinkComponent],
	template: `
		<lu-mobile-navigation label="App">
			<lu-mobile-navigation-item><a luMobileNavigationLink href="/home" icon="home" active>Home</a></lu-mobile-navigation-item>
			<lu-mobile-navigation-item><a luMobileNavigationLink href="/inbox" icon="email" [counter]="3">Inbox</a></lu-mobile-navigation-item>
			<lu-mobile-navigation-item><a luMobileNavigationLink href="/tasks" icon="todolist" [counter]="0">Tasks</a></lu-mobile-navigation-item>
			<lu-mobile-navigation-item><button type="button" luMobileNavigationLink icon="menuBurger" active>More</button></lu-mobile-navigation-item>
		</lu-mobile-navigation>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class HostComponent {}

describe(MobileNavigationComponent.name, () => {
	let fixture: ComponentFixture<HostComponent>;
	let element: HTMLElement;

	beforeEach(async () => {
		fixture = TestBed.createComponent(HostComponent);
		element = fixture.nativeElement as HTMLElement;
		await fixture.whenStable();
	});

	it('should render a labelled list of items', () => {
		// Assert
		expect(element.querySelector('lu-mobile-navigation.mobileNavigation > nav')?.getAttribute('aria-label')).toBe('App');
		const items = element.querySelectorAll('ul.mobileNavigation-list > lu-mobile-navigation-item.mobileNavigation-list-item[role="listitem"]');
		expect(items.length).toBe(4);
	});

	it('should render the icon and mark the active anchor as the current page', () => {
		// Assert
		const link = element.querySelector('a[href="/home"]');
		expect(link?.classList).toContain('mobileNavigation-list-item-link');
		expect(link?.querySelector('.lucca-icon.icon-home')).not.toBeNull();
		expect(link?.getAttribute('aria-current')).toBe('page');
	});

	it('should mark an active button without setting aria-current', () => {
		// Assert
		const button = element.querySelector('button');
		expect(button?.hasAttribute('aria-current')).toBe(false);
		expect(button?.classList).toContain('is-active');
	});

	it('should display the counter only when provided', () => {
		// Assert
		expect(element.querySelector('a[href="/inbox"] .mobileNavigation-list-item-link-counter')?.textContent?.trim()).toBe('3');
		expect(element.querySelector('a[href="/tasks"] .mobileNavigation-list-item-link-counter')?.textContent?.trim()).toBe('0');
		expect(element.querySelector('a[href="/home"] .mobileNavigation-list-item-link-counter')).toBeNull();
	});
});
