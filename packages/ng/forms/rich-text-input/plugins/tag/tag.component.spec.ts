import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { $dfs } from '@lexical/utils';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { MarkdownFormatterWithTagsDirective } from '@lucca-front/ng/forms/rich-text-input/formatters/markdown';
import { $getRoot, LexicalEditor } from 'lexical';
import { vi } from 'vitest';
import { RichTextInputComponent } from '../../rich-text-input.component';
import { RichTextInputToolbarComponent } from '../toolbar';
import { $isTagNode } from './tag-node';
import { RichTextPluginTagComponent } from './tag.component';

@Component({
	selector: 'lu-tag-host',
	imports: [ReactiveFormsModule, FormFieldComponent, RichTextInputComponent, MarkdownFormatterWithTagsDirective, RichTextInputToolbarComponent, RichTextPluginTagComponent],
	template: `
		<lu-form-field label="Message">
			<lu-rich-text-input luWithMarkdownTagsFormatter [formControl]="formControl">
				<lu-rich-text-input-toolbar />
				<lu-rich-text-plugin-tag [tags]="[{ key: 'tag1', description: 'Tag 1' }]" />
			</lu-rich-text-input>
		</lu-form-field>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class TagHostComponent {
	readonly formControl = new FormControl<string | null>('Hello {{tag1}}');
}

describe(RichTextPluginTagComponent.name, () => {
	let fixture: ComponentFixture<TagHostComponent>;
	let editor: LexicalEditor;

	function getChips(): HTMLElement[] {
		return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.richTextField-content-chip'));
	}

	function clear(): void {
		editor.update(() => $getRoot().clear(), { discrete: true });
	}

	function restore(state: ReturnType<LexicalEditor['getEditorState']>): void {
		// Restoring a previous state reuses the same node instances, as the history plugin does on undo
		editor.setEditorState(state);
		editor.update(() => {}, { discrete: true });
	}

	beforeEach(async () => {
		TestBed.configureTestingModule({ imports: [TagHostComponent] });
		fixture = TestBed.createComponent(TagHostComponent);
		fixture.detectChanges();
		editor = (fixture.debugElement.query(By.directive(RichTextPluginTagComponent)).componentInstance as RichTextPluginTagComponent).editor!;
		await vi.waitFor(() => {
			fixture.detectChanges();
			expect(getChips()[0]?.textContent).toContain('Tag 1');
		});
	});

	it('should render a tag as a chip labelled with its description', () => {
		// Assert
		expect(getChips()).toHaveLength(1);
		expect(getChips()[0].classList).toContain('mod-S');
	});

	it('should destroy the chip when the tag is removed', () => {
		// Arrange
		const chip = getChips()[0];

		// Act
		clear();

		// Assert
		expect(getChips()).toHaveLength(0);
		expect(chip.isConnected).toBe(false);
	});

	it('should render a new chip when a removed tag is restored (undo)', () => {
		// Arrange
		const stateWithTag = editor.getEditorState();
		clear();

		// Act
		restore(stateWithTag);

		// Assert
		expect(getChips()).toHaveLength(1);
		expect(getChips()[0].textContent).toContain('Tag 1');
	});

	it('should remove the tag from the kill button of a restored chip', async () => {
		// Arrange
		const stateWithTag = editor.getEditorState();
		clear();
		restore(stateWithTag);

		// Act
		getChips()[0].querySelector<HTMLButtonElement>('.chip-kill')!.click();

		// Assert
		await vi.waitFor(() => expect(getChips()).toHaveLength(0));
		expect(fixture.componentInstance.formControl.value).not.toContain('{{tag1}}');
	});

	it('should not duplicate the label when the chip is rendered again', () => {
		// Act
		editor.update(
			() =>
				$dfs()
					.map(({ node }) => node)
					.find($isTagNode)
					?.setTagDescription('Tag one'),
			{ discrete: true },
		);

		// Assert
		expect(getChips()).toHaveLength(1);
		expect(getChips()[0].textContent).toContain('Tag one');
		expect(getChips()[0].textContent).not.toContain('Tag 1');
	});
});
