import { ChangeDetectionStrategy, Component, computed, ElementRef, forwardRef, inject, input, LOCALE_ID, model, output, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { intlInputOptions, isNil, isNotNil, luBooleanAttribute, luNullableBooleanAttribute, ɵeffectWithDeps } from '@lucca-front/ng/core';
import { BasePickerComponent } from '../core/base-picker.component';
import { ISO8601Time } from '../core/date-primitives';
import {
	convertStringToIsoTime,
	createIsoTimeFromHoursAndMinutes,
	formatAMPM,
	getHoursDisplayPartFromIsoTime,
	getHoursPartFromIsoTime,
	getMinutesDisplayPartFromIsoTime,
	getMinutesPartFromIsoTime,
	isoTimeToSeconds,
} from '../core/date.utils';
import { isoDurationToDateFnsDuration, MAX_TIME } from '../core/duration.utils';
import { ceilToNearest, circularize, floorToNearest, roundToNearest } from '../core/math.utils';
import { PickerControlDirection } from '../core/misc.utils';
import { TimePickerPartComponent } from '../core/time-picker-part.component';
import { LU_TIME_RANGE_PICKER_INSTANCE } from '../time-range-picker/time-range-picker.token';
import { DEFAULT_MIN_TIME, DEFAULT_TIME_DECIMAL_PIPE_FORMAT, TimeChangeEvent } from './time-picker.model';
import { LU_TIME_PICKER_TRANSLATIONS } from './time-picker.translate';

let nextId = 0;

@Component({
	selector: 'lu-time-picker',
	imports: [TimePickerPartComponent, FormsModule],
	templateUrl: './time-picker.component.html',
	styleUrl: './time-picker.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	providers: [
		{
			provide: NG_VALUE_ACCESSOR,
			useExisting: forwardRef(() => TimePickerComponent),
			multi: true,
		},
	],
})
export class TimePickerComponent extends BasePickerComponent {
	#timeRangePicker = inject(LU_TIME_RANGE_PICKER_INSTANCE, { optional: true });
	readonly intl = input(...intlInputOptions(LU_TIME_PICKER_TRANSLATIONS));
	protected localeId = inject(LOCALE_ID);

	readonly idSuffix = nextId++;

	readonly anteMeridiemRef = viewChild<ElementRef<HTMLInputElement>>('anteMeridiemRef');

	readonly postMeridiemRef = viewChild<ElementRef<HTMLInputElement>>('postMeridiemRef');

	readonly value = model<ISO8601Time>(DEFAULT_MIN_TIME);

	/**
	 * Latest time that can be picked. `undefined`, which signal forms bind when the field has no `max()` rule, means no limit.
	 */
	readonly max = input<ISO8601Time, ISO8601Time | undefined>(MAX_TIME, { transform: (max) => max ?? MAX_TIME });

	readonly displayArrows = input(false, { transform: luBooleanAttribute });

	readonly forceMeridiemDisplay = input(null, { transform: luNullableBooleanAttribute });

	readonly keyPressed = signal(false);

	readonly enableMeridiemDisplay = computed(() => {
		if (this.forceMeridiemDisplay() !== null) {
			return this.forceMeridiemDisplay();
		}
		// We can't ask the API if time should include meridiem so the easiest was to just make it format a static date.
		return Intl.DateTimeFormat(this.localeId, {
			timeStyle: 'short',
			dateStyle: 'short',
		})
			.format(new Date('1/1/1 17:00:00'))
			.includes('PM');
	});

	readonly label = input<string>();

	readonly timeChange = output<TimeChangeEvent>();

	readonly prevPicker = output<void>();
	readonly nextPicker = output<void>();
	readonly nonDigitKeyPressed = output<void>();
	readonly touched = output<void>();

	protected readonly hoursDisplay = computed(() => getHoursDisplayPartFromIsoTime(this.value(), this.enableMeridiemDisplay() ?? false));
	protected readonly minutesDisplay = computed(() => getMinutesDisplayPartFromIsoTime(this.value()));

	protected readonly hours = computed(() => getHoursPartFromIsoTime(this.value()));
	// Empty must stay '––', not 0, or typing "0" is a deduped no-op.
	protected readonly hoursInputValue = computed<number | '––'>(() => getHoursDisplayPartFromIsoTime(this.value()));
	protected readonly minutes = computed(() => getMinutesPartFromIsoTime(this.value()));
	protected readonly pickerClasses = computed(() => {
		return {
			timePicker: true,
			'mod-stepper': this.displayArrows() && isNil(this.#timeRangePicker),
			'mod-stepperHover': this.displayArrows() && isNil(this.#timeRangePicker),
			[`mod-${this.size()}`]: Boolean(this.size()),
			'pr-u-animatedShake': this.keyPressed() && isNil(this.#timeRangePicker),
		};
	});
	protected readonly separator = computed(() => this.intl().timePickerTimeSeparator);

	// Pad the hours with a leading zero only when the locale does (e.g. "03:12" in fr-FR, "3:12 PM" in en-US).
	protected readonly hoursDecimalConf = computed(() => {
		const hourPart = new Intl.DateTimeFormat(this.localeId, { timeStyle: 'short', hour12: this.enableMeridiemDisplay() ?? false })
			.formatToParts(new Date(2000, 0, 1, 3))
			.find(({ type }) => type === 'hour');
		return hourPart?.value.length === 2 ? DEFAULT_TIME_DECIMAL_PIPE_FORMAT : '1.0-0';
	});

	protected readonly maxHours = computed(() => {
		if (this.enableMeridiemDisplay()) {
			return 12;
		}
		return getHoursPartFromIsoTime(this.max() ?? '23:59:59');
	});

	protected readonly ampmDisplay = computed(() => {
		return formatAMPM(this.hours()).suffix;
	});

	constructor() {
		super();
		ɵeffectWithDeps([this.value, this.hoursPart, this.minutesPart], (value, hoursPart, minutesPart) => {
			const hasValue = isNotNil(value) && value !== DEFAULT_MIN_TIME;
			hoursPart?.isValueSet.set(hasValue);
			minutesPart?.isValueSet.set(hasValue);
		});
	}

	get firstTimePickerInputId(): string | undefined {
		return this.hoursPart()?.inputId ? `${this.hoursPart()?.inputId}-input` : undefined;
	}

	override focusPart(type: 'hours' | 'minutes' | 'meridiem') {
		if (type === 'meridiem') {
			const elementToFocus = this.ampmDisplay() === 'AM' ? this.anteMeridiemRef()?.nativeElement : this.postMeridiemRef()?.nativeElement;
			elementToFocus?.focus();
		} else {
			super.focusPart(type);
		}
	}

	writeValue(value: ISO8601Time): void {
		this.value.set(value || DEFAULT_MIN_TIME);
		if (value) {
			this.hoursPart()?.isValueSet.set(true);
			this.minutesPart()?.isValueSet.set(true);
		}
	}

	setDisabledState?(isDisabled: boolean): void {
		this.disabled.set(isDisabled);
	}

	protected hoursInputHandler(value: number | '––'): void {
		this.setTime({
			previousValue: this.value(),
			// Mostly for compiler because we never set the time to –– with input handler
			value: createIsoTimeFromHoursAndMinutes(+value, this.minutes()),
			source: 'input',
		});
	}

	protected minutesInputHandler(value: number | '––'): void {
		this.setTime({
			previousValue: this.value(),
			// Mostly for compiler because we never set the time to –– with input handler
			value: createIsoTimeFromHoursAndMinutes(this.hours(), +value),
			source: 'input',
		});
	}

	protected copyHandler(event: ClipboardEvent): void {
		event.preventDefault();
		// write value to clipboard
		const value = this.value();
		if (isNotNil(value)) {
			event.clipboardData?.setData('text/plain', value);
		}
	}

	protected pasteHandler(event: ClipboardEvent): void {
		event.preventDefault();
		const pastedValue = event.clipboardData?.getData('text/plain');
		if (isNotNil(pastedValue)) {
			try {
				const value = convertStringToIsoTime(pastedValue);
				this.timeChange.emit({
					previousValue: this.value(),
					source: 'paste',
					value,
				});
				this.value.set(value);
				this.onChange?.(value);
			} catch {
				// do nothing
			}
		}
	}

	override getHoursIncrement(): number {
		const step = this.step();
		if (isNil(step)) {
			return 1;
		}

		const { hours } = isoDurationToDateFnsDuration(step);

		if (hours === 0) {
			return 1;
		}

		return 24 % hours === 0 ? hours : 1;
	}

	override getMinutesIncrement(): number | null {
		const step = this.step();
		if (isNil(step)) {
			return 1;
		}

		const { minutes } = isoDurationToDateFnsDuration(step);

		if (minutes === 0) {
			return null;
		}

		return 60 % minutes === 0 ? minutes : 1;
	}

	private setTime(protoEvent: TimeChangeEvent): void {
		const hoursPart = getHoursPartFromIsoTime(protoEvent.value);
		const minutesPart = getMinutesPartFromIsoTime(protoEvent.value);

		this.hoursPart()?.isValueSet.set(true);
		this.minutesPart()?.isValueSet.set(true);

		const max = isoTimeToSeconds(this.max());

		const candidateTimeAsSeconds = hoursPart * 3600 + minutesPart * 60;

		const seconds = roundToNearest(circularize(candidateTimeAsSeconds, max), 60);

		const hours = Math.floor(seconds / 3600);
		const minutes = Math.floor((seconds % 3600) / 60);

		const result = createIsoTimeFromHoursAndMinutes(hours, minutes);

		this.value.set(result);
		this.onChange?.(result);
		this.timeChange.emit({
			...protoEvent,
			value: result,
		});
	}

	protected inputControlClickHandler(part: 'hours' | 'minutes', direction: PickerControlDirection): void {
		const val = this.value() ?? DEFAULT_MIN_TIME;
		const hoursPart = getHoursPartFromIsoTime(val);
		const minutesPart = getMinutesPartFromIsoTime(val);

		const selectedPart = part === 'hours' ? hoursPart : minutesPart;
		const selectedIncrement = part === 'hours' ? this.hoursIncrement() : this.minutesIncrement();
		let modifiedVal: number;

		if (selectedIncrement === null) {
			return;
		}

		if (direction === 'up') {
			modifiedVal = floorToNearest(selectedPart + selectedIncrement, selectedIncrement);
		} else {
			modifiedVal = ceilToNearest(selectedPart - selectedIncrement, selectedIncrement);
		}

		const newTime = part === 'hours' ? createIsoTimeFromHoursAndMinutes(modifiedVal, minutesPart) : createIsoTimeFromHoursAndMinutes(hoursPart, modifiedVal);

		this.setTime({
			source: 'control',
			previousValue: this.value(),
			value: newTime,
			part,
			direction,
		});
	}

	public focus() {
		if (isNotNil(this.hoursPart)) {
			this.focusPart('hours');
		}
	}

	switchMeridiem(newValue: 'AM' | 'PM') {
		let hours = getHoursPartFromIsoTime(this.value());
		const minutes = getMinutesPartFromIsoTime(this.value());
		if (newValue === 'PM') {
			hours = circularize(hours + 12, 23);
		} else {
			hours = circularize(hours - 12, 23);
		}
		this.setTime({
			source: 'input',
			previousValue: this.value(),
			value: createIsoTimeFromHoursAndMinutes(hours, minutes),
		});
	}

	nonDigitKeyPressedHandler() {
		if (isNil(this.#timeRangePicker)) {
			this.keyPressed.set(true);
		} else {
			this.nonDigitKeyPressed.emit();
		}
	}
}
