---
'@officina/scheduler': patch
---

`Scheduler` makes an event last all day when it is dragged to the row for all-day events, and gives an
all-day event one hour when it is dragged to a time. Before, it jumped back to where it was.
