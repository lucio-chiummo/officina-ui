---
'@officina/ui': patch
'@officina/scheduler': patch
'@officina/data-grid': patch
---

- No more hydration errors when the server is in another time zone or language than the reader: `AnimatedNumber`, `DatePicker`, `DateRangePicker`, `DateTimePicker`, `GanttChart`, `DateRangeFilter`, `Calendar` and `Scheduler`.
- Calendars mark the day of the reader as today, also on a page that was built days ago, and forms send the reader's date.
- `Calendar` and `Scheduler` draw their grid in the browser only. The server cannot know the day and hour of the reader.
- `OnboardingTour` no longer leaves event listeners on the page. This needs `driver.js` 1.14.
