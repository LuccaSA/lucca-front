import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, input, OnInit, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ChipComponent } from '@lucca-front/ng/chip';
import { getIntlPluralLabel, isNotNil, LOCALE_PLURAL_RULES, LuPluralForms, syncInputSignal } from '@lucca-front/ng/core';
import { ILuOptionContext, LU_OPTION_CONTEXT, ɵLuOptionOutletDirective } from '@lucca-front/ng/core-select';
import { BehaviorSubject } from 'rxjs';
import { LuMultiSelectInputComponent } from '../../input';
import { LuMultiSelectDisplayerInputDirective } from '../displayer-input.directive';

@Component({
	selector: 'lu-multi-select-counter-displayer',
	imports: [AsyncPipe, ChipComponent, ɵLuOptionOutletDirective, LuMultiSelectDisplayerInputDirective],
	template: `
		<div class="multipleSelect-displayer mod-filter" [class.is-filled]="((selectedOptions$ | async)?.length ?? 0) > 0">
			@if (select.bottomSheetMode()) {
				<button type="button" #inputElement luMultiSelectDisplayerInput #trigger="luMultiSelectDisplayerInput">{{ trigger.placeholder }}</button>
			} @else {
				<input type="text" autocomplete="off" #inputElement luMultiSelectDisplayerInput />
			}
			@if (selectedOptions$ | async; as selectedOptions) {
				<div class="multipleSelect-displayer-filter">
					@if (selectedOptions?.length === 1) {
						<lu-chip class="multipleSelect-displayer-chip" unkillable withEllipsis>
							<ng-container *luOptionOutlet="select.displayerTpl(); value: selectedOptions[0]" />
						</lu-chip>
					}
					@if ((selectedOptions?.length ?? 0) > 1) {
						<lu-chip class="multipleSelect-displayer-chip" unkillable withEllipsis>{{ counterLabel() }}</lu-chip>
					}
				</div>
			}
		</div>
	`,
	styleUrl: './counter-displayer.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LuMultiSelectCounterDisplayerComponent<T> implements OnInit {
	readonly select = inject<LuMultiSelectInputComponent<T>>(LuMultiSelectInputComponent);
	readonly context = inject<ILuOptionContext<T[]>>(LU_OPTION_CONTEXT);
	private readonly pluralRules = inject(LOCALE_PLURAL_RULES);

	protected destroyRef = inject(DestroyRef);

	readonly inputElementRef = viewChild<ElementRef<HTMLInputElement>>('inputElement');

	get value(): T[] {
		return this.select.value || [];
	}

	readonly selectedOptions$ = new BehaviorSubject<T[]>([]);

	readonly selected = input<T[]>([]);

	/**
	 * @deprecated use labelFn
	 */
	readonly label = input<string>();

	/**
	 * Label of the counter, built from the number of selected options. Return `LuPluralForms` to let the locale pick the plural form.
	 */
	readonly labelFn = input<(count: number) => string | LuPluralForms>();

	readonly counterLabel = computed(() => {
		const labelFn = this.labelFn();
		const count = this.selected().length;
		if (labelFn) {
			const result = labelFn(count);
			return typeof result === 'string' ? result : getIntlPluralLabel(this.pluralRules, result, count);
		}
		const label = this.label();
		return label ? `${count} ${label}` : `${count}`;
	});

	constructor() {
		syncInputSignal(this.selected, (options) => {
			this.selectedOptions$.next(options);
			this.context.option$.next(options);
		});
	}

	ngOnInit(): void {
		this.select.focusInput$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((data?: { keepClue: true }) => {
			// Everytime we want to focus, we need to reset the input
			// This is done when a value is selected and when panel is opened.
			const inputElementRef = this.inputElementRef();
			if (isNotNil(inputElementRef)) {
				if (!data?.keepClue) {
					inputElementRef.nativeElement.value = '';
					this.select.clueChanged('');
				}
				inputElementRef.nativeElement.focus();
			}
		});
		this.select.emptyClue$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
			const inputElementRef = this.inputElementRef();
			if (isNotNil(inputElementRef)) {
				inputElementRef.nativeElement.value = '';
			}
		});
	}
}
