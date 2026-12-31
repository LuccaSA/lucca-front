### 22.2.1

#### Fixed

- The tooltip opens on focus only when the browser shows that focus, so it no longer opens when a menu opened with the mouse gives the focus back to its trigger.

### 22.2.0

#### Changed

- Boolean inputs (`luTooltipDisabled`…) no longer accept an uncalled signal or `null`.

### 22.1.4

#### Fixed

- Escape closes the dialog, popover or dropdown around a trigger once its tooltip is closed: the first Escape closes the tooltip, the next one the overlay.

### 22.1.3

#### Fixed

- No longer throws in browsers that do not support `checkVisibility`.

### 22.1.1

#### Fixed

- The tooltip now closes when its trigger is hidden or removed while it is displayed, and no longer opens for a hidden trigger.

### 22.0.6

#### Fixed

- No more `NG0600` error when the trigger gets disabled while focused, the tooltip now closes.

### 22.0.1

#### Fixed

- VoiceOver support.

### 22.0.0

#### Fixed

- Tooltip no longer reopens when a closing overlay gives the focus back to its trigger.
- Position measurement while the trigger is animated or transformed.

### 21.4.1

#### Fixed

- A pending tooltip no longer opens after its trigger has been destroyed.

### 21.3.1

#### Fixed

- Connected overlays are kept out of the push panel zone, so a tooltip is no longer clipped by it.

### 21.2.5

#### Added

- The tooltip can now be closed with the `Escape` key.

#### Fixed

- Anchor reference resolution and the condition used to display the tooltip.

### 21.2.4

#### Changed

- Ellipsis detection is batched with `afterRenderEffect` and no longer re-measures on scroll.

### 21.1.4

#### Fixed

- Precision of the ellipsis detection.

### 21.1.3

#### Fixed

- Memory leaks and per-cycle layout thrashing of the trigger directive.

### 21.1.2

#### Fixed

- Reverted the rendering change shipped in `21.1.1`, which broke some tooltips.

### 21.1.0

#### Changed

- `luTooltip` and `luTooltipWhenEllipsis` are now signal-based inputs.

### 21.0.4

#### Fixed

- Ellipsis detection is updated when the content changes.

### 21.0.0

#### Deprecated

- `LuTooltipModule` — import the standalone `LuTooltipTriggerDirective` and `LuTooltipPanelComponent` instead.

#### Fixed

- Generated tooltip `id` no longer collides between triggers.

### 20.3.2

#### Changed

- Tooltip text is no longer hyphenated.

### 20.1.3

#### Fixed

- Overflow of long tooltip contents.

### 20.1.1

#### Added

- `role="button"` is set on the trigger when it is required for accessibility.

### 20.1.0

#### Added

- `luTooltipAnchor` input to attach the tooltip to an external host element.

### 19.1.2

#### Fixed

- Freeze caused by tooltips measuring their content too often.

### 18.3.4

#### Fixed

- Missing `tabindex` on the trigger when the ellipsis logic is not used.

### 18.3.2

#### Added

- Real time update of the tooltip content.

#### Fixed

- Excessive reflows caused by the ellipsis detection.

### 18.2.4

#### Added

- The directive is exported as `luTooltip`.

### 18.2.1

#### Fixed

- Ellipsis calculation.

### 18.2.0

#### Added

- `luTooltipOnlyForDisplay` input for tooltips that must not be focusable.

#### Fixed

- Native Safari tooltip is no longer displayed on top of the component's one.

### 18.1.1

#### Fixed

- The tooltip is removed when its trigger is destroyed.

### 18.1.0

#### Changed

- Trigger directive reworked around a dedicated ellipsis detection system.
