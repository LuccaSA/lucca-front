# tooltip

**Sommaire**

- Import
- API Reference
  - LuTooltipPanelComponent (component)
  - LuTooltipTriggerDirective (directive)
  - Modules dépréciés
- Related files
- Changelog
  - 22.2.0
  - 22.0.5
  - 22.0.1
  - 22.0.0
  - Notes de release (ZeroHeight)

> Tooltip on hover or focus (`luTooltip`).

## Import

```typescript
import { LuTooltipPanelComponent, LuTooltipTriggerDirective } from '@lucca-front/ng/tooltip';
```

## API Reference

### LuTooltipPanelComponent (component)

**Selectors:** `lu-tooltip-panel`, `pr-tooltip-panel`

### LuTooltipTriggerDirective (directive)

**Selectors:** `[luTooltip]`, `[prTooltip]`

**exportAs:** `luTooltip`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `luTooltipInput` | `luTooltip` | `string \| SafeHtml` | `''` | — | — | — |
| `prTooltipInput` | `prTooltip` | `string \| SafeHtml` | `''` | — | — | — |
| `luTooltipEnterDelay` | `luTooltipEnterDelay` | `number` | `0` | — | `luNumberAttribute` | Délai d’apparition du tooltip, en ms. `0` applique le délai par défaut de 300 ms, qui ne peut pas être supprimé. |
| `prTooltipEnterDelay` | `prTooltipEnterDelay` | `number` | `300` | — | `luNumberAttribute` | — |
| `luTooltipLeaveDelay` | `luTooltipLeaveDelay` | `number` | `0` | — | `luNumberAttribute` | Délai de disparition du tooltip après le survol, en ms. `0` applique le délai par défaut de 100 ms. |
| `prTooltipLeaveDelay` | `prTooltipLeaveDelay` | `number` | `100` | — | `luNumberAttribute` | — |
| `luTooltipDisabled` | `luTooltipDisabled` | `boolean` | `false` | — | `luBooleanAttribute` | Désactive le tooltip. |
| `prTooltipDisabled` | `prTooltipDisabled` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `luTooltipOnlyForDisplay` | `luTooltipOnlyForDisplay` | `boolean` | `false` | — | `luBooleanAttribute` | Tooltip non restitué par les lecteurs d’écran, quand l’élément déclencheur porte déjà l’information (ex. `alt`). |
| `prTooltipOnlyForDisplay` | `prTooltipOnlyForDisplay` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `luTooltipPosition` | `luTooltipPosition` | `TooltipPosition \| null` | `null` | — | — | Position du tooltip par rapport à son élément déclencheur. |
| `prTooltipPosition` | `prTooltipPosition` | `'above' \| 'below' \| 'before' \| 'after'` | `'above'` | — | — | — |
| `luTooltipWhenEllipsisInput` | `luTooltipWhenEllipsis` | `boolean` | `false` | — | `luBooleanAttribute` | N’affiche le tooltip que lorsque le contenu de l’élément déclencheur est tronqué par une ellipse. |
| `prTooltipWhenEllipsisInput` | `prTooltipWhenEllipsis` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `luTooltipAnchor` | `luTooltipAnchor` | `FlexibleConnectedPositionStrategyOrigin \| LuTooltipAnchorRef \| null \| undefined` | `null` | — | — | Élément sur lequel le tooltip se positionne, à la place de l’élément déclencheur. |
| `prTooltipAnchor` | `prTooltipAnchor` | `FlexibleConnectedPositionStrategyOrigin \| LuTooltipAnchorRef \| null \| undefined` | `this.#host` | — | — | — |
| `luTooltipTriggerAnchor` | `luTooltipTriggerAnchor` | `ElementRef<HTMLElement> \| HTMLElement \| LuTooltipAnchorRef \| null \| undefined` | `null` | — | — | Élément dont le survol et le focus déclenchent le tooltip, à la place de l’élément portant la directive. |
| `prTooltipTriggerAnchor` | `prTooltipTriggerAnchor` | `ElementRef<HTMLElement> \| HTMLElement \| LuTooltipAnchorRef \| null \| undefined` | `null` | — | — | — |
| `id` | `id` | `string` | ``${this.#host.nativeElement.tagName.toLowerCase()}-tooltip-${nextId++}`` | — | — | — |

### Modules dépréciés

- ⚠️ `LuTooltipTriggerModule` — use `LuTooltipTriggerDirective` instead
- ⚠️ `LuTooltipModule` — use `LuTooltipTriggerDirective, LuTooltipPanelComponent` instead

## Related files

- 📝 [Code & implementation](./tooltip.component.md)
- 🎨 [Design guidelines](./tooltip.design.md)
- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-overlays-tooltip-html-css--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.2.0`. Les versions sans changement d'API sont omises.

### 22.2.0

`LuTooltipTriggerDirective` :
  ~ `luTooltipEnterDelay` : transform numberAttribute → luNumberAttribute
  ~ `prTooltipEnterDelay` : transform numberAttribute → luNumberAttribute
  ~ `luTooltipLeaveDelay` : transform numberAttribute → luNumberAttribute
  ~ `prTooltipLeaveDelay` : transform numberAttribute → luNumberAttribute
  ~ `luTooltipDisabled` : transform booleanAttribute → luBooleanAttribute
  ~ `prTooltipDisabled` : transform booleanAttribute → luBooleanAttribute
  ~ `luTooltipOnlyForDisplay` : transform booleanAttribute → luBooleanAttribute
  ~ `prTooltipOnlyForDisplay` : transform booleanAttribute → luBooleanAttribute
  ~ `luTooltipWhenEllipsis` : transform booleanAttribute → luBooleanAttribute
  ~ `prTooltipWhenEllipsis` : transform booleanAttribute → luBooleanAttribute

### 22.0.5

`LuTooltipTriggerDirective` :
  + `luTooltipTriggerAnchor` : ElementRef<HTMLElement> | HTMLElement | LuTooltipAnchorRef | null | undefined
  + `prTooltipTriggerAnchor` : ElementRef<HTMLElement> | HTMLElement | LuTooltipAnchorRef | null | undefined

### 22.0.1

`LuTooltipTriggerDirective` :
  ~ `luTooltipEnterDelay` : défaut 300 → 0
  ~ `luTooltipLeaveDelay` : défaut 100 → 0
  ~ `luTooltipPosition` : 'above' | 'below' | 'before' | 'after' → TooltipPosition | null, défaut 'above' → null
  ~ `luTooltipAnchor` : défaut this.#host → null

### 22.0.0

`LuTooltipPanelComponent` :
  + selector `pr-tooltip-panel`
`LuTooltipTriggerDirective` :
  + selector `[prTooltip]`
  + `prTooltip` : string | SafeHtml
  + `prTooltipEnterDelay` : number
  + `prTooltipLeaveDelay` : number
  + `prTooltipDisabled` : boolean
  + `prTooltipOnlyForDisplay` : boolean
  + `prTooltipPosition` : 'above' | 'below' | 'before' | 'after'
  + `prTooltipWhenEllipsis` : boolean
  + `prTooltipAnchor` : FlexibleConnectedPositionStrategyOrigin | LuTooltipAnchorRef | null | undefined
  ~ `luTooltipPosition` : LuPopoverPosition → 'above' | 'below' | 'before' | 'after'

### Notes de release (ZeroHeight)

#### 22.2.0

##### Changed

- Boolean inputs (`luTooltipDisabled`…) no longer accept an uncalled signal or `null`.

#### 22.1.4

##### Fixed

- Escape closes the dialog, popover or dropdown around a trigger once its tooltip is closed: the first Escape closes the tooltip, the next one the overlay.

#### 22.1.3

##### Fixed

- No longer throws in browsers that do not support `checkVisibility`.

#### 22.1.1

##### Fixed

- The tooltip now closes when its trigger is hidden or removed while it is displayed, and no longer opens for a hidden trigger.

#### 22.0.6

##### Fixed

- No more `NG0600` error when the trigger gets disabled while focused, the tooltip now closes.

#### 22.0.1

##### Fixed

- VoiceOver support.

#### 22.0.0

##### Fixed

- Tooltip no longer reopens when a closing overlay gives the focus back to its trigger.
- Position measurement while the trigger is animated or transformed.

#### 21.4.1

##### Fixed

- A pending tooltip no longer opens after its trigger has been destroyed.

#### 21.3.1

##### Fixed

- Connected overlays are kept out of the push panel zone, so a tooltip is no longer clipped by it.

#### 21.2.5

##### Added

- The tooltip can now be closed with the `Escape` key.

##### Fixed

- Anchor reference resolution and the condition used to display the tooltip.

#### 21.2.4

##### Changed

- Ellipsis detection is batched with `afterRenderEffect` and no longer re-measures on scroll.

#### 21.1.4

##### Fixed

- Precision of the ellipsis detection.

#### 21.1.3

##### Fixed

- Memory leaks and per-cycle layout thrashing of the trigger directive.

#### 21.1.2

##### Fixed

- Reverted the rendering change shipped in `21.1.1`, which broke some tooltips.

#### 21.1.0

##### Changed

- `luTooltip` and `luTooltipWhenEllipsis` are now signal-based inputs.

#### 21.0.4

##### Fixed

- Ellipsis detection is updated when the content changes.

#### 21.0.0

##### Deprecated

- `LuTooltipModule` — import the standalone `LuTooltipTriggerDirective` and `LuTooltipPanelComponent` instead.

##### Fixed

- Generated tooltip `id` no longer collides between triggers.

#### 20.3.2

##### Changed

- Tooltip text is no longer hyphenated.

#### 20.1.3

##### Fixed

- Overflow of long tooltip contents.

#### 20.1.1

##### Added

- `role="button"` is set on the trigger when it is required for accessibility.

#### 20.1.0

##### Added

- `luTooltipAnchor` input to attach the tooltip to an external host element.

#### 19.1.2

##### Fixed

- Freeze caused by tooltips measuring their content too often.

#### 18.3.4

##### Fixed

- Missing `tabindex` on the trigger when the ellipsis logic is not used.

#### 18.3.2

##### Added

- Real time update of the tooltip content.

##### Fixed

- Excessive reflows caused by the ellipsis detection.

#### 18.2.4

##### Added

- The directive is exported as `luTooltip`.

#### 18.2.1

##### Fixed

- Ellipsis calculation.

#### 18.2.0

##### Added

- `luTooltipOnlyForDisplay` input for tooltips that must not be focusable.

##### Fixed

- Native Safari tooltip is no longer displayed on top of the component's one.

#### 18.1.1

##### Fixed

- The tooltip is removed when its trigger is destroyed.

#### 18.1.0

##### Changed

- Trigger directive reworked around a dedicated ellipsis detection system.
