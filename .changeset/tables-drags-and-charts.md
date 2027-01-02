---
'@officina/data-grid': patch
'@officina/scheduler': patch
'@officina/charts': patch
---

`DataTable` and `DataGrid`:

- Short tables sort as people read them, in the language of the provider: "apple" before "Zebra", 9 before "10". Empty cells stay together, after the others in ascending order, where they mixed up the order.
- The search finds text in a column whose first cell is empty.
- Another `pageSize` takes effect, and the header of a group of columns is as wide as the group.
- `onServerQueryChange` is called once for each query, and `onChange` of `useFilters` once for each change. An app that wrote `fields` in its component and kept the query in state rendered forever.
- When rows are added while someone edits a cell of `DataGrid`, the text goes to the row that was opened. With the new `getRowId` the field stays on it too. `editableColumns` accepts nested keys such as `owner.name`.
- Exports of all or the selected rows have the order of the table. Dates no longer have quotation marks, an invalid one no longer stops the export, and very small negative numbers stay numbers in CSV.
- "Is empty" and "is not empty" reach a server in the `graphql-where` dialect.

`Scheduler` keeps the time of an event that is dragged to another day or resource: some hours lost 30 minutes. `Scheduler` and `Calendar` open on the first of their `views` when the default view is not among them, where they crashed.

Charts:

- A long legend is one row with arrows, where it covered the chart.
- `CandlestickChart` draws a bar for the smallest volume, and its tooltip is in the language of the provider.
- A click no longer moves a `TreemapChart` out of view.
- `GaugeChart` rounds values such as 100 / 3, which did not fit.
