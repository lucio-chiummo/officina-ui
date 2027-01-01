---
'@officina/ui': minor
---

Fixes for lists next to a field, mostly for people who use a keyboard or a screen reader:

- `Combobox` tells screen readers which option is active, also without an `id`.
- `MultiSelect` does too. When it opens, focus moves to its search field, where the arrow
  keys and Enter now work. `onBlur` is called when focus leaves the whole field.
- `MentionInput` tells screen readers about its suggestions, and Escape hides them.
- The lists close when focus leaves, and options are no longer tab stops.
- Enter no longer picks a disabled option.
- Long lists scroll to the active option.
- Escape closes only the list, not also the `Modal` around it. That goes for `ContextMenu` too.

If your tests look for these by role: an open `MultiSelect` now has a `combobox` in it.
