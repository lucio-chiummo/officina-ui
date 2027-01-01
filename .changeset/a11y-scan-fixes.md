---
'@officina/ui': patch
'@officina/data-grid': patch
'@officina/editor': minor
'@officina/scheduler': patch
---

Accessibility fixes found by scanning every docs demo with axe-core:

- `Calendar` and `Scheduler` take their colours from the design tokens. In the
  dark theme their toolbar text had 1.5:1 contrast.
- `CodeEditor` with `theme="auto"` now follows the Officina theme of the page,
  with colours from the design tokens; it followed the operating system, and
  some highlight colours failed contrast. Its editable area has a name.
- `CodeBlock` highlights with the design tokens, in the light and dark theme.
- `Scrollbar` draws light handles in the dark theme; they were black. Its
  content and `VirtualList` can be scrolled with the keyboard.
- `Stepper` steps, `SortableList` handles and the empty `DateRangePicker` have a
  name. `Rating` stars leave the value to the slider.
- `Combobox`, `TagInput` and `MentionInput` take `aria-label`, `MentionInput`
  also `id` and `aria-describedby`; `PhoneInput` puts `aria-label` on its input.
- `ListDivider` no longer breaks the list it sits in. Carousel dots are 24 px
  targets. `NumberInput` steppers leave the tab order, like the browser's own.
- `ErrorState` text, the `AvatarStack` overflow count and `Barcode` pass
  contrast in the dark theme; barcodes are always black on white.
