import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, Injector, viewChild } from '@angular/core';
import { outputToObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule, NgModel } from '@angular/forms';
import { ɵeffectWithDeps } from '@lucca-front/ng/core';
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
		<div class="multiSelectAllDisplayer" role="option" [id]="id" [attr.aria-busy]="selectAllContext.searchResultsLoading()">
			<lu-form-field [label]="isSearching() ? intl().selectSearchResults : intl().selectAll">
				<lu-checkbox-input class="multiSelectAllDisplayer-checkbox" [ngModel]="isSelected()" (ngModelChange)="setSelected($event)" [ngModelOptions]="{ standalone: true }" [mixed]="mixed()" />
			</lu-form-field>
		</div>
	`,
})
export class LuMultiSelectAllHeaderComponent {
	readonly selectAllContext = inject(MULTI_SELECT_WITH_SELECT_ALL_CONTEXT);
	readonly intl = this.selectAllContext.intl;
	readonly isSearching = computed(() => !!this.selectAllContext.clue());
	readonly mixed = computed(() =>
		this.isSearching() ? this.selectAllContext.searchResultsSelection() === 'some' : this.selectAllContext.mode() === 'exclude' || this.selectAllContext.mode() === 'include',
	);
	readonly isSelected = computed(() => (this.isSearching() ? this.selectAllContext.searchResultsSelection() !== 'none' : this.selectAllContext.mode() === 'all' || this.mixed()));
	readonly #selectableItem = inject(ɵCoreSelectPanelElement);
	readonly #elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
	readonly #injector = inject(Injector);
	readonly id = `lu-select-${inject(SELECT_ID)}-select-all`;
	protected readonly checkbox = viewChild.required(NgModel);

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
		// A click checks the box before the search results are fetched: it must follow the actual selection once they are, or once they failed
		let wasLoading = false;
		ɵeffectWithDeps([this.selectAllContext.searchResultsLoading], (loading) => {
			if (wasLoading && !loading) {
				this.#syncCheckbox();
			}
			wasLoading = loading;
		});
		outputToObservable(this.#selectableItem.selected)
			.pipe(takeUntilDestroyed())
			.subscribe(() => this.setSelected(!this.isSelected()));
	}

	setSelected(selected: boolean): void {
		if (this.isSearching()) {
			this.selectAllContext.setSearchResultsSelected(selected);
			if (!this.selectAllContext.searchResultsLoading()) {
				this.#syncCheckbox();
			}
		} else {
			this.selectAllContext.setSelectAll(selected);
		}
	}

	#syncCheckbox(): void {
		this.checkbox().control.setValue(this.isSelected(), { emitViewToModelChange: false });
	}
}
