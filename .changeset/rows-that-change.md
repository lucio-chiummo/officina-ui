---
'@officina/data-grid': minor
---

Tables whose rows change:

- `DataTable` keeps the chosen rows when a filter hides or moves others. Before, the selection stayed at the same positions, so other rows were selected, reported and exported. The new `getRowId` also keeps it when rows are added, removed or reordered. The box that selects the page shows when only some rows are chosen.
- `DataGrid` and `DataTable` stay on the page when a cell is edited or the data is refreshed. They go to the first page for another search, filter or order, and to the last one when the rows of the page are gone.
- `DataGrid` no longer calls `onCellChange` for a cell that was opened and left as it was, which turned numbers into text.
- Exports include columns with an `accessorFn`, nested keys such as `owner.name`, and the columns inside a group.
- Filters keep the state that a router has in the browser history, and saved views keep the `#` part of the address. `SavedViews` works when the browser blocks storage.
- Every control of a filter condition has a name for screen readers.
