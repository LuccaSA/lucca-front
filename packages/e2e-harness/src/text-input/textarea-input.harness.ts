import type { Locator } from '@playwright/test';
import type { LuHarnessScope, LuHarnessText } from '../core/scope.ts';
import { locateByLabel, locateByTestId } from '../select/locate.ts';
import { LuTextFieldBase } from './text-field.harness.ts';

const HOST_SELECTOR = 'lu-textarea-input';

/**
 * A `lu-textarea-input`: free text over several lines, inside a form field.
 *
 * It reads and types the same way as a text input, line breaks included, and offers nothing of its
 * own around its control: no clear button, no password toggle, no prefix nor suffix.
 */
export class LuTextareaInputHarness extends LuTextFieldBase {
	protected constructor(host: Locator) {
		super(host);
	}

	/** Finds a textarea by the label of the form field wrapping it, matched as a substring, case-insensitive. */
	static byLabel(scope: LuHarnessScope, label: LuHarnessText): LuTextareaInputHarness {
		return new LuTextareaInputHarness(locateByLabel(scope, HOST_SELECTOR, label));
	}

	/** Finds a textarea by a `data-testid` carried by the `lu-textarea-input` element itself. */
	static byTestId(scope: LuHarnessScope, testId: string): LuTextareaInputHarness {
		return new LuTextareaInputHarness(locateByTestId(scope, HOST_SELECTOR, testId));
	}

	/** Wraps a textarea that was located by other means. */
	static from(host: Locator): LuTextareaInputHarness {
		return new LuTextareaInputHarness(host);
	}

	/** The textarea itself. The copy an `autoResize` textarea sizes itself on is hidden from screen readers, so never matched. */
	protected override control(): Locator {
		return this.host.getByRole('textbox');
	}
}
