# popover2

> Popover opened from a trigger (`luPopover2`), on click or hover.

## Import

```typescript
import { PopoverDirective, PopoverContentComponent } from '@lucca-front/ng/popover2';
```

## API Reference

### PopoverDirective (directive)

**Selector:** `[luPopover2]`

**exportAs:** `luPopover2`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `intl` | `intl` | `unknown` | — | — | — | — |
| `luPopover2` | `luPopover2` | `TemplateRef<unknown> \| Type<unknown>` | — | — | — | — |
| `luPopoverPosition` | `luPopoverPosition` | `PopoverPosition \| null` | `null` | — | — | Position du popover par rapport à son déclencheur. |
| `luPopoverMaxBlockSize` | `luPopoverMaxBlockSize` | `string \| null` | `null` | — | — | Modifie la hauteur max de la popover. |
| `luPopoverMaxInlineSize` | `luPopoverMaxInlineSize` | `string \| null` | `null` | — | — | — |
| `overlayScrollStrategy` | `overlayScrollStrategy` | `'reposition' \| 'block' \| 'close'` | `'reposition'` | — | — | [v21.1] Comportement du popover lors du scroll. |
| `luPopoverDisabledInput` | `luPopoverDisabled` | `boolean` | `false` | — | `luBooleanAttribute` | Désactive le popover. |
| `customPositionsInput` | `customPositions` | `ConnectionPositionPair[] \| null` | `null` | — | — | — |
| `luPopoverNoCloseButtonInput` | `luPopoverNoCloseButton` | `boolean` | `false` | — | `luBooleanAttribute` | Masque le bouton de fermeture du popover visible à la navigation clavier. |
| `luPopoverAnchor` | `luPopoverAnchor` | `FlexibleConnectedPositionStrategyOrigin` | `this.elementRef` | — | — | — |
| `luPopoverBackdrop` | `luPopoverBackdrop` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `luPopoverLocation` | `luPopoverLocation` | `'global' \| 'inline'` | `inject(LU_POPOVER2_LOCATION` | — | — | — |
| `luPopoverIgnoredOutsidePointerTargets` | `luPopoverIgnoredOutsidePointerTargets` | `HTMLElement \| HTMLElement[] \| null` | `null` | — | — | — |
| `luPopoverOpenDelay` | `luPopoverOpenDelay` | `number` | `300` | — | `luNumberAttribute` | Délai en millisecondes avant ouverture du popover, lorsque `luPopoverTrigger` inclut `hover` ou `focus`. |
| `luPopoverCloseDelay` | `luPopoverCloseDelay` | `number` | `100` | — | `luNumberAttribute` | Délai en millisecondes avant fermeture du popover, lorsque `luPopoverTrigger` inclut `hover` ou `focus`. |

#### Outputs

| Property | Binding name | Type | Notes |
|----------|-------------|------|-------|
| `luPopoverClosed` | `luPopoverClosed` | `void` | — |
| `luPopoverOpened` | `luPopoverOpened` | `void` | — |

#### Models (two-way binding)

| Property | Type | Required | Notes |
|----------|------|----------|-------|
| `luPopoverTrigger` | `'click' \| 'click+hover' \| 'hover+focus'` | — | — |

### PopoverContentComponent (component)

**Selector:** `lu-popover-content`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `intl` | `intl` | `unknown` | — | — | — | — |

### Providers

| Fonction | Signature | Description |
|----------|-----------|-------------|
| `configureLuPopover` | `(): EnvironmentProviders` | — |

### Injection tokens

| Token | Type | Description |
|-------|------|-------------|
| `LU_POPOVER2_TRANSLATIONS` | `unknown` | — |
| `LU_POPOVER2_LOCATION` | `PopoverLocation` | POC: default location of every popover2 below the injector that provides it. |
| `POPOVER_CONFIG` | `PopoverConfig` | — |

## Related files

- 📝 [Code & implementation](./popover2.component.md)

- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-overlays-popover2-angular--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.1.3`. Les versions sans changement d'API sont omises.

### 22.1.0

`PopoverDirective` :
  + `luPopoverBackdrop` : boolean

### 22.0.0

`PopoverDirective` :
  + `luPopoverIgnoredOutsidePointerTargets` : HTMLElement | HTMLElement[] | null
  ~ `luPopoverDisabled` : transform booleanAttribute → luBooleanAttribute
  ~ `customPositions` : unknown → ConnectionPositionPair[] | null, défaut ∅ → null
  ~ `luPopoverNoCloseButton` : transform booleanAttribute → luBooleanAttribute
  ~ `luPopoverOpenDelay` : transform ∅ → luNumberAttribute
  ~ `luPopoverCloseDelay` : transform ∅ → luNumberAttribute
