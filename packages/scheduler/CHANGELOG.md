# @officina/scheduler

## 0.4.0

### Minor Changes

- c5a79cd: The add-on packages work better with the keyboard and with screen readers:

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

- c4b018c: Date components take any language.

  - `DatePicker` and `MultiViewCalendar` take a date-fns `locale`, as
    `DateRangePicker` already did.
  - `Calendar` and `Scheduler` take a date-fns `locale`, and `Scheduler` takes
    `messages` for its toolbar labels. They were fixed to US English.
  - `DatePicker` shows dates as "Jan 1, 2026" instead of "2026-01-01". It showed
    the UTC date, which is the day before near midnight in time zones east of UTC.
    Update tests that look for the old text.
  - `CurrencyInput` uses the user's locale for the currency symbol when you pass no
    `locale`, as its docs said. It used `en-US`.

- 8124cbb: New `OfficinaProvider` (`@officina/ui/officina-provider`) sets the language of
  every component, in every package, in one place:

  - `messages` translates the text components show or announce by themselves,
    about 200 pieces, such as "Next page" or "No results". What you leave out stays
    in English, and props such as `placeholder` still win.
  - `locale` sets number, currency and time formats; `dateLocale` the date-fns
    locale of date pickers and calendars.
  - `nonce` goes on the `<style>` tags `Editor` and `CodeEditor` insert, so they
    work under a strict content security policy.

  `englishMessages` lists every piece of text, as a starting point for a
  translation. The filter operators and date periods of the data grid filters are
  translatable too.

- 3c19db0: The last two features that needed a mouse or touch work with the keyboard. In `Scheduler` with
  `onSlotSelect`, the arrow keys move between the empty slots, and Enter chooses one.
  `CandlestickChart` with `showZoom` has two sliders for the first and last date shown, which appear
  when they get the focus. Translations need the new texts `calendar.selectSlot`, `chart.firstShown`
  and `chart.lastShown`.

  The time slots of `Calendar` and `Scheduler` are 24 pixels high, not 20, which makes the day and
  week views about a fifth taller inside.

- 2cb9d93: **Breaking:** components with large dependencies moved out of `@officina/ui` into
  `@officina/charts`, `@officina/data-grid`, `@officina/editor`, `@officina/media`
  and `@officina/scheduler`. Installing `@officina/ui` no longer brings in ECharts,
  Tiptap, CodeMirror, jsPDF, react-big-calendar or react-player.

  - Rewrite your imports with `npx @officina/ui@latest src`. It also lists the
    packages to install, and the files to change by hand.
  - Upgrade `@officina/ui` in the same step, and keep all `@officina` packages at the
    same version. With an older `@officina/ui`, the new packages have no styles.
  - `@tanstack/react-table` is now a peer dependency of `@officina/data-grid` only.
  - The styles of every package stay in `@officina/ui/styles.css`.

### Patch Changes

- fc6bfa8: Accessibility fixes found by scanning every docs demo with axe-core:

  - `Calendar` and `Scheduler` take their colours from the design tokens. In the
    dark theme their toolbar text had 1.5:1 contrast.
  - `CodeEditor` with `theme="auto"` now follows the Officina theme of the page,
    with colours from the design tokens; it followed the operating system, and
    some highlight colours failed contrast. Its editable area has a name.
  - `CodeBlock` highlights with the design tokens, in the light and dark theme.
  - `Scrollbar` draws light handles in the dark theme; they were black. Its
    content and `VirtualList` can be scrolled with the keyboard.
  - `Stepper` steps, `SortableList` handles and the empty `DateRangePicker` have a
    name. `Rating` stars leave the value to the slider.
  - `Combobox`, `TagInput` and `MentionInput` take `aria-label`, `MentionInput`
    also `id` and `aria-describedby`; `PhoneInput` puts `aria-label` on its input.
  - `ListDivider` no longer breaks the list it sits in. Carousel dots are 24 px
    targets. `NumberInput` steppers leave the tab order, like the browser's own.
  - `ErrorState` text, the `AvatarStack` overflow count and `Barcode` pass
    contrast in the dark theme; barcodes are always black on white.

- 74f08cb: Keyboard focus shows where it did not: on `Scrollbar`, `Player`, the custom color of
  `SwatchPicker`, the days above the week in `Scheduler`, and, in Windows contrast themes,
  `PhoneInput` and `CodeEditor`. Focus on the selected color of `SwatchPicker` looks different from
  the selection.
- e343d1e: Data that is missing or wrong no longer breaks the page:

  - An invalid date, such as `new Date('')`, counts as no date in `DatePicker`, `DateRangePicker`, `DateTimePicker`, `DateTimeRangePicker`, `MultiViewCalendar`, `DateRangeFilter` and `GanttChart`. `Calendar` and `Scheduler` open on today for an invalid `defaultDate`. All of them crashed.
  - `GanttChart` shows an item whose end is before its start as one day.
  - `QRCode` says so when its text is too long for a code, instead of crashing.
  - `Dropdown` and `Menu` make a button of a trigger that is only text or several elements.
  - `CodeEditor` shows a language that it does not know as plain text.
  - `SankeyChart` leaves out flows that go in a circle or to a node that is not there. ECharts threw on them.
  - `Progress`, `CircularProgress`, `Meter`, `Gauge` and `GaugeChart` show `NaN`, such as 0 of 0, as 0. `NumberInput` and `CurrencyInput` show it as empty.
  - `Sparkline` draws the values around a missing one. Before, one `NaN` removed the whole line.
  - `ActionSheet`, `ContextMenu`, `DateRangePicker` presets, `NavigationMenu`, `RowActions` and `SpeedDial` can have two entries with the same label.

- a28ffe0: `Scheduler` makes an event last all day when it is dragged to the row for all-day events, and gives an
  all-day event one hour when it is dragged to a time. Before, it jumped back to where it was.
- 3c8b77e: `DataTable` and `DataGrid`:

  - Short tables sort as people read them, in the language of the provider: "apple" before "Zebra", 9 before "10". Empty cells stay together, after the others, where they mixed up the order.
  - The search finds text in a column whose first cell is empty.
  - Another `pageSize` takes effect, and the header of a group of columns is as wide as the group.
  - `onServerQueryChange` is called once for each query, and `onChange` of `useFilters` once for each change. An app that wrote `fields` in its component and kept the query in state rendered forever.
  - When rows are added while someone edits a cell of `DataGrid`, the text goes to the row that was opened. With the new `getRowId` the field stays on it too. `editableColumns` accepts nested keys such as `owner.name`.
  - Exports of all or the selected rows have the order of the table. Dates no longer have quotation marks, an invalid one no longer stops the export, and very small negative numbers stay numbers in CSV.
  - "Is empty" and "is not empty" reach a server in the `graphql-where` dialect.

  `Scheduler` keeps the time of an event that is dragged to another day or resource: some hours lost 30 minutes. `Scheduler` and `Calendar` open on the first of their `views` when the default view is not among them, where they crashed.

  Charts:

  - A long legend is one row with arrows, where it covered the chart.
  - `CandlestickChart` draws a bar for the smallest volume, and its tooltip is in the language of the provider.
  - A click no longer moves a `TreemapChart` out of view.
  - `GaugeChart` rounds values such as 100 / 3, which did not fit.

- ab306db: - No more hydration errors when the server is in another time zone or language than the reader: `AnimatedNumber`, `DatePicker`, `DateRangePicker`, `DateTimePicker`, `GanttChart`, `DateRangeFilter`, `Calendar` and `Scheduler`.
  - Calendars mark the day of the reader as today, also on a page that was built days ago, and forms send the reader's date.
  - `Calendar` and `Scheduler` draw their grid in the browser only. The server cannot know the day and hour of the reader.
  - `OnboardingTour` no longer leaves event listeners on the page. This needs `driver.js` 1.14.
- Updated dependencies [fc6bfa8]
- Updated dependencies [7c19b0a]
- Updated dependencies [c5a79cd]
- Updated dependencies [24a000e]
- Updated dependencies [c65d8a0]
- Updated dependencies [5246a19]
- Updated dependencies [2d81ae5]
- Updated dependencies [6f1aaee]
- Updated dependencies [6c3104a]
- Updated dependencies [bb5c0bf]
- Updated dependencies [5a9de72]
- Updated dependencies [cf6b5b3]
- Updated dependencies [6df3e5b]
- Updated dependencies [3c905e3]
- Updated dependencies [abb8b4f]
- Updated dependencies [8d4860c]
- Updated dependencies [70539de]
- Updated dependencies [a287f05]
- Updated dependencies [7f6590e]
- Updated dependencies [fdb54bc]
- Updated dependencies [3c8db56]
- Updated dependencies [cfe6718]
- Updated dependencies [7f6590e]
- Updated dependencies [fb24ab0]
- Updated dependencies [47b2a9c]
- Updated dependencies [598d027]
- Updated dependencies [74f08cb]
- Updated dependencies [b069cdb]
- Updated dependencies [9423c94]
- Updated dependencies [7d2e2d7]
- Updated dependencies [058144c]
- Updated dependencies [a58f39c]
- Updated dependencies [48a86a8]
- Updated dependencies [09ebce7]
- Updated dependencies [33522db]
- Updated dependencies [c4b018c]
- Updated dependencies [0b512ec]
- Updated dependencies [7f6590e]
- Updated dependencies [e343d1e]
- Updated dependencies [8124cbb]
- Updated dependencies [88a8ee9]
- Updated dependencies [21f9e2d]
- Updated dependencies [799b4f2]
- Updated dependencies [3c19db0]
- Updated dependencies [ac40c02]
- Updated dependencies [c0c8699]
- Updated dependencies [2cb9d93]
- Updated dependencies [212aa16]
- Updated dependencies [ab306db]
- Updated dependencies [4c202dd]
- Updated dependencies [440ed3d]
- Updated dependencies [a28ffe0]
- Updated dependencies [a1fb632]
  - @officina/ui@0.4.0
