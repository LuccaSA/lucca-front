# @lucca-front/e2e-harness

Playwright harnesses for Lucca Front components.

A harness wraps one component instance and exposes what a test actually means — `selectOption`,
`selectedLabel`, `isDisabled` — instead of the markup it happens to be made of today. Products stop
writing CSS selectors against our internals, and we stop breaking their tests whenever a class name
or a DOM structure changes.

```ts
// Before: coupled to our DOM, broken by any refactor of the select.
await page.click('lu-simple-select .simpleSelect-field');
await page.click('.cdk-overlay-pane [role="option"]:has-text("Lucca Paris")');
await expect(page.locator('.simpleSelect-field-value')).toHaveText('Lucca Paris');

// After: coupled to the behaviour, which is what the test was about.
const establishment = LuSimpleSelectHarness.byLabel(page, 'Établissement');
await establishment.selectOption('Lucca Paris');
await expect.poll(() => establishment.selectedLabel()).toBe('Lucca Paris');
```

This is an MVP: it covers the two selects, the two date inputs, the text inputs, the filter pills,
the dialog, the data table and the toasts, and nothing else yet. [What is not covered](#what-the-mvp-does-not-cover)
says what is missing and how to ask for it.

---

## Install

```bash
npm install --save-dev @lucca-front/e2e-harness
```

`@playwright/test` is a peer dependency, and is the only one. Nothing of `@lucca-front/ng` is
imported at runtime: a harness drives a rendered page, so it works the same against a dev server,
a preview deployment or a production build.

The package ships both ESM and CommonJS, with types for each, so either Playwright setup works
without a transpilation step of its own.

It declares its entrypoints through `exports`, which TypeScript only reads from `node16`,
`nodenext` or `bundler`. On the legacy `"moduleResolution": "node"` the imports resolve at runtime
but not at type-check time, and `tsc` reports `Cannot find module '@lucca-front/e2e-harness'`:

```jsonc
{
  "compilerOptions": {
    "module": "nodenext",
    "moduleResolution": "nodenext", // or "bundler"
  },
}
```

### Which version

Pin the harness on the same major as `@lucca-front/ng`: the versions are released together and a
harness only knows the components of its own version.

```jsonc
{
  "devDependencies": {
    "@lucca-front/e2e-harness": "~22.1.0", // same major as @lucca-front/ng
    "@lucca-front/ng": "~22.1.0",
  },
}
```

Upgrading Lucca Front without upgrading the harness is the case that breaks: the components move,
the harness does not follow, and the tests fail on the markup the harness still expects.

## A first test

```ts
import { expect, test } from '@playwright/test';
import { LuSimpleSelectHarness } from '@lucca-front/e2e-harness/simple-select';

test('picks an establishment', async ({ page }) => {
  await page.goto('/employees/new');

  const establishment = LuSimpleSelectHarness.byLabel(page, 'Établissement');

  await establishment.search('Par');
  await establishment.selectOption('Lucca Paris');

  await expect.poll(() => establishment.selectedLabel()).toBe('Lucca Paris');
});
```

Each harness has its own entrypoint, so a test only pulls in what it drives:

```ts
import { LuDataTableHarness } from '@lucca-front/e2e-harness/data-table';
import { LuDateInputHarness } from '@lucca-front/e2e-harness/date-input';
import { LuDateRangeInputHarness } from '@lucca-front/e2e-harness/date-range-input';
import { LuDialogHarness } from '@lucca-front/e2e-harness/dialog';
import { LuFilterBarHarness, LuFilterPillHarness } from '@lucca-front/e2e-harness/filter-pills';
import { LuMultiSelectHarness } from '@lucca-front/e2e-harness/multi-select';
import { LuSimpleSelectHarness } from '@lucca-front/e2e-harness/simple-select';
import { LuTextInputHarness } from '@lucca-front/e2e-harness/text-input';
import { LuTextareaInputHarness } from '@lucca-front/e2e-harness/textarea-input';
import { LuToastsHarness } from '@lucca-front/e2e-harness/toast';

// Or everything at once, including the shared types:
import { LuHarnessScope, LuMultiSelectHarness, LuSimpleSelectHarness } from '@lucca-front/e2e-harness';
```

## Finding a component

A harness is found the same three ways:

| Factory                   | Anchors on                                              |
| ------------------------- | ------------------------------------------------------- |
| `byLabel(scope, label)`   | the label of the form field wrapping the component      |
| `byTestId(scope, testId)` | a `data-testid` carried by the component element itself |
| `from(locator)`           | a locator you built yourself                            |

A few components have no label to be found by, and their reference below says how they are
found instead:

- a dialog, by its title (`byTitle`) or as the one on top of the stack (`topmost`);
- the toasts and a filter bar, with `on(scope)`, since a page or a section holds only one;
- a data table, which cannot be given an accessible name today, with `byTestId` or `from`.

`scope` is a `Page` to search the whole document, or a `Locator` to search inside a dialog, a form
section or a table row:

```ts
const dialog = page.getByRole('dialog');
const country = LuSimpleSelectHarness.byLabel(dialog, 'Pays');

const row = page.getByRole('row').filter({ hasText: 'Lucca Paris' });
const owner = LuSimpleSelectHarness.byTestId(row, 'owner-select');
```

The label of a form field is matched the way `getByLabel` does — case-insensitive, as a substring —
because several Lucca selects fold their current value into the accessible name of their control.

Options and values are matched on their whole text, case-sensitive, surrounding whitespace ignored —
the way `exact: true` does: `option('Paris')` never reaches `Paris Nord`. A `RegExp` is accepted
anywhere a label is, and is tested as it is: `option(/^Paris/)` reaches both.

`byTestId` wants the `data-testid` on the component element itself (`<lu-simple-select data-testid="…">`);
it fails loudly when the attribute sits on a wrapper, which is what `from()` is for.

## Harness reference

### Both selects

| Member                     | What it does                                                    |
| -------------------------- | --------------------------------------------------------------- |
| `open()` / `close()`       | drives the panel, doing nothing when already in that state      |
| `isOpen()`                 | whether the panel is open                                       |
| `isDisabled()`             | whether the select refuses interaction                          |
| `isSearchable()`           | whether typing in the select filters its options                |
| `search(clue)`             | opens the panel and types a clue                                |
| `clear()` / `canClear()`   | empties it through its clear button, and whether one is offered |
| `panel()`                  | the panel harness, see below                                    |
| `highlightedOptionLabel()` | the option the keyboard is on — what `Enter` would pick         |
| `addOption(clue?)`         | makes an option out of the search and takes it                  |
| `canAddOption()`           | whether the panel offers that row                               |
| `locator`                  | the escape hatch, see below                                     |

### `LuSimpleSelectHarness` — `lu-simple-select`

One value, picked out of a panel that closes on selection.

| Member                | What it does                                     |
| --------------------- | ------------------------------------------------ |
| `selectOption(label)` | picks an option, waiting for the panel to close  |
| `selectedLabel()`     | the text of the current value, `null` when empty |
| `hasValue()`          | whether the select holds a value                 |

### `LuMultiSelectHarness` — `lu-multi-select`

Several values at once, read as a list and toggled one by one — the panel stays open, as it does
for a user picking values in a row.

| Member                  | What it does                                                       |
| ----------------------- | ------------------------------------------------------------------ |
| `selectOption(label)`   | adds a value, doing nothing when it is already held                |
| `deselectOption(label)` | drops a value through the panel, doing nothing when it is not held |
| `toggleOption(label)`   | flips a value, whichever state it is in                            |
| `setValue(labels)`      | sets the value to exactly these options, in one call               |
| `removeValue(label)`    | drops a value through its chip's own button, no panel needed       |
| `selectedLabels()`      | the text of every displayed value, in display order                |
| `hiddenValuesCount()`   | how many values are held beyond the ones displayed                 |
| `hasValue()`            | whether the select holds at least one value                        |
| `selectAll()`           | takes every option, whichever state the selection starts in        |
| `selectAllState()`      | `'none' \| 'some' \| 'all'`, or `null` without a select-all row    |

```ts
const legumes = LuMultiSelectHarness.byLabel(page, 'Légumes');

await legumes.selectOption('Carotte');
await legumes.selectOption('Betterave');
await legumes.deselectOption('Carotte');
await legumes.removeValue('Betterave');

await expect.poll(() => legumes.selectedLabels()).toEqual([]);
```

`setValue` drops whatever the select holds and the value does not ask for, then takes what is
missing. It reads what is held off the panel, not off the chips, so it is right on a select given a
`maxValuesShown` that displays only part of its value. The resulting order is the select's own: an
option already held keeps its place.

```ts
await legumes.setValue(['Carotte', 'Betterave']);
await legumes.setValue([]); // empties it
```

It empties a search left in the select first, and throws when the select holds a value whose option
the panel does not show, as in a page of a paginated select not loaded yet: load it first with
`panel().scrollToEnd()`, or empty the select with `clear()`.

### `LuSelectPanelHarness` — `select.panel()`

Only meaningful while that select's panel is open: the panel lives in a CDK overlay shared by the
whole page, and opening a select closes any other one, so there is at most one at a time.

| Member                              | What it does                                                 |
| ----------------------------------- | ------------------------------------------------------------ |
| `option(label)`                     | one option, by its own text                                  |
| `options()`                         | every option currently rendered, in display order            |
| `optionLabels()`                    | the text of each of them                                     |
| `rootOptions()`                     | a tree panel's top level, each node holding its own children |
| `isLoading()`                       | whether the panel is showing skeletons                       |
| `isEmpty()`                         | whether the panel is showing its empty state                 |
| `isTree()`                          | whether the panel nests its options                          |
| `statusMessage()`                   | the message shown in place of the options, `null` otherwise  |
| `scrollToEnd()`                     | asks a paginated select for its next page                    |
| `waitForOpen()` / `waitForClosed()` | waits on the panel, which `open()`/`close()` already do      |

### `LuSelectOptionHarness` — `panel.option(label)`

| Member                 | What it does                                           |
| ---------------------- | ------------------------------------------------------ |
| `label()`              | the option's own text, without its children's          |
| `isSelected()`         | whether it is part of the current value                |
| `isDisabled()`         | whether it refuses selection                           |
| `isIndeterminate()`    | whether it is partially selected                       |
| `hasChildren()`        | whether it is a tree node holding other options        |
| `children()`           | the options nested one level under it                  |
| `click()`              | toggles it — prefer the select's own `selectOption`    |
| `selectOnlyParent()`   | selects this tree node alone, leaving its children out |
| `selectOnlyChildren()` | selects its subtree but not the node itself            |
| `waitFor()`            | waits for it to be rendered, for a paginated panel     |

Every state is read from the ARIA contract of the option, which is also what a screen reader goes
through: a harness that stops seeing an option's state is usually reporting a real accessibility
regression.

### `LuDateInputHarness` — `lu-date-input`

One day, typed in the field or picked from the calendar it opens. Both ways are offered, because
they test different things:

```ts
const birthday = LuDateInputHarness.byLabel(page, 'Date de naissance');

// Through the calendar, as a user clicking it: works whatever the locale.
await birthday.selectDate('1990-07-14'); // or new Date(1990, 6, 14)

// Through the field, as a user typing it: in the format the input displays.
await birthday.typeDate('14/07/1990');

await expect.poll(() => birthday.value()).toBe('14/07/1990');
```

| Member                   | What it does                                                       |
| ------------------------ | ------------------------------------------------------------------ |
| `selectDate(date)`       | picks a day in the calendar, waiting for it to close               |
| `typeDate(text)`         | types a date in the field, then leaves it                          |
| `value()`                | the text the field displays, `null` when empty                     |
| `hasValue()`             | whether the field displays anything                                |
| `isDateDisabled(date)`   | whether the calendar refuses a day, through `min`, `max` or a cell |
| `open()` / `close()`     | drives the calendar, doing nothing when already in that state      |
| `isOpen()`               | whether the calendar is open                                       |
| `isDisabled()`           | whether the input refuses interaction                              |
| `clear()` / `canClear()` | empties it through its clear button, and whether one is offered    |
| `calendar()`             | opens the calendar and returns its harness, see below              |

A day is a `Date`, read in the zone it was built in — `new Date(2026, 11, 25)` is Christmas wherever
the test runs — or an ISO day, `'2026-12-25'`, read as written. Its time is ignored.

The value is read as the text the field displays, not as a `Date`: turning that text back into a
date needs the format of your application's locale, which the test has no business knowing better
than the input. A `humanized` input displays `Aujourd’hui` rather than digits while it is not
focused, and that is what `value()` reads. `typeDate` takes its text as it is, an unreadable one
included, which is how the input's validation is tested.

Only the `day` mode is covered: an input given `mode="week"`, `"month"` or `"year"` is not.

### `LuDateRangeInputHarness` — `lu-date-range-input`

A period, from a start day to an end day: typed in its two fields, picked from its calendars, or
taken from one of its shortcuts.

```ts
const leave = LuDateRangeInputHarness.byLabel(page, 'Période');

await leave.selectRange('2026-07-14', '2026-08-02'); // through the calendars, whatever the locale
await leave.typeRange('14/07/2026', '02/08/2026'); // through the fields, in the format they display
await leave.selectShortcut('Last month');

await expect.poll(() => leave.startValue()).toBe('01/11/2026');
```

| Member                    | What it does                                                      |
| ------------------------- | ----------------------------------------------------------------- |
| `selectRange(start, end)` | picks both days in the calendars, waiting for them to close       |
| `typeRange(start, end)`   | types both dates in their fields, then leaves them                |
| `startValue()`            | the text the start field displays, `null` when empty              |
| `endValue()`              | the text the end field displays, `null` when empty                |
| `hasValue()`              | whether either field displays anything                            |
| `shortcutLabels()`        | the label of every shortcut offered, in display order             |
| `selectShortcut(label)`   | takes a shortcut by its label, waiting for the calendars to close |
| `isDateDisabled(date)`    | whether the calendar refuses a day                                |
| `open()` / `close()`      | drives the calendars, doing nothing when already in that state    |
| `isOpen()`                | whether the calendars are open                                    |
| `isDisabled()`            | whether the input refuses interaction                             |
| `clear()` / `canClear()`  | empties both dates, and whether a clear button is offered         |
| `calendar()`              | opens the calendars and returns the harness of the first one      |

`byLabel` finds the input through the group its two fields form, which the form field's label
names. A period can be open on one side, so each bound is read on its own. Only the `day` mode is
covered, as for the date input.

### `LuCalendarHarness` — `dateInput.calendar()`

| Member                 | What it does                                                    |
| ---------------------- | --------------------------------------------------------------- |
| `pickDate(date)`       | turns the calendar to the day's month and clicks it             |
| `isDateDisabled(date)` | whether it refuses the day, or the whole month or year          |
| `isDateSelected(date)` | whether the day is part of what it holds: the date, or a period |

Each of them turns the calendar to the day's month, and `pickDate` throws on a refused day rather
than clicking a cell that does nothing.

A calendar cell only exposes its number — `5`, not `5 December 2026` — and the month shown is only
named in the language of the application. A day is therefore reached by position, as a user does,
and nothing in it depends on that language:

- a calendar that lets its view change zooms out to the years, takes the year by its number, the
  month by its place in the year, then the day by its number among that month's days;
- a range input's calendars don't, so they are paged month by month. The year is read in the
  heading, where it is written in digits, and the month is told by the first February met — the only
  month shorter than 30 days — or by the year changing on the way. A day far from the month shown
  costs a click per month.

### `LuTextInputHarness` — `lu-text-input`

One line of free text — or an email, a URL, a password — typed in a form field. The value is set
in one go or typed key by key, because they test different things:

```ts
import { LuTextInputHarness } from '@lucca-front/e2e-harness/text-input';

const email = LuTextInputHarness.byLabel(page, 'Courriel');

// In one go, then leaving the field, as a user typing it and moving on: the field gets validated.
await email.setValue('jane@example.com');

// Key by key at the end of the value, staying in the field: for a mask or a live handler.
await iban.type('FR7630006000011234567890189');

await expect.poll(() => email.value()).toBe('jane@example.com');
await expect.poll(() => email.isInvalid()).toBe(false);
```

| Member                              | What it does                                                           |
| ----------------------------------- | ---------------------------------------------------------------------- |
| `setValue(text)`                    | replaces the value, then leaves the field                              |
| `type(text)`                        | types at the very end of the value, key by key, and stays in the field |
| `blur()`                            | visits the field and leaves it, which marks it touched                 |
| `value()`                           | the text the field holds, as is, `null` when empty                     |
| `hasValue()`                        | whether the field holds any text                                       |
| `message()`                         | the inline message the field is described with, `null` without one     |
| `isInvalid()`                       | whether the form field reports it invalid                              |
| `isRequired()`                      | whether the form field reports it required                             |
| `isDisabled()`                      | whether the field refuses interaction                                  |
| `clear()` / `canClear()`            | empties it through its clear button, and whether one is offered        |
| `canTogglePasswordVisibility()`     | whether the input offers to show the value it hides                    |
| `isPasswordVisible()`               | whether a password input displays its value in clear                   |
| `showPassword()` / `hidePassword()` | drives that toggle, doing nothing when already in that state           |
| `prefix()` / `suffix()`             | the addons around the value, as announced, `null` without one          |

The value is read as it is, neither trimmed nor reformatted: spaces are part of what the user
typed, a masked input reads as it displays (`FR76 3000 …`). `setValue` and `type` throw on a
disabled field rather than waiting on it.

The form field state is read off the control's ARIA, which is what a screen reader announces:
`message()` follows `aria-describedby`, so it reads the helper text, or the error message the
application gives the field while it is invalid. The form field updates both after the next render,
so read `message()` and `isInvalid()` through `expect.poll`. A field only becomes invalid once it
has been left: `setValue` leaves it, `type` does not, and `blur()` does it explicitly.

`prefix()` and `suffix()` return the text announced, `dollars` rather than the `$` displayed, which
can also be an icon. A password input has no ARIA role, yet is found by `byLabel` and filled the
same way.

`clear()` resets the control, which also forgets that it was touched: a required field emptied
this way is reported invalid once it is left, through `blur()`.

A field in presentation mode renders its value as read-only text, with no control and no label: it
is not found by `byLabel`.

### `LuTextareaInputHarness` — `lu-textarea-input`

Free text over several lines. It reads and types like a text input, line breaks included, and has
nothing around its control: `setValue`, `type`, `blur`, `value`, `hasValue`, `message`,
`isInvalid`, `isRequired` and `isDisabled`, with the same meaning as above.

```ts
import { LuTextareaInputHarness } from '@lucca-front/e2e-harness/textarea-input';

const comment = LuTextareaInputHarness.byLabel(page, 'Commentaire');

await comment.setValue('Première ligne\nDeuxième ligne');
await comment.type('\nTroisième'); // at the very end, not at the end of the first line

await expect.poll(() => comment.value()).toBe('Première ligne\nDeuxième ligne\nTroisième');
```

`lu-number-input` is not covered: its value is a number, its control a spinbutton, and it will get
a harness of its own.

### `LuFilterPillHarness` — `lu-filter-pill`

A filter pill wrapping a select, a multi select, a date input or a date range input: a trigger
showing the filter's label and value, a popover where the wrapped input is driven, and a clear
button.

```ts
import { LuFilterPillHarness } from '@lucca-front/e2e-harness/filter-pills';

const establishment = LuFilterPillHarness.byLabel(page, 'Établissement');
await (await establishment.simpleSelect()).selectOption('Lucca Paris');
await expect.poll(() => establishment.value()).toBe('Lucca Paris');

const start = LuFilterPillHarness.byLabel(page, 'Date de début');
await start.selectDate('2026-12-25');
await expect.poll(() => start.value()).toBe('25/12/2026');

await start.clear(); // back to empty, or to its default value
```

| Member                    | What it does                                                               |
| ------------------------- | -------------------------------------------------------------------------- |
| `label()`                 | the label it displays, without its colon                                   |
| `value()`                 | the text it displays for its value, `null` when empty                      |
| `hasValue()`              | whether it holds a value, a default one included                           |
| `isDefault()`             | whether it holds its default value, shown neutral and not clearable        |
| `isDisabled()`            | whether it refuses interaction                                             |
| `open()` / `close()`      | drives the popover, doing nothing when already in that state               |
| `isOpen()`                | whether the popover is open                                                |
| `clear()` / `canClear()`  | empties it through its clear button, and whether one is offered            |
| `simpleSelect()`          | opens it and returns the harness of the simple select it wraps             |
| `multiSelect()`           | opens it and returns the harness of the multi select it wraps              |
| `calendar()`              | opens it and returns the calendar of the date or date range input it wraps |
| `selectDate(date)`        | picks a day in a date pill, waiting for the pill to close                  |
| `selectRange(start, end)` | picks a period in a date range pill, waiting for the pill to close         |

The label is matched as a case-insensitive substring of the label the pill displays, with its
colon once the pill is filled (`Établissement :`). The value and the placeholder, which the
trigger's accessible name also holds, never take part, so a pill whose value contains another
pill's label never matches it. A `RegExp` is tested as it is on that displayed label:
`/^Date de début/` tells a pill apart from another whose label contains it.

A multi select pill holding several values displays their count (`2 légumes`) in place of its
label: `label()` and `value()` both read that count, and `multiSelect().selectedLabels()` reads
the values themselves. `byLabel` stops finding such a pill as soon as a second value is picked,
in the middle of a test as well: give it a `data-testid` and use `byTestId`.

An icon-only pill (`iconOnly`) displays no label and no value. `byLabel` never finds it, and the
bar's `pillLabels()` does not list it. Reach it with `byTestId` or `from`: `open()`, `close()`,
`simpleSelect()` and `multiSelect()` work on it, and `label()`, `value()`, `hasValue()` and
`isDefault()` throw at once.

The harnesses that `simpleSelect()` and `multiSelect()` return are only valid while the pill is
open. Picking an option in a simple select closes the whole pill, so read the result on the pill
and call `simpleSelect()` again for another pick. A select's own clear button is not rendered in a
pill: clear the pill instead. Calling the method of a control the pill does not wrap throws at
once: `multiSelect()` on a simple select pill, `selectDate()` on a date range pill, `selectRange()`
on a date pill.

In a pill, the date inputs show their calendar right in the popover, and their fields never open
a calendar of their own. So `LuDateInputHarness` and `LuDateRangeInputHarness` do not apply: pick
dates with `selectDate`, `selectRange` or `calendar()`. Typing a date in a pill is not covered
yet.

### `LuCheckboxFilterPillHarness` — `lu-filter-pill` wrapping a checkbox

A toggle button showing the filter's label, with no popover, no value and no clear button.

| Member                  | What it does                                       |
| ----------------------- | -------------------------------------------------- |
| `label()`               | the label it displays                              |
| `isChecked()`           | whether it is checked                              |
| `toggle()`              | flips it, waiting for it to announce its new state |
| `check()` / `uncheck()` | sets it, doing nothing when already in that state  |

### `LuFilterBarHarness` — `lu-filter-bar`

A row of filter pills, some of them optional, which are added and removed through the bar's
add-filter pill, and the count of the results the filters match.

```ts
import { LuFilterBarHarness } from '@lucca-front/e2e-harness/filter-pills';

const bar = LuFilterBarHarness.on(page);

await bar.addFilter('Période');
await bar.pill('Période').selectRange('2026-12-07', '2026-12-18');
await bar.checkboxPill('Inclure les collaborateurs partis').check();

await expect.poll(() => bar.resultsCountLabel()).toBe('24 résultats');
```

| Member                   | What it does                                                       |
| ------------------------ | ------------------------------------------------------------------ |
| `pill(label)`            | one pill of the bar, see `LuFilterPillHarness`                     |
| `checkboxPill(label)`    | one checkbox pill of the bar, see `LuCheckboxFilterPillHarness`    |
| `pillLabels()`           | the label of every pill displayed, in display order                |
| `canAddFilter()`         | whether the bar offers its add-filter pill                         |
| `optionalFilterLabels()` | every optional filter, in the order the add-filter pill lists them |
| `addFilter(label)`       | displays an optional filter, doing nothing when it already is      |
| `removeFilter(label)`    | hides an optional filter, which empties it                         |
| `resultsCountLabel()`    | the results count the bar announces, `null` when it shows none     |

A bar has no label, so it is found with `on(scope)` (the one bar of a page or a subtree), with
`byTestId` or with `from`. `pillLabels()` leaves out hidden optional pills and icon-only pills,
including the add-filter pill. Optional filters are matched on their whole text, like options.
Grouped ones are listed flat, after the ungrouped ones.

Labels may repeat in a bar, between a pill that is always displayed and an optional one, and a
pill label is matched as a substring, so `pill(label)` fails loudly when it reaches several pills.
Tell them apart with a `RegExp` (`/^Départements/`) or reach them with `byTestId`. In a bar that
holds no optional filter, an `iconOnly` pill of your own is taken for the add-filter pill by
`canAddFilter()`.

The bar has no reset button, so the harness has no reset either: clear the pills one by one.

### `LuDialogHarness` — `lu-dialog`

A dialog opened through `LuDialogService` or `luDialogOpen`, in any of its modes: dialog, drawer,
drawer from the bottom, sheet. Opening it is the product's business — a click on its own trigger —
so the harness is found once the dialog is there:

```ts
await page.getByRole('button', { name: 'Edit address' }).click();

const dialog = LuDialogHarness.byTitle(page, 'Edit address');
await dialog.waitForOpen();

const city = LuSimpleSelectHarness.byLabel(dialog.scope, 'City');
await city.selectOption('Lyon');

await dialog.clickFooterAction('Save');
await dialog.waitForClosed();
```

A dialog renders at the end of the document and hides the rest of the page from assistive
technologies while it is open, so its factories take the `Page`, and none of them is `byLabel`:

| Factory                     | Finds                                                               |
| --------------------------- | ------------------------------------------------------------------- |
| `byTitle(page, title)`      | the dialog with that accessible name, whenever it is open           |
| `topmost(page, { above? })` | waits for a dialog, and pins the one on top of the stack            |
| `all(page)`                 | every open dialog, bottom to top, each pinned                       |
| `from(locator)`             | the dialog that is, or holds, a locator: `page.getByTestId('edit')` |

| Member                                 | What it does                                                               |
| -------------------------------------- | -------------------------------------------------------------------------- |
| `scope`                                | the dialog, to hand to another harness's factory or to `getBy*`            |
| `title()`                              | its accessible name, `null` when it has none or is closed                  |
| `contentText()`                        | the text of its content, only the visible tab's with tabs                  |
| `footerActionLabels()`                 | the label of every footer button and link, in display order                |
| `clickFooterAction(label)`             | clicks one by its whole label, waiting for nothing                         |
| `dismiss({ via? })`                    | waits for it, cancels it through its close button or Escape, waits it gone |
| `tryDismiss({ via?, settleTimeout? })` | the same gesture, then whether the dialog closed                           |
| `isOpen()` / `isTopmost()`             | whether it is open, and whether no dialog is stacked above it              |
| `isAlert()`                            | whether it was opened as an alert, without close button nor Escape         |
| `hasCloseButton()`                     | whether its header offers the close button                                 |
| `waitForOpen()` / `waitForClosed()`    | waits on the dialog, after the product's own trigger or action             |

The title is matched on its whole text, like an option: stacked titles often contain one another,
and `byTitle(page, 'Edit')` never reaches `Edit address`. Footer actions are matched the same way:
`clickFooterAction('Cancel')` never clicks `Cancel with confirmation`. A dialog whose header holds no
`<h1>` has no name: reach it through `topmost()`. The readers do not wait: `title()` gives `null` and
`isAlert()` gives `false` on a dialog that is closed, or not open yet.

`dismiss` and `tryDismiss` cancel the dialog, as `luDialogDismiss` does, so `canClose` and
`canDismiss` apply to both; closing with a result, as `luDialogClose` does, is a footer action, and
no guard applies to it. Both wait for the dialog to be open first, so they can follow the trigger's
click directly. They throw rather than reach a dialog another one covers: through the close button,
when a modal dialog is above it, since its backdrop covers the button; through Escape, when any
dialog is above it, since Escape only ever reaches the topmost. Escape is also refused by an alert
and by a dialog opened with `canCloseWithBackdrop: false`, and a select panel or a calendar open
inside the dialog takes it first.

```ts
// A guard answering synchronously settles inside the gesture.
expect(await dialog.tryDismiss()).toBe(false);

// A guard opening a confirmation: tryDismiss() reports false at once, and the confirmation is above.
expect(await dialog.tryDismiss()).toBe(false);
const confirmation = await LuDialogHarness.topmost(page, { above: dialog });
```

`tryDismiss` returns `true` as soon as the dialog is gone, `false` as soon as a dialog opens above
it, and otherwise `false` once `settleTimeout` (1000 ms) has passed: it means "still open", not a
proven refusal. Without `above`, `topmost()` returns at once when a dialog is already open — the one
already there, if the new one opens after a request: pass the one below as `above`, or use
`byTitle`. `topmost()` and `all()` pin each dialog on the id CDK gives it, so a harness stays on its
dialog once another opens above it or once it closes.

Not covered yet: the backdrop click, the display mode and size, the header subtitle and action, the
disabled state of a footer action, and routed dialogs' history.

### `LuDataTableHarness` — `lu-data-table`

A table read as text, row by row, keyed by its column headers. A row found by its text is also the
scope for whatever else it holds: a field, an action button, a select.

```ts
const table = LuDataTableHarness.byTestId(page, 'employees');

await expect.poll(() => table.columnHeaders()).toEqual(['Name', 'Status']);
await expect
  .poll(() => table.records())
  .toEqual([
    { Name: 'Alice', Status: 'Active' },
    { Name: 'Bob', Status: 'Archived' },
  ]);

const bob = await table.findRow('Bob', 'Name');
await bob.select();
await bob.locator.getByRole('button', { name: 'Edit' }).click();

await table.sortBy('Name', 'descending');
await expect.poll(() => table.columnValues('Name')).toEqual(['Bob', 'Alice']);
```

| Member                                         | What it does                                                                              |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `columnHeaders()`                              | the header texts of the data columns, without the drag and selection columns              |
| `rowCount()`                                   | the body rows the user sees: no head, foot, group heading, collapsed or nested-table rows |
| `row(index)` / `rows()`                        | one body row by position, or every one                                                    |
| `findRow(text, column?, { timeout }?)`         | waits for the one row holding a cell with exactly that text, in any column or in one      |
| `hasRow(text, column?)`                        | whether such a row is there now                                                           |
| `records()`                                    | every body row as `{ [header]: text }`                                                    |
| `columnValues(column)`                         | one column's text in every body row                                                       |
| `footRowCount()` / `footRow(index)`            | the rows of the foot, read with the same columns                                          |
| `isEmpty()`                                    | whether the table shows its empty state                                                   |
| `isSortable(column)` / `sortDirection(column)` | whether a column sorts, and its `aria-sort`                                               |
| `sortBy(column, direction, { timeout }?)`      | clicks the header until it announces `'ascending'`, `'descending'` or `'none'`            |
| `selectAllState()`                             | `'none'`, `'some'` or `'all'` from the head checkbox, `null` without one                  |
| `selectAll()` / `deselectAll()`                | checks or unchecks the head checkbox                                                      |

A row, `LuDataTableRowHarness`, reads `values()`, `read()` and `cell(column)`. It reports
`isSelectable()`, `isSelected()` and `isSelectionDisabled()`, and drives `select()` / `deselect()`.
Its `locator` is the row, to hand to another harness as a scope:
`LuSimpleSelectHarness.byLabel(row.locator, 'Owner')`.

A column is its whole header text, a `RegExp`, or its zero-based index among the data columns. Use
the index for a column whose header is empty or shared with another one, or in a table with no head
row. A name that matches no header, or several, throws. `records()` and `read()` also throw when two
headers have the same text. Columns are mapped by position, so a data cell that spans several
columns shifts the ones after it.

Cells are matched on the text the harness reads: what the user sees, a `<br>` read as a space,
whitespace collapsed. A string must be a cell's whole text, so `'FR 12'` never finds `'FR12'`. A
`RegExp` is tested against that same text, so a text read with `cell()` always finds its row again.
Only data cells are matched, never the hidden label of the selection checkbox. `findRow` waits for
the row to render, up to `timeout` (5 seconds by default). It throws at once when several rows hold
the text. The row it returns stays the same element from then on, through a sort for instance. A
cell holding a field reads as the field's label, not its value: drive the field with its own
harness through `row.locator`.

Readers never throw on a table that has not rendered yet: they read it as empty, so
`expect.poll(() => table.columnValues('Name'))` works on a table loaded after a request. `findRow`,
`sortBy`, `selectAll` and `deselectAll` wait for the table first.

`sortBy` clicks, waits for the header's `aria-sort` to change, and reads it again. When your
application binds `sort` and skips a state, `sortBy` follows the header. Reordering the rows after
`sortBy`, and what the head checkbox does to them, are your application's job: wait on the rows,
not on the call. A mixed head checkbox is driven by your `mixed` input, and it reads `'some'`
whatever its checked state. `isEmpty()` reports the empty state that the `empty` input turns on. It
does not mean "has no rows": use `rowCount()` for that.

A table cannot be given an accessible name today, so there is no `byLabel`. To reach a table that is
alone in its section, use `LuDataTableHarness.from(section.locator('lu-data-table'))`.

`findRow` stamps the row it found with a `data-lu-harness-row` attribute. The component never reads
it.

Not covered: expanding or collapsing row groups, reordering rows by drag and drop, and the
pagination slot.

### `LuToastsHarness` — `lu-toasts`

The stack of toasts an application raises through `LuToastsService` or the outlet's `sources`. An
application has only one, so `on(page)` finds it, with no label needed. `byTestId` and `from` work
as they do for every other harness.

```ts
const toasts = LuToastsHarness.on(page);

// The toast the action raised, never an identical one already shown, paused so it cannot expire mid-test.
const saved = await toasts.waitForNewToast(() => save.click(), { type: 'Success' }, { pauseAutoDismiss: true });
expect(await saved.message()).toBe('Saved');
expect(await saved.autoDismissDelay()).toBe(5_000);

// Or simply poll on what the stack shows.
await expect.poll(() => toasts.messages()).toContain('Saved');
```

| Member                                       | What it does                                                                           |
| -------------------------------------------- | -------------------------------------------------------------------------------------- |
| `toast(filter)`                              | one toast, by its message or `{ message, title, type }`; fails when several match      |
| `waitForToast(filter?, options?)`            | waits for a matching toast to be shown and returns the newest; it may predate the call |
| `waitForNewToast(action, filter?, options?)` | runs the action, then waits for a matching toast it raised                             |
| `toasts()`                                   | every toast shown right now, in display order                                          |
| `messages()`                                 | the message of every toast shown, titles excluded, HTML read as text                   |
| `dismissAll()`                               | closes every toast through its close button, until none is left                        |

### `LuToastHarness` — `toasts.toast(filter)`

| Member                                       | What it does                                                                             |
| -------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `message()`                                  | the message, title excluded; an HTML or template message read as its text                |
| `title()`                                    | the bold title, `null` without one                                                       |
| `type()`                                     | `'Info'`, `'Success'`, `'Warning'` or `'Error'`, `null` for an untyped toast             |
| `autoDismissDelay()`                         | how long it stays before closing by itself, in ms, `null` when it never does             |
| `isShown()`                                  | whether it is on the page right now                                                      |
| `dismiss()`                                  | closes it through its close button, waiting for it to leave                              |
| `waitForDismissed()`                         | waits for it to leave, on its own or closed by something else                            |
| `pauseAutoDismiss()` / `resumeAutoDismiss()` | stops its delay, and lets it run again from where it stood                               |
| `expire()`                                   | runs its delay out at once, so it closes as if it had expired, and waits for it to leave |
| `locator`                                    | the toast element, once the harness has met it                                           |

A message and a title are matched on their whole text, and a `RegExp` is tested as it is. Messages
often repeat, so a toast harness stays bound to the first toast it meets. When the toasts before it
leave and the stack shifts, it still reads that toast, never a later one with the same text. To do
this, the harness stamps a `data-lu-harness-toast` attribute on each toast it meets. Like the
data table's row mark, the component never reads it. Reading a toast that has
gone fails at once instead of waiting for it to come back.

`toast(filter)` meets its toast on the first call made on it. Until then it has no `locator`, and
reading `locator` throws. Call `isShown()` or a read first, or use the harness that
`waitForToast()`, `waitForNewToast()` or `toasts()` returns, which has already met its toast. Use
`locator` to reach a template inside a toast:

```ts
const toast = await toasts.waitForToast('Saved');
await toast.locator.getByRole('button', { name: 'Undo' }).click();
```

The delay is a CSS animation on the close button, not a timer. It runs on the machine's own clock:
`page.clock` does not speed it up, and on a loaded CI runner a few reads can outlast it, so a test
reading a toast that expires can fail on a toast that has already gone. Pass
`{ pauseAutoDismiss: true }` to `waitForToast()` or `waitForNewToast()`: the delay is paused as the
toast is found, and the toast stays until the test resumes it, expires it or dismisses it.
`expire()` tests what follows an expiry without waiting for it, and `autoDismissDelay()` tests how
long a toast would stay without waiting at all.

A screenshot taken with `animations: 'disabled'` finishes the animation, which closes every toast
that would expire. A toast under the pointer or holding the focus never expires, because the
component pauses it, and `dismiss()` leaves the pointer over the stack: call
`page.mouse.move(0, 0)` before `waitForDismissed()`. A toast paused or resumed by the harness no
longer follows the pointer.

The stack is `position: fixed`. When it grows taller than the screen, the oldest toasts are pushed
off it, and no scroll can bring them back. `dismiss()` on such a toast fails at once. Close the
newer toasts first, or use `dismissAll()`, which closes the reachable ones until the others come
into view.

The component exposes almost nothing to assistive technologies. A toast has no role, its type shows
only in an `aria-hidden` icon, and every close button has the same name. So the harness finds the
toast, its type, its title and its close button by their classes, and the code justifies each one.

## Rows that are not options

A panel can offer two rows that look like options and are not: the one that makes an option out of
the current search, and the one that takes every option at once. They are actions, so they are
driven from the select in a single call and left out of `options()` and `optionLabels()`:

```ts
await select.addOption('Rutabaga'); // searches, then takes the row the panel offers
await select.canAddOption();

await legumes.selectAll(); // lands on every option, whatever the selection started as
await legumes.selectAllState(); // 'none' | 'some' | 'all', or null without a select-all row
```

`addOption` only reports the clue to the select: what the new option becomes is the consumer's
`addOption` handler, so wait on the value rather than assuming it is there.

## Tree selects

`treeSelect` is a directive, not a component: there is no `lu-tree-select` to wrap, and a tree is
driven through the simple or multi select harness it is applied to. What changes is the panel,
which takes the `tree` role and nests its options:

```ts
const panel = legumes.panel();
await legumes.open();

expect(await panel.isTree()).toBe(true);
expect(await panel.option('Carotte').hasChildren()).toBe(true);

// Picks the node and its whole subtree. The two shortcuts the panel offers on a node:
await panel.option('Carotte').selectOnlyParent();
await panel.option('Carotte').selectOnlyChildren();
```

A node renders its children inside its own element, so an option is always matched, read and
clicked on its own row — `option('Carotte')` never resolves to one of its children, and
`optionLabels()` lists each node's own label.

## Waiting, and what to assert on

A harness method returns a value, not a locator, so Playwright's auto-retrying `expect(locator)`
does not apply to it. Read a state through `expect.poll` whenever the component may not have caught
up yet — after a selection, after a search, after anything the application answers asynchronously:

```ts
await expect.poll(() => select.selectedLabel()).toBe('Carotte');
```

A plain `expect(await select.isOpen())` is right only for a state the previous call already waited
on: `open()`, `close()` and `selectOption()` all return once the panel has settled.

Filtering is the application's job — it happens in whatever `clueChange` is wired to — so
`search()` returns as soon as the clue is typed. Wait on the resulting options rather than assuming
they are already there.

## The escape hatch

`harness.locator` is a plain Playwright locator on the component root, for what the harness does
not cover yet — a screenshot, a bounding box, an assertion on a detail of the markup:

```ts
await expect(select.locator).toHaveScreenshot();
```

Anything expressed through it is coupled to our DOM again, and nothing protects it from our next
refactor. Prefer asking for a harness method.

## What the MVP does not cover

Today the package covers the two selects, the two date inputs, the text and textarea inputs, the
filter pills and filter bar, the dialog, the data table and the toasts. Everything else — number
inputs, checkboxes, popovers, the old `lu-modal` — still needs your own selectors. Each reference
above ends with what its own harness does not cover yet.

Known gaps on the selects themselves: keyboard navigation is readable (`highlightedOptionLabel`)
but not driveable, grouped options are not modelled, and the API-backed directives
(`LuCoreSelectUsersDirective` and friends) are driven like any other select, with no knowledge of
the request behind them.

Which component comes next is driven by what products ask for: open an issue on
[lucca-front](https://github.com/LuccaSA/lucca-front/issues) describing the test you are trying to
write, not the markup you are trying to reach. A harness is designed from the intentions a test
needs, so the test you cannot write today is the useful part of the request.

---

# Contributing

Everything below is about working on the harnesses themselves, inside the `lucca-front` repository.

## How these are kept honest

A harness has to know something about our markup — a few ARIA attributes, and the handful of class
names for the parts that expose nothing else. That knowledge is what the tests in `tests/` protect:
they drive the harnesses against the real components, rendered by the Storybook of the very same
commit. Change a class name, drop a role, move the value out of its element, and the harness tests
fail here — before a product's test suite does.

Run them against a Storybook serving the stories:

```bash
npm run test:e2e-harness
```

On its own that builds the static Storybook and serves it, which takes a couple of minutes the
first time. The static build is deliberate: a dev Storybook compiles each story on first request
and re-transforms its module graph for every browser context, and the workers end up waiting on
stories that never render. It is also exactly what CI serves.

While writing a harness, keep a server of your own running and the suite will reuse it — rebuild it
whenever you touch a component:

```bash
npm run build-storybook
npx http-server storybook-static --port 6006 --silent   # terminal 1
npm run test:e2e-harness                                 # terminal 2
```

```bash
npm run test:e2e-harness -- --ui                    # watch each step, time-travel
npm run test:e2e-harness -- --headed --workers=1    # visible browser
npm run test:e2e-harness -- -g "clears the value"   # a single test
```

`STORYBOOK_URL` points the suite somewhere else. `npm start` works too for a one-off test, but only
with `--workers=1`: the dev server does not survive the full parallelism.

If every test fails at once on a hidden `#storybook-root`, the Storybook being reused is not
serving stories — check what actually holds port 6006.

## Showing the harnesses at work

`npm run demo:e2e-harness` runs the whole suite with a trace recorded for every test. The report is
written but never opened, so open it yourself once the run is over:

```bash
npm run demo:e2e-harness
npx playwright show-report test-results/e2e-harness-report
```

Each test opens on its timeline: the harness calls on one side, a DOM snapshot of the select at
every step on the other, with the panel, the options and the chips as they were. That is the
shortest way to show what a harness does without reading its source — and the quickest way to see
why one broke.

## Adding a harness

1. Read the component's template and find what it exposes to assistive technologies. Roles,
   `aria-*` state and accessible names are the anchors to use: they are a contract we already owe
   our users, so they move far less than class names, and a harness that breaks on them is usually
   reporting a real accessibility regression.
2. Fall back to a class name only for the parts with no accessible hook at all, and say so in a
   comment. Never anchor on a translated string — the same component is rendered in a dozen locales.
3. Expose intentions, not DOM access. `selectedLabels()`, not `chips()`.
4. Cover every method with a test against an existing documentation story. If a method cannot be
   tested, it does not ship.
5. Give the harness its own entrypoint in `package.json`'s `exports`, next to the others, so a test
   only pulls in what it drives.
6. Document it on the Storybook page (`stories/documentation/integration/testing/e2e-harness.mdx`)
   and in the reference above — that page is what products read.
