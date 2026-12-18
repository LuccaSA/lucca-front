import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SkipLinkDirective } from './skip-link.directive';
import { LuSkipLinksComponent } from './skip-links.component';

@Component({
	selector: 'lu-skip-links-test',
	imports: [LuSkipLinksComponent, SkipLinkDirective],
	template: `
		<lu-skip-links />
		<main id="main-content" tabindex="-1">Vegetable patch</main>
		<section luSkipLinkTarget="seeds" luSkipLinkLabel="Seed list">Seeds</section>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class SkipLinksTestComponent {}

describe(LuSkipLinksComponent.name, () => {
	let fixture: ComponentFixture<SkipLinksTestComponent>;

	beforeEach(() => {
		fixture = TestBed.createComponent(SkipLinksTestComponent);
		// the target directive registers its link from an effect, then the links render
		fixture.detectChanges();
		TestBed.flushEffects();
		fixture.detectChanges();
	});

	afterEach(() => {
		document.location.hash = '';
	});

	function element(selector: string): HTMLElement {
		return (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(selector)!;
	}

	it('should move the focus to the main content, so that the next Tab starts from there', () => {
		// Act
		element('a[href="#main-content"]').click();

		// Assert
		expect(document.activeElement).toBe(element('main'));
	});

	it('should point the address at the target of the link', () => {
		// Act
		element('a[href="#main-content"]').click();

		// Assert
		expect(document.location.hash).toBe('#main-content');
	});

	it('should move the focus to a target registered with luSkipLinkTarget', () => {
		// Act
		element('a[href="#seeds"]').click();

		// Assert
		expect(document.activeElement).toBe(element('section'));
	});

	it('should leave the focus where it is when the target of the link is not in the page', () => {
		// Arrange
		const focused = document.activeElement;

		// Act
		element('a[href="#navSide"]').click();

		// Assert
		expect(document.activeElement).toBe(focused);
	});
});
