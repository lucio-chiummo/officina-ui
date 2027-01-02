---
'@officina/ui': patch
---

- A `Modal` on top of another keeps the keyboard focus: Tab reaches all of its buttons. Before, it never left the close button.
- Escape in a `ConfirmDialog`, `Sheet` or `Drawer` that was opened from a `Modal` closes only that one, not the `Modal` below it.
- `Modal` keeps Tab inside when it starts or ends with radio buttons.
