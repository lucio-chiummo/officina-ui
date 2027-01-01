---
'@officina/ui': minor
'@officina/scheduler': minor
---

Date components take any language.

- `DatePicker` and `MultiViewCalendar` take a date-fns `locale`, as
  `DateRangePicker` already did.
- `Calendar` and `Scheduler` take a date-fns `locale`, and `Scheduler` takes
  `messages` for its toolbar labels. They were fixed to US English.
- `DatePicker` shows dates as "Jan 1, 2026" instead of "2026-01-01". It showed
  the UTC date, which is the day before near midnight in time zones east of UTC.
  Update tests that look for the old text.
- `CurrencyInput` uses the user's locale for the currency symbol when you pass no
  `locale`, as its docs said. It used `en-US`.
