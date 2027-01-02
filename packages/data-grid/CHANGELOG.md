# @officina/data-grid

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

- 058144c: Keyboard and screen reader fixes:

  - `DataGrid`: **`onCellChange` now reports the row's index in `data`.** After
    sorting, paging or filtering it reported the position on screen, so an edit
    could be saved to the wrong row. If your handler converts the position to a row
    itself, remove that. Columns can be sorted, and cells edited with
    Enter or F2, without a mouse.
  - `DataTable` and `DataGrid` announce the sort direction, and "Page 1 of 3" can be
    translated (`common.pageOf`). So can the default labels of `Progress`, `Sparkline`,
    `MultiColumnCombobox` and `DropDownTree`, and the hint of `AIPrompt`.
  - `Popover`, and with it the date, time and filter popups, is announced as a dialog
    named after its button. It said it was a menu. Tests that look for the role
    `menu` need `dialog`.
  - `DatePicker` and `DateRangePicker` open on the month of the selected
    date, with focus on that day, or on today. They always opened on the current month.
    Picking a single date closes the calendar.
  - `ToggleGroup` with `type="single"` works as a radio group: one tab stop, and the
    arrow keys select.
  - `ConfirmDialog` has the role `alertdialog`, reads out its description, and opens
    with focus on Cancel.
  - `SearchInput` gives focus back to the field when it is cleared.
  - `FileUpload` is announced once instead of twice.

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

- 21f9e2d: Fixes for people who use a keyboard or a screen reader:

  - `Popover`, `DatePicker`, `TimePicker`, `ColorPicker` and `NotificationCenter` can be used with Tab
    inside a `Modal`. Their popups are now placed in the modal, not at the end of the page.
  - Escape closes one layer at a time.
  - `DataTable` rows with `onRowClick` can be reached with Tab and opened with Enter. Row checkboxes
    say which row they are for.
  - The previous and next buttons of `Pagination`, `DataTable` and `DataGrid` keep their focus on the
    first and last page. They have `aria-disabled` there, not `disabled`.
  - `DatePicker` with a label also says the chosen date, and `TimePicker` also says its label.
    Tests that look for these buttons by their whole name need the new one: "Due date Jan 1, 2026"
    and "Start: 09:30".
  - A selected `ListItemButton` has `aria-current`.

  Two things now work as documented:

  - A click outside a `Modal` calls `onClose`.
  - `TimePicker` with `hour12` shows AM and PM, and lets people choose. `hours` is 0 to 23.

- abb8b4f: Tables whose rows change:

  - `DataTable` keeps the chosen rows when a filter hides or moves others. Before, the selection stayed at the same positions, so other rows were selected, reported and exported. The new `getRowId` also keeps it when rows are added, removed or reordered. The box that selects the page shows when only some rows are chosen.
  - `DataGrid` and `DataTable` stay on the page when a cell is edited or the data is refreshed. They go to the first page for another search, filter or order, and to the last one when the rows of the page are gone.
  - `DataGrid` no longer calls `onCellChange` for a cell that was opened and left as it was, which turned numbers into text.
  - Exports include columns with an `accessorFn`, nested keys such as `owner.name`, and the columns inside a group.
  - Filters keep the state that a router has in the browser history, and saved views keep the `#` part of the address. `SavedViews` works when the browser blocks storage.
  - Every control of a filter condition has a name for screen readers.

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

- 5a9de72: `MultiViewCalendar` and `DateRangeFilter` open on the month of their value, not on today's.
  `DatePicker` takes an `aria-label`, and screen readers read the chosen date after it. `DateInput`
  in A2UI now uses the name that the agent gives for screen readers, and has its date read too.
- 7f6590e: Components do what their docs say:

  - `Accordion` with `allowMultiple={false}` closes its own open panel. Before, the
    open panel stayed open. It leaves other accordions on the page, and nested ones,
    alone. Clicking the open panel closes it.
  - `Avatar` shows the initials when the image fails to load.
  - `ResizablePanels` keeps the sizes the user chose in `localStorage` when you pass
    `autoSaveId`.
  - `Rating` draws half stars. With `precision={0.5}`, a click on the first half of a
    star sets a half.
  - `TagInput` splits pasted text, such as `a, b`, into separate tags. It joined them.
    Tags that are not valid, or over `maxTags`, stay in the field.
  - `RowActions` renders an action with an `href` as a link.
  - `Editor` shows its `placeholder`.
  - `DateRangeFilter` shows its `placeholder`, and uses the language of
    `OfficinaProvider`.

- fdb54bc: - A double click on the confirm button of `ConfirmDialog`, or on an item of `Dropdown`, `Menu`, `SplitButton` and `ActionMenu`, runs the action once. It ran twice, because both stay under the pointer while they fade out.
  - `SavedViews` with a `storage` no longer replaces the stored views when someone saves before they are loaded: its button waits for them. It shows a toast when loading, saving or copying the link fails.
  - `SavedViews` with a `storageKey` no longer crashes when the browser blocks storage.
  - `ExportToolbar` says when an Excel or PDF file could not be made, such as when its code does not load.
- 3c8db56: Excel and JSON exports keep every column: two columns with the same header became one, and headers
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

- 598d027: Date filters keep the days that people pick. East of Greenwich, a range came out a day early, and
  rows with a time on its last day were left out. "Today" is now the calendar day, not the last 24
  hours, and `before` and `after` mean before and after the whole day. Filter chips write dates and
  periods in the language of the provider.

  CSV exports put a `'` before text that a spreadsheet would run as a formula; `toCsv` takes
  `{ escapeFormulas: false }` to leave it. Downloads open in Excel with accents intact. A column
  whose `value` returns nothing no longer exports the raw field instead.

  The checkboxes of `ColumnsToggle` have names and their text can be clicked. `Checkbox` tells screen
  readers when it is partly checked. `useWindowSize` no longer causes hydration warnings.

- 48bb450: - A broken filter link no longer crashes the page: all rows show.
  - Groups of filters keep their logic up to 10 levels deep. Before, the third level was flattened, so `FilterGroupEditor` with `maxDepth={3}` showed the wrong rows.
  - Filters match cells that hold a list, such as tags: "is any of" finds rows with one of the values, and "is none of" those without.
- a58f39c: Keyboard access for widgets that had only the role of one:

  - `TreeView` and `DropDownTree` are one tab stop. The arrow keys move, open and close.
  - `ContextMenu` takes focus when it opens, has arrow keys, and gives focus back.
  - `SplitButton` opens the same menu as `Dropdown`.
  - `SwatchPicker` and `Toolbar` have arrow keys, and `MultiColumnCombobox` tells screen readers
    which row is active.
  - `Tabs` and `RadioGroup` follow the reading direction in right-to-left text.
  - The handles of `ImageCropper` are translated.

  `TreeView`, `Toolbar` and `ContextMenu` accept an `aria-label`.

  If your tests look for these by role: a tree row is now the `treeitem` itself instead of a
  `button` inside one, and pinned views in `SavedViews` are buttons, no longer tabs.

- 7f6590e: Text that was always in English can be translated, and is in the German and Arabic
  translations: in `NotificationCenter`, `Wizard`, `InfiniteScroll`, `AsyncSelect`,
  `SavedViews`, `GanttChart`, `CountdownTimer` and the list buttons of `Editor`.
  A complete translation of your own, typed as `OfficinaMessages`, needs the new keys.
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

- de7c0d3: Security: `toQueryParams` leaves out conditions on fields that are not in `fields`,
  or with an operator the field does not allow. It put any field name into the query,
  so a crafted filter link could add conditions of its own. `DataTable`, `DataGrid`
  and `useFilters` already checked this. The MCP server escapes backslashes in its
  tables.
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
- a28ffe0: Enter no longer sends, adds or chooses anything while an input method for Japanese, Chinese or Korean
  is composing a word, in `Chat`, `TagInput`, `MentionInput`, `MultiSelect`, `Combobox`,
  `MultiColumnCombobox` and the cells of `DataGrid`.

  `Field` shows the errors of nested fields such as `address.city`, and tells screen readers that a
  field is required. The components it holds, such as `Combobox`, `TagInput` and `DatePicker`, now look
  invalid when it shows an error. `CheckboxGroup` submits its checked options under `name`, as
  documented, and `Checkbox` takes a `value`.

  `MentionInput` adds mentions anywhere in the text, finds names with accents, closes when the focus
  leaves, and stays closed in email addresses. "Select all" in `MultiSelect` skips disabled options.
  `Chip` with both `interactive` and `onRemove` renders two buttons side by side: `className` is on the
  element around them, the other props on the first one.

  `AnimatedNumber` announces the value only, as text and not as `aria-label`, and continues from the
  number it shows when the value changes early. `Window` can be dragged on touch screens and stays in
  reach. `Rating` no longer scrolls the page, `Meter` reports fractions, `Carousel` counts stops when
  it scrolls several slides, and `Ripple` leaves nothing behind for people who ask for less motion.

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
