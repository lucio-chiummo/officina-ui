---
'@officina/ui': patch
'@officina/editor': patch
'@officina/media': patch
'@officina/scheduler': patch
---

Keyboard focus shows where it did not: on `Scrollbar`, `Player`, the custom color of
`SwatchPicker`, the days above the week in `Scheduler`, and, in Windows contrast themes,
`PhoneInput` and `CodeEditor`. Focus on the selected color of `SwatchPicker` looks different from
the selection.
