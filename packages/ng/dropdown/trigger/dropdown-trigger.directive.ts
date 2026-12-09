import { ConnectionPositionPair, HorizontalConnectionPos, OriginConnectionPosition, OverlayConnectionPosition, VerticalConnectionPos } from '@angular/cdk/overlay';
import { DestroyRef, Directive, effect, inject, input, linkedSignal, OnInit, TemplateRef, Type } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { isNil, ɵeffectWithDeps } from '@lucca-front/ng/core';
import { ALuPopoverPanel, LuPopoverAlignment } from '@lucca-front/ng/popover';
import { PopoverDirective, PopoverPosition } from '@lucca-front/ng/popover2';

@Directive({
	selector: '[luDropdown]',
	exportAs: 'LuDropdownTrigger',
	host: {
		'[attr.aria-expanded]': 'popover2.opened()',
	},
	hostDirectives: [
		{
			directive: PopoverDirective,
			inputs: ['luPopoverPosition: luDropdownPosition', 'luPopoverDisabled: luDropdownDisabled', 'customPositions'],
			outputs: ['luPopoverOpened: luDropdownOnOpen', 'luPopoverClosed: luDropdownOnClose'],
		},
	],
})
export class LuDropdownTriggerDirective<_T> implements OnInit {
	protected popover2 = inject(PopoverDirective);
	#destroyRef = inject(DestroyRef);
	// Keeping generic type here just for the sake of backwards compatibility
	/** References the popover instance that the trigger is associated with. */
	readonly inputPanel = input<TemplateRef<unknown> | Type<unknown> | ALuPopoverPanel>(undefined, { alias: 'luDropdown' });

	constructor() {
		this.popover2.luPopoverNoCloseButton.set(true);
		effect(() => {
			// Inputs are not bound yet in the constructor: positions given by the consumer are checked here, and win
			if (this.popover2.customPositionsInput()?.length) {
				return;
			}
			this.popover2.customPositions.set(this.legacyPositionBuilder(this.popover2.luPopoverPositionRef()));
		});

		ɵeffectWithDeps([this.inputPanel], (p) => {
			if (isNil(p)) {
				return;
			}

			if (p instanceof ALuPopoverPanel) {
				this.popover2.content.set(p.templateRef);
				p.close.pipe(takeUntilDestroyed(this.#destroyRef)).subscribe(() => this.popover2.close());
			} else {
				this.popover2.content.set(p);
			}
		});
	}

	/** how the panel will be aligned with the target, allowed values: top, bottom, left, right
	 * @deprecated prefer using customPositions instead
	 * */
	readonly alignmentInput = input<LuPopoverAlignment>('right', { alias: 'luDropdownAlignment' });

	// Also settable from code, as the field it replaces
	readonly #alignment = linkedSignal(() => this.alignmentInput());

	/** how the panel will be aligned with the target, allowed values: top, bottom, left, right
	 * @deprecated prefer using customPositions instead
	 * */
	get luDropdownAlignment(): LuPopoverAlignment {
		return this.#alignment();
	}

	set luDropdownAlignment(alignment: LuPopoverAlignment) {
		this.#alignment.set(alignment);
	}

	ngOnInit(): void {
		if (isNil(this.popover2.luPopoverPosition())) {
			this.popover2.luPopoverPositionRef.set('below');
		}
	}

	/**********************
	 *
	 * LEGACY STUFF TO HANDLE EXISTING POSITIONS
	 *
	 ***********************/
	private legacyPositionBuilder(position: PopoverPosition): ConnectionPositionPair[] {
		const connectionPosition: OriginConnectionPosition = {
			originX: 'start',
			originY: 'top',
		};

		// Position
		if (position === 'above') {
			connectionPosition.originY = 'top';
		} else if (position === 'below') {
			connectionPosition.originY = 'bottom';
		} else if (position === 'before') {
			connectionPosition.originX = 'start';
		} else if (position === 'after') {
			connectionPosition.originX = 'end';
		}

		// Alignment
		const alignment = this.luDropdownAlignment;
		if (position === 'below' || position === 'above') {
			if (alignment === 'left') {
				connectionPosition.originX = 'start';
			} else if (alignment === 'right') {
				connectionPosition.originX = 'end';
			} else {
				connectionPosition.originX = 'center';
			}
		} else {
			if (alignment === 'top') {
				connectionPosition.originY = 'top';
			} else if (alignment === 'bottom') {
				connectionPosition.originY = 'bottom';
			} else {
				connectionPosition.originY = 'center';
			}
		}

		const overlayPosition: OverlayConnectionPosition = {
			overlayX: 'start',
			overlayY: 'top',
		};

		if (position === 'above' || position === 'below') {
			overlayPosition.overlayX = connectionPosition.originX;
			overlayPosition.overlayY = position === 'above' ? 'bottom' : 'top';
		} else {
			overlayPosition.overlayX = position === 'before' ? 'end' : 'start';
			overlayPosition.overlayY = connectionPosition.originY;
		}

		return [
			{
				originX: connectionPosition.originX,
				originY: connectionPosition.originY,
				overlayX: overlayPosition.overlayX,
				overlayY: overlayPosition.overlayY,
			},
			{
				originX: connectionPosition.originX,
				originY: this.invertVerticalPos(connectionPosition.originY),
				overlayX: overlayPosition.overlayX,
				overlayY: this.invertVerticalPos(overlayPosition.overlayY),
			},
			{
				originX: this.invertHorizontalPos(connectionPosition.originX),
				originY: connectionPosition.originY,
				overlayX: this.invertHorizontalPos(overlayPosition.overlayX),
				overlayY: overlayPosition.overlayY,
			},
			{
				originX: this.invertHorizontalPos(connectionPosition.originX),
				originY: this.invertVerticalPos(connectionPosition.originY),
				overlayX: this.invertHorizontalPos(overlayPosition.overlayX),
				overlayY: this.invertVerticalPos(overlayPosition.overlayY),
			},
		];
	}

	private invertVerticalPos(y: VerticalConnectionPos): VerticalConnectionPos {
		if (y === 'top') {
			return 'bottom';
		} else if (y === 'bottom') {
			return 'top';
		}
		return y;
	}

	private invertHorizontalPos(x: HorizontalConnectionPos): HorizontalConnectionPos {
		if (x === 'end') {
			return 'start';
		} else if (x === 'start') {
			return 'end';
		}
		return x;
	}
}
