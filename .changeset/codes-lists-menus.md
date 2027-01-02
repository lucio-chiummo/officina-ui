---
'@officina/ui': patch
---

`Barcode` draws a real barcode, in Code 128. Before, no scanner could read it. It is wider now: set
`barWidth` to 1 for about the old width. A value with characters that Code 128 does not have, such
as "é", is shown as text only.

`AsyncSelect` shows every option the server returns, where it hid those whose label did not match
the typed text. It keeps the label of the chosen option after another search, and takes
`selectedOption` for a value that is set from the start.

Lists: rows of `VirtualList` that are taller than `estimateSize` no longer overlap. `InfiniteScroll`
does not load a page on every render when `onLoadMore` is written inline. Items at the end of a long
`AnimatedList` come and go at once, not seconds later. `TransferList` does not add an item twice.

Menus: `Dropdown`, `ActionMenu` and `RowActions` call the `onClick` of an item that has an `href`.
`SplitButton` disables its menu too, keeps its `className`, and has two parts of the same height when
small. `Megamenu` closes when a link is followed. `NavigationMenu` takes an `aria-label`, and its
default name is translated. `CommandPalette` keeps actions with the same label apart, opens with Caps
Lock on, and leaves Ctrl+Shift+K to the browser. An `Accordion` that allows one open panel starts
with one.

Fields: `Select` with `multiple` or `size` is as high as its list, and shows `aria-invalid`.
`SearchInput` has no clear button when it is disabled or read-only.

Small charts: bars of `Sparkline` and `StatCard` are right for zero and negative values, and a
`Sparkline` with one value draws a line. `StatCard` shows `hint` next to `delta`. `Gauge` says its
formatted value to screen readers, and `GanttChart` the dates of each bar. `Progress` shows no "NaN%".

Text: `CodeBlock` keeps the indentation of the first line, aligns its line numbers, and scrolls with
the keyboard. `Shortcut` gives no hydration warning on Apple devices, and accepts the plus key, as in
"mod++". Screen readers hear the label of a `Separator`.

Hooks: `usePagination` goes back at the first click after the list became shorter. `useKeyPress` no
longer stays pressed when Shift is released first. `useClickOutside` and `ClickAwayListener` run once
for a tap, also with an inline handler. `useIntersection` gives the latest state after a fast scroll.
