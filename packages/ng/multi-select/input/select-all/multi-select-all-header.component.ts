import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, Injector } from '@angular/core';
import { outputToObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { SELECT_ID, ɵCoreSelectPanelElement, ɵscrollIntoViewOnceReady } from '@lucca-front/ng/core-select';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { CheckboxInputComponent } from '@lucca-front/ng/forms';
import { MULTI_SELECT_WITH_SELECT_ALL_CONTEXT } from './select-all.models';

@Component({
	selector: 'lu-multi-select-all-header',
	imports: [FormsModule, CheckboxInputComponent, FormFieldComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [ɵCoreSelectPanelElement],
	styleUrl: './multi-select-all-header.component.scss',
	template: `
		<div class="multiSelectAllDisplayer" role="option" [id]="id">
			<lu-form-field [label]="intl().selectAll">
				<lu-checkbox-input
					class="multiSelectAllDisplayer-checkbox"
					[ngModel]="isSelected()"
					(ngModelChange)="selectAllContext.setSelectAll($event)"
					[ngModelOptions]="{ standalone: true }"
					[mixed]="mixed()"
				/>
			</lu-form-field>
		</div>
	`,
})
export class LuMultiSelectAllHeaderComponent {
	readonly selectAllContext = inject(MULTI_SELECT_WITH_SELECT_ALL_CONTEXT);
	readonly intl = this.selectAllContext.intl;
	readonly mixed = computed(() => this.selectAllContext.mode() === 'exclude' || this.selectAllContext.mode() === 'include');
	readonly isSelected = computed(() => this.selectAllContext.mode() === 'all' || this.mixed());
	readonly #selectableItem = inject(ɵCoreSelectPanelElement);
	readonly #elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
	readonly #injector = inject(Injector);
	readonly id = `lu-select-${inject(SELECT_ID)}-select-all`;

	constructor() {
		this.#selectableItem.id.set(this.id);
		effect((onCleanup) => {
			if (this.#selectableItem.isHighlighted()) {
				// Wait for the panel layout to settle (opening animation) before scrolling,
				// otherwise the browser computes a bogus scroll position.
				onCleanup(ɵscrollIntoViewOnceReady(this.#elementRef.nativeElement, this.#injector));
			}
			if (this.isSelected()) {
				this.#selectableItem.isSelected.set(true);
			}
		});
		outputToObservable(this.#selectableItem.selected)
			.pipe(takeUntilDestroyed())
			.subscribe(() => {
				this.selectAllContext.setSelectAll(!this.isSelected());
			});
	}
}
