---
'@officina/ui': patch
'@officina/data-grid': patch
'@officina/scheduler': patch
'@officina/charts': patch
---

`Scheduler` keeps the day of a long event that you grabbed under the pointer, where the event jumped
by extra days. Events can be dragged with a finger, after a long press. In right-to-left text, a click
or a drop in `Scheduler` and `Calendar` goes to the day you point at, not to the one opposite. Moving
an event that spans a clock change no longer makes it an hour longer or shorter.

The PDF export says so when its fonts do not have the letters in the rows, such as Arabic, Greek or
Polish, where it saved a file with wrong ones. In `DataTable` and `DataGrid`, screen readers hear how
many rows a search or filter left, and the new page. Tables with many rows no longer sort them again
for every checkbox or render of the app.

`LineChart` and `AreaChart` show a single value, and one between two gaps, as a dot. The tooltip of
`HeatmapChart` names the row too, and more than about 120,000 cells no longer break it. `SankeyChart`
appears in a tab that was hidden at first, and is fast with many layers. Charts follow a change to more
contrast, and labels in `FunnelChart`, `TreemapChart`, `ScatterChart` and `RadarChart` are readable in
both themes. Charts with their own tooltip are not drawn again for every render of the app.

Translations need the new texts `dataTable.pdfLetters` and `dataTable.rowsFound`.
