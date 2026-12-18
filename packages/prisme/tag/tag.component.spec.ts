import { ChangeDetectionStrategy, Component, signal, TemplateRef, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PortalContent } from '@lucca/prisme/core';
import { TagComponent } from './tag.component';

@Component({
	selector: 'lu-tag-label-host',
	imports: [TagComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<lu-tag [label]="label()" />
		<ng-template #labelTemplate><strong>From template</strong></ng-template>
	`,
})
class TagLabelHostComponent {
	readonly label = signal<PortalContent | null>(null);
	readonly labelTemplate = viewChild.required<TemplateRef<unknown>>('labelTemplate');
}

describe(TagComponent.name, () => {
	function render(getLabel: (host: TagLabelHostComponent) => unknown) {
		const fixture = TestBed.createComponent(TagLabelHostComponent);
		fixture.detectChanges();
		fixture.componentInstance.label.set(getLabel(fixture.componentInstance) as PortalContent);
		fixture.detectChanges();
		return (fixture.nativeElement as HTMLElement).querySelector('.tag-content') as HTMLElement;
	}

	it('should display a string label', () => {
		expect(render(() => 'Validated').textContent.trim()).toBe('Validated');
	});

	it('should display a number label as text', () => {
		expect(render(() => 12).textContent.trim()).toBe('12');
	});

	it('should display a zero label as text', () => {
		expect(render(() => 0).textContent.trim()).toBe('0');
	});

	it('should display nothing without a label', () => {
		expect(render(() => null).textContent.trim()).toBe('');
	});

	it('should render a template label', () => {
		expect(render((host) => host.labelTemplate()).querySelector('strong')?.textContent).toBe('From template');
	});
});
