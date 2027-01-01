---
'@officina/ui': minor
'@officina/charts': minor
'@officina/data-grid': minor
'@officina/editor': minor
'@officina/scheduler': minor
---

The add-on packages work better with the keyboard and with screen readers:

- `Scheduler` and `Calendar`: events are buttons in every view, with their date
  in the name. Enter and Space select them. The popup of hidden events takes the
  focus, closes on Escape and gives the focus back.
- `CodeEditor` tells people how to leave it: Escape, then Tab.
- `Editor` toolbar buttons say whether their format is on.
- Charts have a name, which you can set with `aria-label`, and a hidden table
  with their data.
- `FacetedFilter` says which options are on. The controls of `RangeFilter` have
  names.
- Removing a filter from `FilterChips`, `FilterBuilder` or `FilterBar` no longer
  loses the focus.
