---
'@officina/ui': patch
'@officina/scheduler': minor
'@officina/charts': minor
---

The last two features that needed a mouse or touch work with the keyboard. In `Scheduler` with
`onSlotSelect`, the arrow keys move between the empty slots, and Enter chooses one.
`CandlestickChart` with `showZoom` has two sliders for the first and last date shown, which appear
when they get the focus. Translations need the new texts `calendar.selectSlot`, `chart.firstShown`
and `chart.lastShown`.

The time slots of `Calendar` and `Scheduler` are 24 pixels high, not 20, which makes the day and
week views about a fifth taller inside.
