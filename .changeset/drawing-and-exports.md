---
'@officina/ui': patch
'@officina/data-grid': patch
'@officina/media': patch
---

Excel and JSON exports keep every column: two columns with the same header became one, and headers
that are numbers, such as years, moved to the front in Excel. An export without rows has its headers.

`SignaturePad` draws a dot for a tap, and its picture has dark ink in the dark theme too, where it
was light and could not be seen on paper. `onChange` comes after each stroke, and gives an empty
string when the signature is cleared, so that a form can require one. Handles of `SortableList` and
`KanbanBoard` work on touch screens. `ImageLightbox` takes its texts from `OfficinaProvider`.

`Tooltip` keeps the description its trigger already has, and shows no empty bubble. `Popper` works
inside a `Modal`. `Portal` mounts its children once. `TextareaAutosize` shows all its `maxRows`,
without a scrollbar before that, and adapts when its width changes. `QRCode` has the light margin
that scanners need. `MotionPreset` only fades for people who ask for less motion. `ToggleButton` and
`CopyButton` pass on their `ref`.
