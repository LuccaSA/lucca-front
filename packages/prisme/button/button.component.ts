import { ChangeDetectionStrategy, Component, computed, contentChild, DestroyRef, ElementRef, inject, input, Renderer2, signal, ViewEncapsulation } from '@angular/core';
import { luBooleanAttribute, Palette, PrClass, ɵeffectWithDeps, ɵHOST_DESCRIPTION } from '@lucca/prisme/core';
import { IconComponent } from '@lucca/prisme/icon';
import { ButtonSize, ButtonState, ButtonType } from './button.type';

@Component({
	// eslint-disable-next-line @angular-eslint/component-selector
	selector: 'button[luButton], a[luButton], span[luButton], button[prButton], a[prButton], span[prButton]',
	providers: [PrClass],
	template: '<ng-content />',
	styleUrl: './button.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	host: {
		class: 'button',
		'[class.is-error]': 'notifyError()',
		'[attr.disabled]': "isDisabled() && !isFocusableWhenDisabled() ? '' : null",
		'(click)': 'triggerErrorIfNeeded()',
		'(animationend)': 'notifyError.set(false)',
	},
})
export class ButtonComponent {
	#prClass = inject(PrClass);
	#elementRef = inject<ElementRef<HTMLButtonElement>>(ElementRef);
	#hostDescription = inject(ɵHOST_DESCRIPTION, { self: true, optional: true });
	#isLink = this.#elementRef.nativeElement.tagName === 'A';
	#renderer = inject(Renderer2);

	readonly notifyError = signal(false);

	/**
	 * Change the size of the Button
	 */
	readonly size = input<ButtonSize>();

	/**
	 * Apply block display
	 */
	readonly block = input(false, { transform: luBooleanAttribute });

	/**
	 * Disables the Button. Also applied automatically when `state` is `loading` or `success`.
	 * When the Button has a tooltip, is loading, is in success or is a link, it stays focusable and is disabled with `aria-disabled`: its clicks are ignored
	 */
	readonly disabled = input(false, { transform: luBooleanAttribute });

	/**
	 * Indicates an action with significant or irreversible consequences on hover and focus. Only compatible with outlined and ghost
	 */
	readonly critical = input(false, { transform: luBooleanAttribute });

	/**
	 * @deprecated use `critical` input instead
	 */
	readonly delete = input(false, { transform: luBooleanAttribute });

	/**
	 * Indicates the presence of a menu
	 */
	readonly disclosure = input(false, { transform: luBooleanAttribute });

	/**
	 * Applies a color palette to the Button
	 */
	readonly palette = input<Palette>('none');

	/**
	 * Modifies the state of the Button
	 */
	readonly state = input<ButtonState>('default');

	readonly luButton = input<ButtonType>('');

	/**
	 * '' is the default value when you just set the `prButton` directive without a value attached to it.
	 * We just make this explicit here.
	 */
	readonly prButton = input<ButtonType>('');

	readonly buttonType = computed(() => this.luButton() || this.prButton());

	readonly #isStateDisabling = computed(() => this.state() === 'loading' || this.state() === 'success');

	readonly isDisabled = computed(() => this.disabled() || this.#isStateDisabling());

	/**
	 * A disabled button with a tooltip stays focusable so that the tooltip can explain why it is disabled,
	 * and a button in loading or success stays focusable so that the focus is not lost while the state shows.
	 * A link has no native disabled state: the `disabled` attribute has no effect on it.
	 */
	protected readonly isFocusableWhenDisabled = computed(() => this.#isLink || this.#isStateDisabling() || !!this.#hostDescription?.describesHost());

	readonly #setsAriaDisabled = computed(() => this.isDisabled() && this.isFocusableWhenDisabled());

	readonly iconComponentRef = contentChild<IconComponent, ElementRef<HTMLElement>>(IconComponent, { read: ElementRef });

	readonly classesConfig = computed(() => {
		const config = {
			[`mod-${this.size()}`]: !!this.size(),
			[`mod-block`]: this.block(),
			[`palette-${this.palette()}`]: !!this.palette(),
			[`is-${this.state()}`]: !!this.state() && this.state() !== 'error',
			['mod-onlyIcon']: this.iconOnly,
			['mod-iconOnLeft']: this.iconOnLeft,
			['mod-iconOnRight']: this.iconOnRight,
			['mod-withIcon']: this.iconComponentRef() !== undefined && !this.disclosure() && !this.iconOnly,
			['mod-critical']: this.critical() || this.delete(),
			['mod-disclosure']: this.disclosure(),
		};

		if (this.buttonType() !== '') {
			if (this.buttonType() === 'ghost-invert') {
				config['mod-ghost'] = true;
				config['mod-inverted'] = true;
			} else if (this.luButton() === 'AI-invert') {
				config['mod-AI'] = true;
				config['mod-inverted'] = true;
			} else {
				config[`mod-${this.buttonType()}`] = true;
			}
		}
		return config;
	});

	private get iconOnly(): boolean {
		const childNodes = Array.from(this.#elementRef?.nativeElement?.childNodes || []);
		const noText = childNodes.every(({ nodeName }) => nodeName !== '#text');
		// ignore icon and comment
		const noSpan =
			childNodes.filter((node: HTMLElement) => {
				return node.nodeName !== '#comment' && node.nodeName.toLowerCase() !== 'lu-icon' && !node?.className?.includes('mask');
			}).length == 0;
		return !!this.iconComponentRef() && noSpan && noText;
	}

	private get iconOnLeft(): boolean {
		return this.iconComponentRef()?.nativeElement === this.#elementRef?.nativeElement?.firstChild;
	}

	private get iconOnRight(): boolean {
		return this.iconComponentRef()?.nativeElement === this.#elementRef?.nativeElement?.lastChild;
	}

	constructor() {
		// Capture phase: runs before the click listeners of the consumer on this element (`(click)`, `routerLink`…),
		// and stops the event before it bubbles to its ancestors. preventDefault() cancels the browser default action: form submission,
		// including implicit submission with Enter in a field, and link navigation. A middle click on a link fires auxclick instead of click.
		const blockDisabledClick = (event: Event) => {
			if (this.isDisabled()) {
				event.preventDefault();
				event.stopImmediatePropagation();
			}
		};
		const host = this.#elementRef.nativeElement;
		const events = ['click', 'auxclick'];
		events.forEach((type) => host.addEventListener(type, blockDisabledClick, { capture: true }));
		inject(DestroyRef).onDestroy(() => events.forEach((type) => host.removeEventListener(type, blockDisabledClick, { capture: true })));

		// Set imperatively rather than through a host binding, which would remove an aria-disabled set by the consumer,
		// statically or through a binding that Angular does not rewrite as long as its value does not change.
		// The consumer value is restored once the button no longer sets the attribute itself.
		ɵeffectWithDeps([this.#setsAriaDisabled], (setsAriaDisabled, onCleanup) => {
			if (!setsAriaDisabled) {
				return;
			}
			const consumerAriaDisabled = host.getAttribute('aria-disabled');
			this.#renderer.setAttribute(host, 'aria-disabled', 'true');
			onCleanup(() => {
				if (consumerAriaDisabled === null) {
					this.#renderer.removeAttribute(host, 'aria-disabled');
				} else {
					this.#renderer.setAttribute(host, 'aria-disabled', consumerAriaDisabled);
				}
			});
		});

		ɵeffectWithDeps([this.state], (state) => {
			if (state) {
				this.triggerErrorIfNeeded();
			}
		});

		ɵeffectWithDeps([this.classesConfig], (config) => {
			if (config) {
				this.#prClass.setState(config);
			}
		});
	}

	triggerErrorIfNeeded(): void {
		if (this.state() === 'error') {
			this.notifyError.set(true);
		}
	}
}
