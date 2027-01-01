---
'@officina/ui': patch
---

Fixes found by looking at every stable component in light, dark and right-to-left:

- `Switch`: the thumb no longer leaves the track in right-to-left text, and the
  track is visible when the switch is off.
- `Slider` and `RangeSlider`: the thumbs are visible in the dark theme, focus is
  clearer, and they run right to left where the text does.
- `Select` shows an arrow.
- `Drawer` slides in from the side it opens on in right-to-left text.
- The calendars' month arrows and arrow keys follow the text direction, and
  `TimePicker` keeps hours before minutes.
- The selected day in a calendar is readable, the first and last day of a range are
  marked, and the range calendar has the width it needs.
- Focus rings that were too faint to see are solid.
- `CommandPalette` opens with focus in the search field: typing did nothing until it was
  clicked. It has translatable section names and says when nothing matches.
- `InputGroup`, `TimePicker` and `DateRangePicker` have the border of the other
  form fields, with enough contrast.
