### 22.2.1

#### Fixed

- Tab no longer gets stuck on the trigger of a `hover+focus` popover whose panel has nothing focusable, and screen readers can read its content.

### 22.1.4

#### Fixed

- A `hover+focus` popover no longer opens or closes on click, nor on Enter and Space on its trigger.
- Closing a popover no longer gives the focus back to its trigger when something outside took it first, such as a dialog opened from it.

### 22.1.3

#### Fixed

- The close button is shown on touch screens.

### 22.1.0

#### Added

- `luPopoverBackdrop` input to render a transparent backdrop catching the outside click, for menu-like popovers.

#### Fixed

- `Escape` only closes the topmost overlay: a select panel or a dialog opened from a popover no longer closes the popover too.
- Clicking inside an overlay opened from the popover content (select panel, dialog, date picker…) no longer closes the popover.

### 22.0.6

#### Fixed

- On touch devices, a popover with a `hover` trigger no longer reopens right after being closed from inside it.
- Clicking the trigger of an open popover inside a shadow root now closes it instead of reopening it.

### 22.0.0

#### Added

- `luPopoverIgnoredOutsidePointerTargets` input to declare elements whose pointer events must not close the popover.
- Options object on `openPopover({ disableCloseButtonFocus, disableInitialTriggerFocus })`.

#### Changed

- Popover no longer creates a blocking backdrop: it closes on outside pointer events and the rest of the page stays interactive.

#### Deprecated

- Positional signature `openPopover(withBackdrop, disableCloseButtonFocus, disableInitialTriggerFocus)` — `withBackdrop` is now ignored, use the options object instead.

#### Fixed

- Size recalculation when the popover content changes.

### 21.3.1

#### Fixed

- Connected overlays are kept out of the push panel zone, so a popover is no longer clipped by it.

### 21.3.0

#### Added

- `luPopoverMaxInlineSize` and `luPopoverMaxBlockSize` inputs to cap the size of the popover panel.

### 21.1.4

#### Fixed

- The popover no longer opens when its content is `null` or `undefined`.

### 21.1.0

#### Changed

- `intl` input now accepts partial overrides that are merged with the default translations.

### 21.0.4

#### Fixed

- Opening position of the panel when the trigger is close to the viewport edge.

### 21.0.3

#### Added

- The overlay scroll strategy can now be customized.

### 20.1.1

#### Fixed

- Focus is brought back to the trigger when the popover closes in focus mode.

### 19.2.4

#### Added

- `luPopoverOpened` output.

### 19.1.0

#### Added

- `luPopoverAnchor` input to position the popover against another element, and the `luPopoverClosed` output.

### 18.2.1

#### Added

- The directive is exported as `luPopover2` and exposes a `close()` method.

### 18.2.0

#### Added

- Option to remove the keyboard close button.
- `hover+focus` trigger mode.

#### Fixed

- The popover is repositioned after its content changes.

### 18.1.5

#### Fixed

- Focus trap of the popover panel.

### 18.1.2

#### Changed

- Scroll is no longer blocked while a popover is open.

#### Fixed

- `OverlayRef` recycling, to avoid piling up bounding boxes in the DOM.

### 18.1.0

#### Added

- `[luPopover2]` directive and `lu-popover-content` component, with the `luPopoverTrigger`, `luPopoverPosition` and `intl` inputs.
