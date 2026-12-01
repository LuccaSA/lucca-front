import { Directive, inject, TemplateRef } from '@angular/core';

@Directive({
	// `SoftwareIconWrapperItem` is deprecated since 22.1.3 and goes in 23.0, in favour of `luSoftwareIconWrapperItem`.
	// eslint-disable-next-line @angular-eslint/directive-selector
	selector: '[luSoftwareIconWrapperItem],[SoftwareIconWrapperItem]',
	standalone: true,
})
export class SoftwareIconWrapperItemDirective {
	readonly templateRef = inject<TemplateRef<unknown>>(TemplateRef);
}
