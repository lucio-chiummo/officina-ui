---
'@officina/ui': minor
'@officina/data-grid': minor
---

Fixes for people who use a keyboard or a screen reader:

- `Popover`, `DatePicker`, `TimePicker`, `ColorPicker` and `NotificationCenter` can be used with Tab
  inside a `Modal`. Their popups are now placed in the modal, not at the end of the page.
- Escape closes one layer at a time.
- `DataTable` rows with `onRowClick` can be reached with Tab and opened with Enter. Row checkboxes
  say which row they are for.
- The previous and next buttons of `Pagination`, `DataTable` and `DataGrid` keep their focus on the
  first and last page. They have `aria-disabled` there, not `disabled`.
- `DatePicker` with a label also says the chosen date, and `TimePicker` also says its label.
  Tests that look for these buttons by their whole name need the new one: "Due date Jan 1, 2026"
  and "Start: 09:30".
- A selected `ListItemButton` has `aria-current`.

Two things now work as documented:

- A click outside a `Modal` calls `onClose`.
- `TimePicker` with `hour12` shows AM and PM, and lets people choose. `hours` is 0 to 23.
