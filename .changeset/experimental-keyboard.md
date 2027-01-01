---
'@officina/ui': minor
---

Keyboard and screen reader fixes for experimental components and the last beta ones:

- `SpeedDial` is a menu: the arrow keys move in it, Escape closes it, and its hidden actions are
  no tab stops.
- `Window` takes focus when it opens and gives it back. It has a button to move it, and it can be
  resized with the arrow keys.
- `KanbanBoard` cards move between columns with the arrow keys. Links and buttons in a card work.
- `SortableList` moves an item by one place for each arrow key, not by 25 pixels.
- `SignaturePad` has a name and a field for a typed name. The line follows the pointer when the
  pad is not 640 pixels wide, and touch does not scroll the page.
- `OnboardingTour` no longer starts again each time the app renders, or calls `onClose` when the
  app stops it. Its buttons can be translated.
- The handle of `ResizablePanels` has a name.

Text about moving items is in the language of `OfficinaProvider`.
