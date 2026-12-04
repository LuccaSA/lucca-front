import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { MarkdownFormatterDirective } from '@lucca-front/ng/forms/rich-text-input/formatters/markdown';
import { vi } from 'vitest';
import { RichTextInputComponent } from '../../rich-text-input.component';
import { RichTextInputToolbarComponent } from '../toolbar';
import { LinkComponent } from './link.component';

@Component({
	selector: 'lu-link-host',
	imports: [ReactiveFormsModule, FormFieldComponent, RichTextInputComponent, MarkdownFormatterDirective, RichTextInputToolbarComponent],
	// The Markdown formatter needs the nodes of the whole toolbar (lists, headings), as in the documented usage
	template: `
		<lu-form-field label="Notes" [presentation]="presentation()">
			<lu-rich-text-input luWithMarkdownFormatter [formControl]="formControl">
				<lu-rich-text-input-toolbar />
			</lu-rich-text-input>
		</lu-form-field>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class LinkHostComponent {
	readonly presentation = signal(false);
	readonly formControl = new FormControl<string | null>('Buy [seeds](https://example.org/seeds)');
}

describe(LinkComponent.name, () => {
	let fixture: ComponentFixture<LinkHostComponent>;
	let host: LinkHostComponent;

	function getLink(): HTMLAnchorElement | null {
		return (fixture.nativeElement as HTMLElement).querySelector('a[href="https://example.org/seeds"]');
	}

	beforeEach(async () => {
		TestBed.configureTestingModule({ imports: [LinkHostComponent], providers: [provideRouter([])] });
		fixture = TestBed.createComponent(LinkHostComponent);
		host = fixture.componentInstance;
		fixture.detectChanges();
		await vi.waitFor(() => expect(getLink()?.textContent).toContain('seeds'));
	});

	describe('presentation mode', () => {
		it('should not open links in a new tab while the field is edited, as the external icon would block the caret', () => {
			// Assert
			expect(getLink()?.getAttribute('target')).toBeNull();
			expect(getLink()?.querySelector('.icon-arrowExternal')).toBeNull();
		});

		it('should open links in a new tab in presentation mode', async () => {
			// Act
			host.presentation.set(true);
			fixture.detectChanges();

			// Assert
			await vi.waitFor(() => {
				fixture.detectChanges();
				expect(getLink()?.getAttribute('target')).toBe('_blank');
			});
			expect(getLink()?.querySelector('.icon-arrowExternal')).not.toBeNull();
			expect(getLink()?.textContent).toContain('seeds');
		});
	});
});
