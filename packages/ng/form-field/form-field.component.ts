import { NgTemplateOutlet } from '@angular/common';
import {
	afterNextRender,
	afterRenderEffect,
	booleanAttribute,
	ChangeDetectionStrategy,
	Component,
	computed,
	contentChild,
	contentChildren,
	DoCheck,
	effect,
	forwardRef,
	inject,
	Injector,
	input,
	model,
	OnDestroy,
	Renderer2,
	signal,
	TemplateRef,
	untracked,
	viewChild,
	ViewEncapsulation,
} from '@angular/core';
import { AbstractControl, NgControl, ReactiveFormsModule, RequiredValidator, Validators } from '@angular/forms';
import { FormField } from '@angular/forms/signals';
import { SafeHtml } from '@angular/platform-browser';
import {
	intlInputOptions,
	isNotNil,
	luBooleanAttribute,
	LuClass,
	luNullableBooleanAttribute,
	luNullableNumberAttribute,
	luNumberAttribute,
	PortalContent,
	PortalDirective,
	ɵeffectWithDeps,
} from '@lucca-front/ng/core';
import { LU_FORM_INSTANCE } from '@lucca-front/ng/form';
import { FormLabelComponent } from '@lucca-front/ng/form-label';
import { IconComponent } from '@lucca-front/ng/icon';
import { InlineMessageComponent, InlineMessageState } from '@lucca-front/ng/inline-message';
import { LuTooltipModule } from '@lucca-front/ng/tooltip';
import { BehaviorSubject } from 'rxjs';
import { FormFieldErrorInlineMessageDirective } from './form-field-error-inline-message.directive';
import { FormFieldInlineMessageDirective } from './form-field-inline-message.directive';
import { FormFieldSize } from './form-field-size';
import { FORM_FIELD_INSTANCE } from './form-field.token';
import { LU_FORM_FIELD_TRANSLATIONS } from './form-field.translate';
import { FormFieldLayout, FormFieldWidth } from './form-field.type';
import { InputDirective } from './input.directive';
import { INPUT_FRAMED_INSTANCE } from './public-api';

let nextId = 0;

@Component({
	selector: 'lu-form-field',
	imports: [NgTemplateOutlet, InlineMessageComponent, LuTooltipModule, ReactiveFormsModule, IconComponent, PortalDirective, FormLabelComponent],
	templateUrl: './form-field.component.html',
	styleUrl: './form-field.component.scss',
	providers: [
		LuClass,
		{
			provide: FORM_FIELD_INSTANCE,
			useExisting: forwardRef(() => FormFieldComponent),
		},
	],
	host: {
		'[class.inputFramed-header-field]': 'framed',
	},
	encapsulation: ViewEncapsulation.None,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormFieldComponent implements OnDestroy, DoCheck {
	readonly intl = input(...intlInputOptions(LU_FORM_FIELD_TRANSLATIONS));

	#luClass = inject(LuClass);
	#injector = inject(Injector);
	#renderer = inject(Renderer2);
	protected parentForm = inject(LU_FORM_INSTANCE, { optional: true });

	readonly framed = inject(INPUT_FRAMED_INSTANCE, { optional: true }) !== null;

	readonly formFieldChildren = contentChildren(FormFieldComponent, { descendants: true });

	readonly requiredValidators = contentChildren(RequiredValidator, { descendants: true });
	readonly ngControls = contentChildren(NgControl, { descendants: true });
	readonly ngFormFields = contentChildren(FormField, { descendants: true });

	readonly ignoredRequiredValidators = computed(() => new Set(this.formFieldChildren().flatMap((f) => f.requiredValidators())));
	readonly ignoredControls = computed(() => new Set(this.formFieldChildren().flatMap((f) => f.ngControls())));
	readonly ignoredFormFields = computed(() => new Set(this.formFieldChildren().flatMap((f) => f.ngFormFields())));

	readonly ownRequiredValidators = computed(() => this.requiredValidators().filter((c) => !this.ignoredRequiredValidators().has(c)));
	readonly ownControls = computed(() => this.ngControls().filter((c) => !this.ignoredControls().has(c)));
	readonly ownFormFields = computed(() => this.ngFormFields().filter((c) => !this.ignoredFormFields().has(c)));

	readonly #hasInputRequired = signal(false);
	readonly forceInputRequired = signal(false);
	readonly isInputRequired = computed(() => this.forceInputRequired() || this.#hasInputRequired());

	readonly label = input.required<PortalContent>();

	/**
	 * Hide field label, while keeping it in DOM for screen readers
	 */
	readonly hiddenLabel = input(false, { transform: luBooleanAttribute });

	readonly rolePresentationLabel = model(false);

	readonly labelIsPresentation = computed(() => this.rolePresentationLabel() || this.presentation());

	readonly inline = input(false, { transform: luBooleanAttribute });

	readonly statusControl = input<AbstractControl | null>(null);

	readonly tooltip = input<string | SafeHtml | null>(null);

	readonly tag = input<string | null>(null);

	readonly AI = input(false, { transform: luBooleanAttribute });
	readonly iconAItooltip = input<string | null>(null);
	readonly iconAIalt = input<string | null>(null);

	readonly width = input(null, { transform: luNullableNumberAttribute<FormFieldWidth> });

	readonly #invalidStatus = signal(false);
	invalidStatus = this.#invalidStatus.asReadonly();

	readonly invalid = input(null, { transform: luNullableBooleanAttribute });

	readonly inlineMessage = input<PortalContent | null>(null);

	/**
	 * Inline message for when the control is in error state
	 */
	readonly errorInlineMessage = input<PortalContent | null>(null);

	/**
	 * State of the inline message, will be ignored if form state is invalid
	 */
	readonly inlineMessageState = input<InlineMessageState | null>(null);

	readonly size = input<FormFieldSize | null>(null);

	/**
	 * Extra aria-describedby attribute
	 */
	readonly extraDescribedBy = input<string>('');

	readonly layout = model<FormFieldLayout>('default');

	#inputs: InputDirective[] = [];

	// Bumped on every registration/unregistration, read by the `afterRenderEffect` set up in the constructor:
	// the ids can only be wired once the inputs are in the DOM, and the effect being registered up front means
	// neither `addInput` nor `removeInput` has to schedule anything — `removeInput` runs while the view is being
	// torn down, where the injector `afterNextRender` needs may already be destroyed (NG0205).
	readonly #inputsRevision = signal(0);

	/**
	 * Max amount of characters allowed, defaults to 0, which means hidden, no maximum
	 */
	readonly counter = input(0, { transform: luNumberAttribute });

	readonly contentLength = signal<number>(0);

	readonly presentation = input(false, { transform: luBooleanAttribute });

	readonly presentationMode = computed(() => this.parentForm?.presentation() || this.presentation());

	readonly presentationDisplayTpl = signal<TemplateRef<unknown> | null>(null);

	private readonly inlineMessageSlot = contentChild(FormFieldInlineMessageDirective, { descendants: false });
	private readonly errorInlineMessageSlot = contentChild(FormFieldErrorInlineMessageDirective, { descendants: false });
	private readonly inlineMessageSlotTpl = viewChild<TemplateRef<unknown>>('inlineMessageSlotTpl');
	private readonly errorInlineMessageSlotTpl = viewChild<TemplateRef<unknown>>('errorInlineMessageSlotTpl');

	/**
	 * The inline message input, or else the projected `luFormFieldInlineMessage` element
	 */
	readonly resolvedInlineMessage = computed(() => this.inlineMessage() || (this.inlineMessageSlot() ? (this.inlineMessageSlotTpl() ?? null) : null));

	/**
	 * The error inline message input, or else the projected `luFormFieldErrorInlineMessage` element
	 */
	readonly resolvedErrorInlineMessage = computed(() => this.errorInlineMessage() || (this.errorInlineMessageSlot() ? (this.errorInlineMessageSlotTpl() ?? null) : null));

	readonly hasInlineMessage = computed(() => !this.presentationMode() && !!(this.resolvedInlineMessage() || (this.invalidStatus() ? this.resolvedErrorInlineMessage() : false)));

	public addInput(input: InputDirective) {
		this.#inputs.push(input);
		this.#inputsRevision.update((revision) => revision + 1);
	}

	/**
	 * Unregisters an input that's being destroyed — e.g. one side of an `@if`/`@else` toggling which
	 * element carries `luInput` (a text field swapping for a button below a breakpoint, say). Without
	 * this, the detached element lingers in `#inputs` forever: `prepareInput` keeps reassigning it a
	 * fresh id on every future change, and each one gets added to `aria-labelledby` and never removed.
	 */
	public removeInput(input: InputDirective): void {
		this.#inputs = this.#inputs.filter((existing) => existing !== input);
		this.#inputsRevision.update((revision) => revision + 1);
	}

	public get inputs(): InputDirective[] {
		return this.#inputs;
	}

	readonly id = signal<string>('');

	readonly ready$ = new BehaviorSubject<boolean>(false);

	public get ready(): boolean {
		return this.ready$.value;
	}

	readonly #ariaLabelledBy = signal<string[]>([]);

	/**
	 * Ids labelling the inputs of this field, applied by each non-standalone `luInput`
	 */
	readonly ariaLabelledBy = this.#ariaLabelledBy.asReadonly();

	/**
	 * Ids describing the inputs of this field, applied by each non-standalone `luInput`
	 */
	readonly ariaDescribedBy = computed(() => {
		if (!this.id()) {
			return [];
		}
		const message = this.hasInlineMessage() ? [`${this.id()}-message`] : [];
		return [...message, ...this.extraDescribedBy().split(/\s+/).filter(Boolean)];
	});

	// The `-label` id `updateAria` contributes to `#ariaLabelledBy` on this field's own behalf, tracked so
	// that a later, different id (`this.id()` changing, e.g. `prepareInput` reassigning ids after an input
	// was added/removed) replaces it instead of piling up next to it.
	#selfLabelledById: string | null = null;

	constructor() {
		// `prepareInput` reads the inputs back from the DOM and writes signals the template depends on, so it
		// runs after render, and untracked: its own reads must not subscribe the effect to the field state.
		afterRenderEffect(() => {
			this.#inputsRevision();
			untracked(() => {
				if (this.#inputs.length > 0) {
					this.prepareInput();
				}
			});
		});

		ɵeffectWithDeps([this.isInputRequired, this.invalidStatus], () => {
			this.updateAria();
		});

		effect(() => {
			this.#luClass.setState({
				[`mod-${this.size()}`]: !!this.size(),
				'form-field': this.layout() !== 'fieldset' && !this.presentationMode(),
				[`mod-width${this.width()}`]: !!this.width(),
			});
		});
	}

	addLabelledBy(id: string, prepend = false): void {
		this.#ariaLabelledBy.update((ids) => (prepend ? [id, ...ids] : [...ids, id]));
	}

	removeLabelledBy(id: string): void {
		this.#ariaLabelledBy.update((ids) => ids.filter((labelledBy) => labelledBy !== id));
	}

	prepareInput(): void {
		if (this.#inputs.length === 0) {
			throw new Error('Missing input for form field, make sure to set `luInput` to your input inside lu-form-field');
		}
		this.inputs
			.filter((input) => !input.standalone())
			.forEach((input) => {
				const inputId = `${input.host.nativeElement.tagName.toLowerCase()}-${++nextId}`;
				this.#renderer.setAttribute(input.host.nativeElement, 'id', inputId);
			});
		// We're using the id from the first input available
		this.id.set(this.#inputs[0].host.nativeElement.id);
		this.updateAria();
		this.ready$.next(true);
	}

	private updateAria(): void {
		this.#inputs.forEach((input) => {
			this.#renderer.setAttribute(input.host.nativeElement, 'aria-invalid', this.invalidStatus()?.toString());
			this.#renderer.setAttribute(input.host.nativeElement, 'aria-required', this.isInputRequired()?.toString());
		});
		const selfLabelledById = this.id() ? `${this.id()}-label` : null;
		if (selfLabelledById !== this.#selfLabelledById) {
			if (this.#selfLabelledById) {
				this.removeLabelledBy(this.#selfLabelledById);
			}
			if (selfLabelledById) {
				this.addLabelledBy(selfLabelledById);
			}
			this.#selfLabelledById = selfLabelledById;
		}
	}

	ngOnDestroy(): void {
		this.ready$.complete();
	}

	ngDoCheck(): void {
		afterNextRender(
			() => {
				this.#hasInputRequired.set(this.#isInputRequired());
				this.#invalidStatus.set(this.#hasInvalidStatus());
				this.contentLength.set((this.#inputs[0]?.host?.nativeElement as HTMLInputElement)?.value?.length ?? 0);
			},
			{
				injector: this.#injector,
			},
		);
	}

	#isInputRequired(): boolean {
		const hasRequiredFormControl = this.ownControls().some((c) => c.control?.hasValidator(Validators.required));
		const hasRequiredNgModel = this.ownRequiredValidators().some((c) => booleanAttribute(c.required));
		const hasRequiredFormField = this.ownFormFields().some((c) => c.state().required());
		return hasRequiredFormField || hasRequiredNgModel || hasRequiredFormControl;
	}

	#hasInvalidStatus(): boolean {
		const isInvalidOverride = isNotNil(this.invalid());
		if (isInvalidOverride) {
			return this.invalid() ?? false;
		}
		const statusControlOverride = this.statusControl();
		if (statusControlOverride) {
			return statusControlOverride.invalid && this.ownControls().some((c) => c?.touched);
		}
		return this.ownControls().some((c) => c.invalid && c.touched) || this.ownFormFields().some((f) => f.state().invalid() && f.state().touched());
	}
}
