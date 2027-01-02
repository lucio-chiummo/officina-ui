---
'@officina/ui': patch
'@officina/charts': patch
'@officina/data-grid': patch
'@officina/editor': patch
'@officina/scheduler': patch
---

Data that is missing or wrong no longer breaks the page:

- An invalid date, such as `new Date('')`, counts as no date in `DatePicker`, `DateRangePicker`, `DateTimePicker`, `DateTimeRangePicker`, `MultiViewCalendar`, `DateRangeFilter` and `GanttChart`. `Calendar` and `Scheduler` open on today for an invalid `defaultDate`. All of them crashed.
- `GanttChart` shows an item whose end is before its start as one day.
- `QRCode` says so when its text is too long for a code, instead of crashing.
- `Dropdown` and `Menu` make a button of a trigger that is only text or several elements.
- `CodeEditor` shows a language that it does not know as plain text.
- `SankeyChart` leaves out flows that go in a circle or to a node that is not there. ECharts threw on them.
- `Progress`, `CircularProgress`, `Meter`, `Gauge` and `GaugeChart` show `NaN`, such as 0 of 0, as 0. `NumberInput` and `CurrencyInput` show it as empty.
- `Sparkline` draws the values around a missing one. Before, one `NaN` removed the whole line.
- `ActionSheet`, `ContextMenu`, `DateRangePicker` presets, `NavigationMenu`, `RowActions` and `SpeedDial` can have two entries with the same label.
