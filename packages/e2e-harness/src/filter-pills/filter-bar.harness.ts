import type { Locator } from '@playwright/test';
import { LuHarness } from '../core/harness.ts';
import type { LuHarnessScope, LuHarnessText } from '../core/scope.ts';
import { locateByTestId } from '../select/locate.ts';
import { LuCheckboxFilterPillHarness } from './checkbox-filter-pill.harness.ts';
import { LuFilterPillHarness } from './filter-pill.harness.ts';
import { normalizeText, PILL_HOST_SELECTOR, PILL_LABEL_SELECTOR, stripColon } from './locate.ts';

/** The root of a bar, which has no role nor name of its own. */
const HOST_SELECTOR = 'lu-filter-bar';

/**
 * The pill the bar offers its optional filters through. It is an icon-only pill, with no label
 * part, whose accessible name is a translated text: its trigger's class is what tells it apart, and
 * the bar renders it before the pills it is given, hence the first one. A pill given with `iconOnly`
 * looks the same, and nothing tells the two apart: in a bar holding no optional filter, such a pill
 * would be taken for the add-filter pill.
 */
const ADD_FILTER_PILL_SELECTOR = `${PILL_HOST_SELECTOR}:has(> button.filterPill.mod-button) >> nth=0`;

/**
 * Every displayed pill, the add-filter pill and the icon-only ones included: a hidden optional pill
 * keeps its host element but renders nothing in it, not even its trigger.
 */
const DISPLAYED_PILL_SELECTOR = `${PILL_HOST_SELECTOR}:has(button)`;

/**
 * The label part of each displayed pill. A hidden optional pill renders nothing at all, and the
 * add-filter pill has no label part: what is left are the filters the user sees.
 */
const DISPLAYED_PILL_LABEL_SELECTOR = `${PILL_HOST_SELECTOR} ${PILL_LABEL_SELECTOR}`;

/**
 * The live region the bar announces its results count in. The visible copy of the count is
 * `aria-hidden`. Only the bar's own region, a child of its root, is read: a region in the content
 * projected into the bar is not the bar's.
 */
const RESULTS_COUNT_SELECTOR = ':scope > [role="status"]';

/**
 * A `lu-filter-bar`: a row of filter pills, some of them optional, added and removed through the
 * add-filter pill the bar offers, and the count of the results they match.
 *
 * Labels may repeat in a bar, between a pill always displayed and an optional one, and a label is
 * matched as a substring: `pill(label)` fails loudly when it reaches several pills. Tell them
 * apart with a `RegExp` (`/^Départements/`) or reach them with `LuFilterPillHarness.byTestId`.
 */
export class LuFilterBarHarness extends LuHarness {
	protected constructor(host: Locator) {
		super(host);
	}

	/**
	 * The filter bar of a page or of a subtree, which usually holds only one. There is no `byLabel`:
	 * a bar has no label. Finding it fails loudly when the scope holds several.
	 */
	static on(scope: LuHarnessScope): LuFilterBarHarness {
		return new LuFilterBarHarness(scope.locator(HOST_SELECTOR));
	}

	/** Finds a filter bar by a `data-testid` carried by the `lu-filter-bar` element itself. */
	static byTestId(scope: LuHarnessScope, testId: string): LuFilterBarHarness {
		return new LuFilterBarHarness(locateByTestId(scope, HOST_SELECTOR, testId));
	}

	/** Wraps a filter bar that was located by other means. */
	static from(host: Locator): LuFilterBarHarness {
		return new LuFilterBarHarness(host);
	}

	/**
	 * One pill of the bar wrapping a select or a date input, by the label it displays: see
	 * `LuFilterPillHarness.byLabel`. An icon-only pill is not found this way.
	 */
	pill(label: LuHarnessText): LuFilterPillHarness {
		return LuFilterPillHarness.byLabel(this.host, label);
	}

	/** One checkbox pill of the bar, by its label: see `LuCheckboxFilterPillHarness.byLabel`. */
	checkboxPill(label: LuHarnessText): LuCheckboxFilterPillHarness {
		return LuCheckboxFilterPillHarness.byLabel(this.host, label);
	}

	/**
	 * The label of every pill displayed, in display order, without their colons. Hidden optional
	 * pills are left out, and so is every icon-only pill, which displays no label: the add-filter
	 * pill, which is not a filter, as well as a pill rendered with `iconOnly`, which `pill(label)`
	 * does not find either.
	 *
	 * A multi select pill holding several values displays a count in place of its label, and that is
	 * what is listed for it.
	 */
	async pillLabels(): Promise<string[]> {
		const labels = await this.#displayedPillLabels().allInnerTexts();
		return labels.map(stripColon);
	}

	/** Whether the bar offers its add-filter pill, which it does only when it holds optional pills. */
	async canAddFilter(): Promise<boolean> {
		return (await this.host.locator(ADD_FILTER_PILL_SELECTOR).count()) > 0;
	}

	/**
	 * The label of every optional filter, displayed or not, in the order the add-filter pill lists
	 * them: ungrouped ones first, then each group in the order of its first pill. Opens that pill,
	 * then closes it again.
	 */
	async optionalFilterLabels(): Promise<string[]> {
		const addFilter = this.#addFilterPill();
		const labels = await (await addFilter.multiSelect()).panel().optionLabels();
		await addFilter.close();
		return labels;
	}

	/**
	 * Displays an optional filter, by its label as the add-filter pill lists it, matched on its
	 * whole text, and waits for its pill to be displayed. Does nothing if it is already displayed.
	 */
	async addFilter(label: LuHarnessText): Promise<void> {
		await this.#setFilterDisplayed(label, true);
	}

	/**
	 * Hides an optional filter, by its label as the add-filter pill lists it, and waits for its pill
	 * to be gone. The bar empties it on the way, back to its default value if it has one. Does
	 * nothing if it is not displayed.
	 */
	async removeFilter(label: LuHarnessText): Promise<void> {
		await this.#setFilterDisplayed(label, false);
	}

	/** The results count the bar announces, `Aucun résultat` included, `null` when it shows none. */
	async resultsCountLabel(): Promise<string | null> {
		const label = normalizeText((await this.host.locator(RESULTS_COUNT_SELECTOR).textContent()) ?? '');
		return label.length > 0 ? label : null;
	}

	#addFilterPill(): LuFilterPillHarness {
		return LuFilterPillHarness.from(this.host.locator(ADD_FILTER_PILL_SELECTOR));
	}

	#displayedPills(): Locator {
		return this.host.locator(DISPLAYED_PILL_SELECTOR);
	}

	#displayedPillLabels(): Locator {
		return this.host.locator(DISPLAYED_PILL_LABEL_SELECTOR);
	}

	/**
	 * Toggles an optional filter in the add-filter pill's list, then waits for one pill more or less
	 * to be displayed. The count of pills is what is waited on, not a label: a required pill may
	 * carry the same one, and an icon-only pill displays none.
	 */
	async #setFilterDisplayed(label: LuHarnessText, displayed: boolean): Promise<void> {
		const addFilter = this.#addFilterPill();
		const option = (await addFilter.multiSelect()).panel().option(label);
		if ((await option.isSelected()) === displayed) {
			await addFilter.close();
			return;
		}
		const before = await this.#displayedPills().count();
		await option.click();
		await addFilter.close();
		if (displayed) {
			await this.#displayedPills().nth(before).waitFor();
		} else {
			await this.#displayedPills()
				.nth(before - 1)
				.waitFor({ state: 'detached' });
		}
	}
}
