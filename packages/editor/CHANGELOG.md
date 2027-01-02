# @officina/editor

## 0.4.0

### Minor Changes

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

- 24a000e: - `Player` no longer pauses, and no longer resets volume and speed, when the page around it
  renders again. It shows its `poster`, which was ignored.
  - `ImageCropper` selects the new shape when `aspect` changes, and transparent parts become white
    in a JPEG, not black.
  - `Editor` and `CodeEditor` start their undo history again when the app sets another value. Undo
    used to bring back the content from before, or empty a document that had just loaded. The
    cursor of `Editor` stays where it is when the app stores the same content in other words, as a
    sanitizer does.
  - `AIConversation` lets people scroll up in small steps while an answer streams. A call that the
    user refused stays refused when the agent answers it, and a subagent whose start arrives twice
    shows once.
  - `check_usage` reads code in a Markdown fence. It used to check nothing and find no problems.
    `get_component` describes the functions and hooks that `search_components` finds, and a search
    for "tooltips" finds `Tooltip`.
  - `useHover`, `useFocus`, `useMeasure`, `useResizeObserver`, `useIntersection` and
    `useEventListener` notice an element that mounts after the component.
  - `useClickOutside` works in a shadow root, and knows a press that removes what was pressed.
  - `useIdleTimeout` counts the mouse wheel over a scroll area, and a new `timeout` no longer calls
    `onActive`. `useHotkeys` no longer fails when a browser fills in a form, and ignores keys of an
    input method. `useInfiniteScroll` and `useKeyPress` no longer miss changes.
- 6c3104a: New package `@officina/ai`, in beta: `AIConversation` shows a conversation with an
  AI assistant, with streamed Markdown answers, progress steps, tool calls, approval
  cards, sources and ratings. It labels generated content, tells people they are
  talking to an AI, and reads answers to screen readers sentence by sentence. Links
  and images in answers only work for domains you allow.

  In `@officina/ui`:

  - `AIPrompt` keeps its field usable and focused while an answer is on its way.
  - `Chat` announces new messages to screen readers and can be scrolled with the
    keyboard. "Failed" on a message is now the translatable "Not sent".
  - `Markdown` and `Editor` keep the styles of links, lists and headings inside an app's
    `not-prose` container.

- a28ffe0: Charts drop a series, legend, volume or zoom slider that is taken away, where they kept drawing it.
  `WaterfallChart` draws the steps after a `total` from that total, where they started again from zero,
  and steps that cross zero in the right place; its tooltip shows the signed value,
  and `decrease` goes down without a minus sign. `ScatterChart` shows the name of a point, keeps the
  size of points in the same place, and no longer puts axis labels into the tooltip as HTML.
  `HeatmapChart` tells negative values apart. Tooltips stay inside the chart, and charts do not animate
  for people who ask for less motion.

  The link button of `Editor` shows the address of the link at the cursor, and removes the link when
  the address is emptied.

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

- 74f08cb: Keyboard focus shows where it did not: on `Scrollbar`, `Player`, the custom color of
  `SwatchPicker`, the days above the week in `Scheduler`, and, in Windows contrast themes,
  `PhoneInput` and `CodeEditor`. Focus on the selected color of `SwatchPicker` looks different from
  the selection.
- 48a86a8: - `Editor`: a link to `example.com` leads there, not to a page of your own site, and an email address opens a new message. With nothing selected, the button adds the address as text.
  - `ImageLightbox` stays on its slide when the page around it renders again.
  - `FileUpload` with a `name`: the form gets dropped files too, so a `required` field accepts them, and no files that were rejected.
  - `NotificationCenter` puts a notification with an unreadable date last, without a time. Before, it showed "NaN" and could mix up the order.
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
