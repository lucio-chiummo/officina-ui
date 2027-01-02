---
'@officina/ui': patch
---

Fixes for dialogs, menus and lists that change while they are in use:

- `Modal` and `Window` leave the focus in a field with `autoFocus`, and give it back to the button that opened them. Before, it was lost.
- A dialog opened from a `Dropdown`, `Menu`, `ActionMenu` or `SplitButton` gets the focus, and gives it back to the button of the menu.
- `Drawer` and `ConfirmDialog` can be closed again after the app kept them open once, for example to ask about unsaved changes. `ConfirmDialog` asks for the name again when the app closed it.
- `Sheet`, `ActionSheet` and `ConfirmDialog` scroll when their content is taller than the window.
- `ContextMenu` opens at the pointer in rows that are moved with a transform, such as those of `VirtualList`. Only one menu is open at a time, also for a region inside another.
- Escape closes the `Window` with the focus, not the one that was opened last.
- `Tabs` and `Wizard` stay where they are when a tab or step before the open one is removed, and a single-open `Accordion` keeps one item open when another is added above it.
- `ActionSheet` calls `onClose` before `onSelect`, so that an action can open the sheet again.
- `SortableList` and `KanbanBoard` change nothing when the item was removed while it was moved.
- `Pagination` goes back to the last page when the current one no longer exists.
