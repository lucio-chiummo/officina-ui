---
'@officina/ui': patch
---

- Controls with a `name` send their value with a form. `DatePicker`, `DateTimePicker` and `MultiSelect` sent nothing, and `TagInput` sent unfinished text instead of its tags. Dates are sent as `2026-01-31` and `2026-01-31T09:30`; a range, several tags and several options are one entry each.
- `Combobox` and `AsyncSelect` send the value of the option. Before, they sent its label.
- A `required` `TagInput` no longer blocks the form once it has tags.
- The page behind an open `Modal` or `Spotlight` no longer scrolls.
