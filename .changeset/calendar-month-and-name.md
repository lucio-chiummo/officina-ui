---
'@officina/ui': patch
'@officina/data-grid': patch
'@officina/a2ui': patch
---

`MultiViewCalendar` and `DateRangeFilter` open on the month of their value, not on today's.
`DatePicker` takes an `aria-label`, and screen readers read the chosen date after it. `DateInput`
in A2UI now uses the name that the agent gives for screen readers, and has its date read too.
