### 22.2.1

#### Fixed

- A disabled button with a tooltip keeps the focus and shows its tooltip, with `aria-disabled` instead of `disabled`, and still blocks clicks and form submission.
- A loading button keeps the focus.
- A disabled link button is rendered and announced as disabled.
- A button in success can no longer be activated with the keyboard, so pressing Enter in a field during the success no longer submits the form twice.

### 22.2.0

#### Changed

- Boolean inputs accept `undefined`, read as `false`.
- The `AI` gradient uses the `grape` palette instead of `orchid`.

### 22.1.3

#### Fixed

- Hover styles only apply on devices that support hover, so a tapped button no longer stays in its hover state.

### 22.0.6

#### Fixed

- `AI` buttons in success state now hide their label and icon, and only show the check mark.

### 22.0.0

#### Fixed

- Success checkmark is now centered on the `S` and `XS` sizes.
- Icon of a loading button is no longer visible through the loader.

### 21.3.1

#### Added

- `disabled` input.

#### Changed

- A button in the `loading` state is now disabled automatically.

### 21.2.0

#### Added

- `BUTTON_SIZE`, `BUTTON_STATE`, and `BUTTON_TYPE` TypeScript constants are now publicly exported.

#### Fixed

- `AI` button loading animation now renders correctly.
- `disclosure` chevron rotation corrected when `[aria-expanded="true"]`.

### 20.3.0

#### Added

- `AI` button style (`luButton="AI"`) for AI-related actions, including the `AI-invert` variant for dark backgrounds.
- Support for a dedicated `mod-AI` icon-only variant.

### 20.2.0

#### Added

- `critical` input to flag actions with significant or irreversible consequences (hover/focus only). Only compatible with `outlined` and `ghost` styles. For buttons that must always appear in red, keep using `palette="critical"`.
- `state` input (`loading`, `error`, `success`) to reflect asynchronous action feedback. The `error` state triggers a shake animation.
- `mod-iconOnLeft` and `mod-iconOnRight` CSS classes are now applied automatically based on icon position inside the button.

#### Deprecated

- `delete` input — use `critical` instead.
- `.button.mod-text` class — use `luButton="ghost"`.
- `.button.mod-delete` class — use the `critical` input.
- `.button.loading` class — use `state="loading"`.

### 20.1.0

#### Added

- `ghost-invert` and `text-invert` button types for use on dark backgrounds.

### 19.3.0

#### Added

- `disclosure` input to display a rotating chevron indicating an attached menu (`[aria-expanded]` driven).

### 19.1.0

#### Removed

- Deprecated `.button.mod-icon` combination (deprecated since `17.2.0`). Use `mod-onlyIcon` with `lu-icon` instead.

### 18.1.0

#### Added

- `delete` input to mark a button as destructive (applies `mod-delete`).

#### Changed

- `<button>` elements without an explicit `type` attribute now automatically receive `type="button"` to prevent accidental form submissions.

### 17.2.0

#### Deprecated

- `.button.mod-icon` CSS class combination in favour of `mod-onlyIcon`.
