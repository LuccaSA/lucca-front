### 22.2.1

#### Fixed

- A list no longer flashes for one frame after an item is dropped with the pointer: it shows its new order right away.

### 22.2.0

#### Added

- `@lucca-front/ng/reorder` entrypoint: `luReorder` on a `cdkDropList` and `lu-reorder-handle` on its items let users reorder the list without dragging, from a menu of moves or with keyboard shortcuts (Alt + arrows, Alt + Home / End / Page Up / Page Down), each move being announced to screen readers.
- `luReorderItemLabel` directive to name an item in the announcements and the menu.
- `reorder` schematic (`ng g @lucca-front/ng:reorder`) to migrate existing drag and drop lists.
