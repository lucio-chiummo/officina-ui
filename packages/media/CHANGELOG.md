# @officina/media

## 0.4.0

### Minor Changes

- 90d5c0e: `ImageCropper` now crops. It used to pass the original image to `onCrop`, whatever
  the user selected. The result has the image's full resolution, and the first
  selection has the shape `aspect` asks for. New props: `outputType` for JPEG or WebP
  instead of PNG, and `onError` for images that cannot be read, which used to fail
  silently.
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

- 74f08cb: Keyboard focus shows where it did not: on `Scrollbar`, `Player`, the custom color of
  `SwatchPicker`, the days above the week in `Scheduler`, and, in Windows contrast themes,
  `PhoneInput` and `CodeEditor`. Focus on the selected color of `SwatchPicker` looks different from
  the selection.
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

- 48a86a8: - `Editor`: a link to `example.com` leads there, not to a page of your own site, and an email address opens a new message. With nothing selected, the button adds the address as text.
  - `ImageLightbox` stays on its slide when the page around it renders again.
  - `FileUpload` with a `name`: the form gets dropped files too, so a `required` field accepts them, and no files that were rejected.
  - `NotificationCenter` puts a notification with an unreadable date last, without a time. Before, it showed "NaN" and could mix up the order.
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
