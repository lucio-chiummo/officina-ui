---
'@officina/data-grid': patch
'@officina/ui': patch
---

Date filters keep the days that people pick. East of Greenwich, a range came out a day early, and
rows with a time on its last day were left out. "Today" is now the calendar day, not the last 24
hours, and `before` and `after` mean before and after the whole day. Filter chips write dates and
periods in the language of the provider.

CSV exports put a `'` before text that a spreadsheet would run as a formula; `toCsv` takes
`{ escapeFormulas: false }` to leave it. Downloads open in Excel with accents intact. A column
whose `value` returns nothing no longer exports the raw field instead.

The checkboxes of `ColumnsToggle` have names and their text can be clicked. `Checkbox` tells screen
readers when it is partly checked. `useWindowSize` no longer causes hydration warnings.
