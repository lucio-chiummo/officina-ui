---
'@officina/ui': minor
'@officina/media': patch
'@officina/data-grid': patch
---

Keyboard access for widgets that had only the role of one:

- `TreeView` and `DropDownTree` are one tab stop. The arrow keys move, open and close.
- `ContextMenu` takes focus when it opens, has arrow keys, and gives focus back.
- `SplitButton` opens the same menu as `Dropdown`.
- `SwatchPicker` and `Toolbar` have arrow keys, and `MultiColumnCombobox` tells screen readers
  which row is active.
- `Tabs` and `RadioGroup` follow the reading direction in right-to-left text.
- The handles of `ImageCropper` are translated.

`TreeView`, `Toolbar` and `ContextMenu` accept an `aria-label`.

If your tests look for these by role: a tree row is now the `treeitem` itself instead of a
`button` inside one, and pinned views in `SavedViews` are buttons, no longer tabs.
