---
'@officina/ui': minor
'@officina/data-grid': minor
---

Keyboard and screen reader fixes:

- `DataGrid`: **`onCellChange` now reports the row's index in `data`.** After
  sorting, paging or filtering it reported the position on screen, so an edit
  could be saved to the wrong row. If your handler converts the position to a row
  itself, remove that. Columns can be sorted, and cells edited with
  Enter or F2, without a mouse.
- `DataTable` and `DataGrid` announce the sort direction, and "Page 1 of 3" can be
  translated (`common.pageOf`). So can the default labels of `Progress`, `Sparkline`,
  `MultiColumnCombobox` and `DropDownTree`, and the hint of `AIPrompt`.
- `Popover`, and with it the date, time and filter popups, is announced as a dialog
  named after its button. It said it was a menu. Tests that look for the role
  `menu` need `dialog`.
- `DatePicker` and `DateRangePicker` open on the month of the selected
  date, with focus on that day, or on today. They always opened on the current month.
  Picking a single date closes the calendar.
- `ToggleGroup` with `type="single"` works as a radio group: one tab stop, and the
  arrow keys select.
- `ConfirmDialog` has the role `alertdialog`, reads out its description, and opens
  with focus on Cancel.
- `SearchInput` gives focus back to the field when it is cleared.
- `FileUpload` is announced once instead of twice.
