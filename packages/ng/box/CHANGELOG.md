### 22.2.0

#### Added

- `theme` input (`white`, `neutral`, `sunken`, `fancyWhite`, `fancyLight`, `fancyDark`) and `size` input (`M`, `S`).
- `heading`, `subheading`, `bubbleIcon` and `headingLevel` inputs to display a title area.
- `bubble` and `illustration` inputs to display ornaments on the `fancy*` themes.
- `lu-box-disclosure`: new component that folds the box content under a clickable title area.

#### Deprecated

- `neutral` input — use `theme="neutral"` instead.
- `toggle`, `killable` and `withArrow` inputs and `killed` output, without replacement: the box is no longer interactive.
- `--components-box-background` CSS variable — use `--components-box-backgroundColor` instead.

### 22.0.0

#### Removed

- `mod-grey` variant — use `mod-neutral` instead.

### 21.3.1

#### Added

- `intl` input to override the component's translations, used for the close button's alternative text (previously hardcoded to `Close`).

### 21.1.1

#### Added

- `killed` output, emitted when the close button of a `killable` box is clicked.

### 21.0.1

#### Added

- `withArrow` input to display the box with an arrow (`mod-withArrow`).

### 20.2.2

#### Fixed

- `border-radius` no longer overflows the box content.

### 20.1.0

#### Added

- `lu-box` component (`box`) with the `toggle`, `neutral` and `killable` inputs.

#### Changed

- The box no longer applies a bottom margin — spacing is now up to the parent layout.
