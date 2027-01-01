---
'@officina/ui': patch
'@officina/data-grid': patch
'@officina/editor': patch
---

Components do what their docs say:

- `Accordion` with `allowMultiple={false}` closes its own open panel. Before, the
  open panel stayed open. It leaves other accordions on the page, and nested ones,
  alone. Clicking the open panel closes it.
- `Avatar` shows the initials when the image fails to load.
- `ResizablePanels` keeps the sizes the user chose in `localStorage` when you pass
  `autoSaveId`.
- `Rating` draws half stars. With `precision={0.5}`, a click on the first half of a
  star sets a half.
- `TagInput` splits pasted text, such as `a, b`, into separate tags. It joined them.
  Tags that are not valid, or over `maxTags`, stay in the field.
- `RowActions` renders an action with an `href` as a link.
- `Editor` shows its `placeholder`.
- `DateRangeFilter` shows its `placeholder`, and uses the language of
  `OfficinaProvider`.
