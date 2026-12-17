import { InjectionToken, TemplateRef, Type } from '@angular/core';
import { OverlayRef } from '@angular/cdk/overlay';

/**
 * Where the popover is rendered in the DOM:
 * - `global`: at the end of the document, in the CDK overlay container;
 * - `inline`: right after its anchor (the trigger by default), so the DOM, tab and reading orders follow the trigger.
 *
 * POC: the public shape of this option is not decided yet.
 */
export type PopoverLocation = 'global' | 'inline';

/**
 * POC: default location of every popover2 below the injector that provides it.
 */
export const LU_POPOVER2_LOCATION = new InjectionToken<PopoverLocation>('LuPopover2Location');

export interface PopoverConfig {
	triggerElement: HTMLElement;
	content: TemplateRef<unknown> | Type<unknown>;
	ref: OverlayRef;
	contentId: string;
	maxBlockSize: string | null;
	maxInlineSize: string | null;
	disableCloseButtonFocus: boolean;
	disableInitialTriggerFocus: boolean;
	noCloseButton: boolean;
	location: PopoverLocation;
}

export const POPOVER_CONFIG = new InjectionToken<PopoverConfig>('Popover:Config');
