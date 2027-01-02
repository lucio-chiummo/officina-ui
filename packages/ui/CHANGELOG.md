# @officina/ui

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

- c65d8a0: `@officina/ui` now ships data and a skill for coding agents in `agent/`: every
  component's import path, props and examples, and the design tokens. `@officina/mcp`
  serves it. `@officina/ui/package.json` is now exported too.

  The API tables in the docs now list the allowed values of props such as `align`
  and `gap`, instead of `enum`.

- 2d81ae5: `@officina/ai` and `@officina/a2ui` hold up against more of what an agent can send:

  - Markdown and data that are nested too deep no longer freeze or crash the page.
  - `'self'` in `linkDomains` and `imageDomains` no longer allows addresses such as
    `https:example.com`, which lead to another site from pages without HTTPS.
  - An approval card warns when the agent does not say which call it is for, and shows
    arguments as written when JavaScript would round them.
  - Events that arrive late or twice no longer add answers, and agent updates no longer
    take the focus from a field, wipe what the user entered or delete a list row.
  - `checkA2UIMessage` also finds wrong paths, components in themselves and fields that
    store their value nowhere.
  - Long answers stream faster, because only the part that grows is read again.

  In `@officina/ui`:

  - `NumberInput` lets users type a number whose first digits are outside of `min` and
    `max`, such as 25 with a minimum of 10. It is corrected when they leave the field or
    press Enter, and until then `onChange` is not called. Before, every key was corrected.
  - `RadioGroup`, `Checkbox` and `Switch` take `aria-describedby`, and `RadioGroup` and
    `Checkbox` also `aria-label`. An `aria-label` now wins over the visible `label` of a
    `Switch`.
  - Items of `Tabs` can have an `id`, which keeps their content when the label changes.
  - `Tabs` and `DescriptionList` no longer mix up items with the same name.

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

- bb5c0bf: Keyboard and screen reader fixes for beta components:

  - `Spotlight` keeps focus inside, gives it back when it closes, and has a name.
  - `TreeList` is one tab stop. The arrow keys move between rows and open branches, and Enter calls
    `onRowClick`.
  - `HoverCard` may hold links and buttons: Tab and the mouse can reach them. Its role is `dialog`,
    not `tooltip`.
  - `Carousel` works in right-to-left text, hides the slides that do not show from the keyboard, and
    says which slide was chosen.
  - `AIPrompt` says when an answer is being written and when it is ready.
  - `FileItem` says its progress. Removing a file moves focus to the next one.
  - `Wizard` moves focus to the step it shows and says its name. Its buttons keep focus while
    `onNext` runs, and a second press does nothing.
  - `NotificationCenter` says which notifications are unread, and keeps focus when "Mark all read"
    or "Clear" goes away.
  - `TagInput` keeps focus when a tag is removed. Its suggestions work with the arrow keys, and
    screen readers hear its errors.
  - The buttons of `FileItem` and `CopyField` say what they are for, such as "Remove report.pdf" and
    "Copy API key". Update tests that look for "Remove", "Retry" or "Copy".

- 6df3e5b: Every component is now labelled stable, beta or experimental, in the docs and in
  the agent data. `@officina/mcp` shows the label, lists stable components before
  similar ones, and warns when code imports an experimental component. The Support
  page says what each label promises.
- 3c905e3: Accessibility, from an audit against WCAG 2.2 AA:

  - Keyboard focus and selected, checked, current and active states show in Windows
    contrast themes. They were drawn with shadows and background colors, which those
    themes remove.
  - `Accordion`, `ToggleGroup` and the panel of `Tabs` show keyboard focus.
  - The active option of `Combobox`, `MultiColumnCombobox`, `MultiSelect`,
    `MentionInput` and `CommandPalette` has a thin line around it. Gray alone was too
    faint.
  - Invalid fields get a clear red ring when they have focus.
  - `Popover`, and the calendars and menus in it, scroll when they are taller than the
    window.
  - `Stepper` wraps on narrow screens instead of being cut off.
  - `Tooltip` stays open while the pointer moves to it slowly.
  - The `pulse` of `StatusLabel` and `StatusDot` stops after four seconds.
  - Nothing slides or grows for people who ask their system for less motion.

- abb8b4f: Corrections while typing, and steps that change:

  - `MaskedInput` keeps the caret where the text is corrected. Before, it went to the end.
  - `AsyncSelect` searches once the person stops typing, by default after 200 ms (`debounceMs`), and says when a search fails (`errorMessage`). Before, it searched for every letter, and a failed search looked like one without results.
  - `DateTimePicker` takes `label`, `id`, `name`, `disabled`, `invalid`, `className`, the `aria-` props of a field and a ref.
  - `Wizard` goes to a step that `onNext` has just added, and shows the last step when the open one is removed.
  - `Pagination` shows the page number where dots would hide only that page.

- 8d4860c: **Breaking:** all CSS classes now carry an `oui:` prefix, so they cannot clash with
  your app's Tailwind or Bootstrap.

  - Classes you pass through `className` now always win over a component's own
    styles, including its dark and hover styles.
  - If you use Tailwind, remove the `@source` line that points at `@officina/ui`.
  - If you do not use Tailwind, utility classes such as `p-4` no longer come with
    `styles.css`. Use your own classes instead.
  - If you render components inside Tailwind Typography's `prose`, wrap them in
    `not-prose`.
  - Tests or CSS that select components by class name need updating.
  - Tailwind's theme variables in `styles.css` are prefixed too: `--spacing` is now
    `--oui-spacing`. The design tokens, such as `--color-accent`, are unchanged.

  `BorderBeam` and `GradientText` now animate. Their animation classes had the wrong
  name.

- 70539de: Design tokens now come from Design Tokens Format 2025.10 files, shipped in
  `@officina/ui/tokens/*.tokens.json` for Figma variables, Tokens Studio and Style
  Dictionary. `tokens.css` is generated from them.

  - New `data-contrast="more"`: text meets WCAG AAA (7:1) and borders get darker,
    in the light and the dark theme.
  - New `data-density="compact"`: buttons, inputs and textareas one size smaller.
  - New `@officina/ui/tokens` entry: `tokens['color-accent']` gives
    `var(--color-accent)`, and `tokenValues.light` / `.dark` the values, for a
    canvas or anything else that cannot read CSS variables.

- fb24ab0: Keyboard and screen reader fixes for experimental components and the last beta ones:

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

- 09ebce7: Fixes for lists next to a field, mostly for people who use a keyboard or a screen reader:

  - `Combobox` tells screen readers which option is active, also without an `id`.
  - `MultiSelect` does too. When it opens, focus moves to its search field, where the arrow
    keys and Enter now work. `onBlur` is called when focus leaves the whole field.
  - `MentionInput` tells screen readers about its suggestions, and Escape hides them.
  - The lists close when focus leaves, and options are no longer tab stops.
  - Enter no longer picks a disabled option.
  - Long lists scroll to the active option.
  - Escape closes only the list, not also the `Modal` around it. That goes for `ContextMenu` too.

  If your tests look for these by role: an open `MultiSelect` now has a `combobox` in it.

- 33522db: German and Arabic translations of all built-in text:
  `@officina/ui/messages/de` and `@officina/ui/messages/ar`, for `OfficinaProvider`.
  A test renders an app in each language and fails on any English left.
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

- 7f6590e: Text that was always in English can be translated, and is in the German and Arabic
  translations: in `NotificationCenter`, `Wizard`, `InfiniteScroll`, `AsyncSelect`,
  `SavedViews`, `GanttChart`, `CountdownTimer` and the list buttons of `Editor`.
  A complete translation of your own, typed as `OfficinaMessages`, needs the new keys.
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

- 799b4f2: Components now work in right-to-left languages such as Arabic and Hebrew. Set
  `dir="rtl"` on `<html>` or any container: spacing, borders, rounded corners,
  text alignment and positions follow the reading direction, and chevrons and
  arrows point the right way. `Rating` swaps its arrow keys, and now also takes
  the up and down arrows.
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

- 4c202dd: Colours now meet WCAG 2.2 AA contrast in both themes, and CI checks them.

  - Form controls, such as inputs, selects, checkboxes and radios, have darker
    borders, from the new `--color-border-input` token. Popovers, menus and cards
    keep `--color-border-strong`.
  - Light theme: `--color-info` is darker, so white text on info buttons is readable.
  - Dark theme: `--color-accent` is lighter, for dark text on primary buttons, and
    `--color-fg-subtle` is lighter.

  If you override these tokens, check your values against the same targets.

- 440ed3d: `DropDownTree` tells screen readers which node is chosen, opens the branches around it, and takes `id`, `disabled`, `invalid`, `aria-label` and `aria-describedby`. `CommandPalette` closes before it runs an action, so an action can open it again or move the focus to another dialog.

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

- 7c19b0a: `A2UIRenderer` supports the functions between agent and renderer of A2UI 1.0. A button can
  run a function of the agent with `onFunctionCall`: it waits for the answer, and says when
  the function fails or no answer comes in time. With `answerA2UIMessage`, the agent can use
  `formatNumber`, `formatCurrency` and `formatDate` in the user's language.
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
- 5246a19: - `Slider`, `RangeSlider`, `Rating`, `Checkbox`, `RadioGroup` and `FileUpload` are disabled in a `<fieldset disabled>`, as native fields are. Before, the keyboard and dropped files still changed them.
  - A disabled `FileUpload` that is `required` no longer blocks the form.
  - A disabled `Combobox` can no longer be cleared, and `Combobox` shows no clear button for an `undefined` value. `Combobox` and `MultiColumnCombobox` keep the focus when they are cleared with the keyboard.
  - `Combobox` and `AsyncSelect` take a `ref`, so that react-hook-form can move the focus to them when they have an error.
  - `AsyncSelect` no longer shows the answers to the old text when it opens again.
  - A reset button in `Form` resets the values that are sent. Before, only the fields looked reset.
  - Enter in the search field of `MultiSelect` no longer sends the form around it.
  - The numbers in `TimePicker` can be emptied and typed again. On a 12-hour clock, an emptied hour became 12, and the next digit made it 125.
  - `PinInput` takes pasted codes such as "123 456", and `MaskedInput` no longer cuts a pasted text before it takes out the spaces.
  - The strength meter of `PasswordInput` works without `value`, as with `register` of react-hook-form.
  - `NumberInput` with `precision`, `min` and no `step` no longer makes the browser refuse numbers with decimals.
  - `Field` keeps the `id` and `aria-invalid` of its control.
  - `TagInput` drops the error of `validate` when the text changes.
- 6f1aaee: Fixes for dialogs, menus and lists that change while they are in use:

  - `Modal` and `Window` leave the focus in a field with `autoFocus`, and give it back to the button that opened them. Before, it was lost.
  - A dialog opened from a `Dropdown`, `Menu`, `ActionMenu` or `SplitButton` gets the focus, and gives it back to the button of the menu.
  - `Drawer` and `ConfirmDialog` can be closed again after the app kept them open once, for example to ask about unsaved changes. `ConfirmDialog` asks for the name again when the app closed it.
  - `Sheet`, `ActionSheet` and `ConfirmDialog` scroll when their content is taller than the window.
  - `ContextMenu` opens at the pointer in rows that are moved with a transform, such as those of `VirtualList`. Only one menu is open at a time, also for a region inside another.
  - Escape closes the `Window` with the focus, not the one that was opened last.
  - `Tabs` and `Wizard` stay where they are when a tab or step before the open one is removed, and a single-open `Accordion` keeps one item open when another is added above it.
  - `ActionSheet` calls `onClose` before `onSelect`, so that an action can open the sheet again.
  - `SortableList` and `KanbanBoard` change nothing when the item was removed while it was moved.
  - `Pagination` goes back to the last page when the current one no longer exists.

- 5a9de72: `MultiViewCalendar` and `DateRangeFilter` open on the month of their value, not on today's.
  `DatePicker` takes an `aria-label`, and screen readers read the chosen date after it. `DateInput`
  in A2UI now uses the name that the agent gives for screen readers, and has its date read too.
- cf6b5b3: `Barcode` draws a real barcode, in Code 128. Before, no scanner could read it. It is wider now: set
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

- a287f05: `Modal` now moves focus into itself when it opens, keeps Tab and Shift+Tab
  inside, and gives focus back when it closes. It did none of these, so keyboard
  and screen reader users could end up behind it. `Drawer` and `Sheet` get a close
  button, which also gives their focus trap something to hold when the content has
  nothing focusable.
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

- cfe6718: Stop installing `@hookform/resolvers`, which the library never used. If your app
  imports it, add it to your own dependencies; version 5 or later works with Zod 4.
- 7f6590e: `@officina/ui/tokens`, `@officina/ui/messages/de` and `@officina/ui/messages/ar`
  have types. Importing them failed the type check.
- 47b2a9c: - `Field` and `FormControl` name every control for screen readers. The label was not read for `Slider`, `RangeSlider`, `Rating`, `PinInput`, `FileUpload`, `ColorPicker`, `Checkbox`, `RadioGroup`, `ToggleGroup`, `SwatchPicker` and `TimePicker`.
  - In a `Field`, screen readers read the chosen value of `DatePicker`, `DateTimePicker`, `MultiSelect` and `DropDownTree` after the label.
  - A `required` `Field` marks every control that can be required for screen readers.
  - A click on the label of a `Field` moves the focus to sliders, checkboxes and drop zones too.
  - `TimePicker`, `ToggleGroup` and `SwatchPicker` accept `id`, `aria-labelledby` and `aria-describedby`, and `TimePicker` also accepts `invalid`.
  - `Chat` no longer causes a hydration error when the server is in another time zone. It shows that a message failed also when the message has no time.
- 598d027: Date filters keep the days that people pick. East of Greenwich, a range came out a day early, and
  rows with a time on its last day were left out. "Today" is now the calendar day, not the last 24
  hours, and `before` and `after` mean before and after the whole day. Filter chips write dates and
  periods in the language of the provider.

  CSV exports put a `'` before text that a spreadsheet would run as a formula; `toCsv` takes
  `{ escapeFormulas: false }` to leave it. Downloads open in Excel with accents intact. A column
  whose `value` returns nothing no longer exports the raw field instead.

  The checkboxes of `ColumnsToggle` have names and their text can be clicked. `Checkbox` tells screen
  readers when it is partly checked. `useWindowSize` no longer causes hydration warnings.

- 74f08cb: Keyboard focus shows where it did not: on `Scrollbar`, `Player`, the custom color of
  `SwatchPicker`, the days above the week in `Scheduler`, and, in Windows contrast themes,
  `PhoneInput` and `CodeEditor`. Focus on the selected color of `SwatchPicker` looks different from
  the selection.
- b069cdb: - Controls with a `name` send their value with a form. `DatePicker`, `DateTimePicker` and `MultiSelect` sent nothing, and `TagInput` sent unfinished text instead of its tags. Dates are sent as `2026-01-31` and `2026-01-31T09:30`; a range, several tags and several options are one entry each.
  - `Combobox` and `AsyncSelect` send the value of the option. Before, they sent its label.
  - A `required` `TagInput` no longer blocks the form once it has tags.
  - The page behind an open `Modal` or `Spotlight` no longer scrolls.
- 9423c94: `useClickOutside` calls its handler once for a tap on a touch screen, not twice. `useDisclosure` calls
  `onOpen` and `onClose` once in strict mode when you toggle. `useList` no longer moves the last item when
  the position is -1. `useMeasure` returns a plain object from the start.
- 7d2e2d7: `ColorPicker` calls `onChange` only with complete `#rrggbb` colors, not with every letter typed.
  It sends its value with a form when it has a `name`, and screen readers hear its `label`.
  `Slider` and `RangeSlider` read the value as `formatValue` writes it, look disabled when they are,
  and take focus when their label is clicked. The thumb of a `Slider` with one value is named by its
  label alone. `FileUpload` no longer calls `onFiles` with an empty list when every file is rejected;
  it reads its `hint` and says when it is disabled. "See all" in `NotificationCenter` shows the
  remaining items when there is no `onSeeAll`: before, it closed the panel.

  `useLocalStorage` and `useSessionStorage` share a value between components with the same key,
  follow a changed key, and cause no hydration warnings; `useLocalStorage` also follows other tabs.
  On pages rendered on the server, the first render uses the default and the stored value follows.
  `useScrollLock` frees the page when several locks end in any order. `useAsync` ignores late answers
  of earlier calls. `useCountdown` calls `onComplete` once in strict mode. `useHotkeys` matches signs
  such as "?" and the names "space", "esc" and "plus", and ignores keys typed in an editor.
  `useInfiniteScroll` takes `loading`, so that it loads again when a page did not fill the screen.

- 48a86a8: - `Editor`: a link to `example.com` leads there, not to a page of your own site, and an email address opens a new message. With nothing selected, the button adds the address as text.
  - `ImageLightbox` stays on its slide when the page around it renders again.
  - `FileUpload` with a `name`: the form gets dropped files too, so a `required` field accepts them, and no files that were rejected.
  - `NotificationCenter` puts a notification with an unreadable date last, without a time. Before, it showed "NaN" and could mix up the order.
- 0b512ec: - Long words and web addresses break instead of leaving their box, for example in `ActivityFeed`, `Chat`, `ErrorState`, `EmptyState`, `Banner`, `NotificationCard` and `DescriptionList`.
  - `Tabs` and `ToggleGroup` scroll sideways when they are wider than the page. On a phone, the last options could not be reached.
  - Long labels wrap or end in "…" in `Accordion`, `Collapsible`, `Slider`, `RangeSlider`, `Meter`, `Progress`, `Stepper`, `TreeView`, `TransferList`, `BottomNavigation`, `DropDownTree`, `MultiSelect`, `TagInput` and `Chip`, and no longer push icons and values out of the component.
  - `TimePicker`, `Rating` and `DropDownTree` accept a `name`, and send their value with a form.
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

- 88a8ee9: `PhoneInput` keeps focus when Escape closes its list of countries, and a dialog around it stays
  open. The name of the country button is now "Country" and can be translated.
- 3c19db0: The last two features that needed a mouse or touch work with the keyboard. In `Scheduler` with
  `onSlotSelect`, the arrow keys move between the empty slots, and Enter chooses one.
  `CandlestickChart` with `showZoom` has two sliders for the first and last date shown, which appear
  when they get the focus. Translations need the new texts `calendar.selectSlot`, `chart.firstShown`
  and `chart.lastShown`.

  The time slots of `Calendar` and `Scheduler` are 24 pixels high, not 20, which makes the day and
  week views about a fifth taller inside.

- ac40c02: `NumberInput` and `CurrencyInput` change by one step for each press of an arrow key: the browser
  added a second one. They make room for a prefix or suffix of several characters, such as "CHF".
  `CurrencyInput` uses the decimals of its currency: none for yen, three for Kuwaiti dinars.

  `DiffViewer` keeps lines that both texts share next to each other when lines above them are added
  or removed, and marks changes with signs and words, not only colors. `Marquee` moves again, has a
  `paused` prop, and stands still for people who ask for less motion, as `Confetti` now does.
  `JSONViewer` no longer fails on big integers and objects that contain themselves. `CopyButton` and
  `CopyField` say so when the browser refuses to copy. `Timeline` shows the `icon` of its items.
  `OrgChart` joins its cards with lines. `useMediaQuery` follows a changed query and no longer causes
  hydration warnings.

  Screen readers now get the markers of `Map`, the unread state of `NotificationCard`, the current
  page of a `Breadcrumb` that ends in a link, the name of the strength meter in `PasswordInput`, and
  the hierarchy of `OrgChart`. `PinInput` shows which cell is next.

- c0c8699: Small corrections:

  - `Accordion` with `allowMultiple={false}` and an empty `defaultOpenIds` starts closed. Before, it opened the first panel.
  - `Gauge` takes `thresholds` in any order.
  - `Dropdown`, `Menu`, `ActionMenu` and `SplitButton` take items and sections with the same label.
  - `CodeBlock` copies the code as it shows it, without empty lines around it.
  - `SwatchPicker` shows a short color such as `#abc` in its field for other colors, which used to be black.

- 212aa16: - A `Modal` on top of another keeps the keyboard focus: Tab reaches all of its buttons. Before, it never left the close button.
  - Escape in a `ConfirmDialog`, `Sheet` or `Drawer` that was opened from a `Modal` closes only that one, not the `Modal` below it.
  - `Modal` keeps Tab inside when it starts or ends with radio buttons.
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

- a1fb632: Fixes found by looking at every stable component in light, dark and right-to-left:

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

## 0.3.0

### Minor Changes

- b0b2597: Add an entry point per component, and support React 18.3.

  - **Entry points.** Import from `@officina/ui/button`, `@officina/ui/data-table`
    and so on, or `@officina/ui/hooks`. The main entry still exports everything.
  - **Smaller bundles.** Unused components can now be removed by bundlers. A single
    `Button` costs about 8 kB gzipped next to React, down from 62 kB in 0.2.2.
  - **React 18.3** is supported next to React 19.
  - **Strict content security policies.** `NumberInput` no longer renders an inline
    `<style>` tag.
  - **Strict type checks.** The types pass with `skipLibCheck: false` and with
    `moduleResolution: nodenext`.

- 62c4464: Make the documented install work.

  - **Compiled CSS.** `styles.css` now contains every style the components use, so
    Tailwind is no longer needed. Add the `officina-ui` class to the element that
    contains your app; it applies a reset to that element only.
  - **Vite 8.** Importing anything from the package no longer crashes the app. The
    drag-and-drop addon behind `Scheduler`, and the library behind every chart, were
    imported in a way that fails under Vite 8's CommonJS handling.
  - **TanStack peers are required.** `@tanstack/react-table`, `react-query` and
    `react-router` were marked optional, but the build failed without them.
  - **No more `xlsx`.** Excel export uses a small built-in writer, which removes two
    high-severity advisories. The Excel and PDF writers now load on first use.
  - **Dark mode.** `data-theme="dark"` now works as documented, next to the `dark`
    class. `Scrollbar` follows the same rule and no longer reads the operating
    system preference.
  - **Charts** render in server-rendered apps without a client-only wrapper, and
    redraw when the theme changes.
  - `Portal` wraps its children in a `display: contents` element that carries the
    reset.
  - The package now includes a README.

## 0.2.2

### Patch Changes

- 6ba9a89: Stop icons overflowing their slot in Dropdown, ActionMenu, Chip, RadioGroup,
  SpeedDial, and BottomNavigation.

  Each of these renders a caller-supplied icon into a fixed-size `span`, but sized
  only the span — not the SVG inside it. Icon libraries render at their own
  intrinsic size (lucide defaults to 24px), so an icon handed over without an
  explicit size class rendered half again too large, overflowed its 16px slot and
  pushed the row's label out of alignment. The slots now size their SVG child, the
  same way IconButton, InlineNotice, StatusLabel, FileItem, and MetadataList
  already did.

- 592bbf7: Add missing keyboard focus indicators, and replace text glyphs used as icons.

  Eighteen components render a raw `<button>` and never opted into the focus ring
  the rest of the library uses, so keyboard users had no indication of where focus
  was — a WCAG 2.4.7 failure. `RadioGroup` was worse: it cleared the browser
  default with `outline-none` and styled only the checked state, leaving nothing
  at all. Affected: Pagination, Chip, Alert, Banner, Wizard, Stepper, Carousel,
  NotificationCenter, DataTable, DataGrid, FacetedFilter, SortableList, TreeView,
  DateRangePicker, and RadioGroup.

  Stepper drew completed steps with a `✓` character and TreeView drew its expander
  with `▾`/`▸`. Text glyphs render differently per font, ignore the icon size
  tokens, and are read aloud by screen readers; both now use the bundled lucide
  icons the rest of the library uses.

- 407b5ad: Fix KanbanBoard reporting card ids as column ids, and make empty columns
  droppable.

  Columns carried their `column-<id>` only as an HTML `id` attribute and were
  never registered with dnd-kit, so `event.over.id` could only ever be one of the
  cards. `onMoveCard` therefore fired with another card's id in the column
  argument, and a column with no cards in it had no drop target at all. Columns
  are now real droppables, the drop target resolves through the card underneath
  when a card is landed on, and a drag that ends outside the board or back on its
  own column no longer fires the callback.

## 0.2.1

### Patch Changes

- 679a2f0: Fix React Server Component compatibility and eleven defects in the exported hooks.

  The published bundle carried no `"use client"` directive: tsup's banner was set,
  but `treeshake: true` adds a rollup pass that strips module-level directives, so
  importing the package from a Next.js Server Component failed. The directive is
  now reapplied after the build.

  `ExportToolbar` called `useTranslation` unconditionally, which logged a
  `NO_I18NEXT_INSTANCE` warning on every render in apps that do not use i18next.
  It now translates only when the host app has initialised an instance and falls
  back to its built-in labels otherwise.

  Hook fixes:

  - `useResizeObserver` and `useInfiniteScroll` rebuilt their observer on every
    render when passed an inline callback, re-firing the initial observation.
  - `useEventListener` and `useIntersection` resubscribed on every render when
    passed an inline options object.
  - `useCountdown` restarted its interval each tick, drifting behind real time.
  - `usePagination` did not clamp the current page when `total` shrank.
  - `useSelection` counted keys no longer present in `items` toward `allSelected`.
  - `useIdleTimeout` fired `onActive` on every input event and on mount, rather
    than on the idle-to-active transition.
  - `useScrollLock` cleared the body's original `padding-right` instead of
    restoring it.
  - `useScrollPosition` reported `0` until the first scroll event.
  - `useKeyPress` reported a key as held forever if the window lost focus
    mid-press.

## 0.2.0

### Minor Changes

- 086af92: Improve form-control prop coverage and expose the full hooks set.

  **FormControl prop completeness** — every leaf primitive now accepts `id`, `name`, `invalid`, `aria-describedby`, `onBlur`, `onFocus`, and forwards a `ref` to its focusable element:

  - `NumberInput`: add `id`/`name`/`required`/`invalid`/`aria-describedby`/`onBlur`/`onFocus`.
  - `MaskedInput`: forward `ref`, add `id`/`name`/`required`/`onBlur`/`onFocus`/`aria-describedby`.
  - `TagInput`: forward `ref`, add `id`/`name`/`disabled`/`required`/`invalid`/`aria-describedby`/`onBlur`/`onFocus`; disabled now propagates to tag-remove and suggestion buttons.
  - `PinInput`: forward `ref`, add `id`/`name`/`required`/`onBlur`/`onFocus` (had `invalid`/`aria-describedby` already).
  - `Checkbox`: forward `ref`, add `name`/`required`/`invalid`/`onBlur`/`onFocus`.
  - `Switch`: forward `ref`, add `name`/`required`/`invalid`/`onBlur`/`onFocus`.
  - `RadioGroup`: forward `ref` (generic pattern), add `id`/`required`/`invalid`/`onBlur`/`onFocus`.
  - `Combobox`: add `required`/`invalid`/`aria-describedby`/`onBlur`/`onFocus` to the underlying input.
  - `MultiSelect`: forward `ref`, add `id`/`name`/`invalid`/`aria-describedby`/`onBlur`/`onFocus`.
  - `Rating`: forward `ref`, add `id`/`invalid`/`aria-describedby`/`onBlur`/`onFocus`.
  - `Slider`/`RangeSlider`: forward `ref`, add `id`/`name`/`disabled`/`invalid`/`aria-describedby`/`onBlur`/`onFocus`; ARIA attributes correctly placed on the Thumb (where Radix assigns `role="slider"`), not Root.
  - `ColorPicker`: forward `ref`, export `ColorPickerProps`, add `id`/`name`/`disabled`/`invalid`/`aria-describedby`/`onBlur`/`onFocus`.
  - `DatePicker`: forward `ref`, add `name`/`disabled`/`invalid`/`aria-describedby`/`onBlur`/`onFocus`.
  - `FileUpload`: export `FileUploadProps`, add `id`/`name`/`required`/`invalid`/`aria-describedby`/`onBlur`/`onFocus`.
  - `PhoneInput`: forward `ref`, add `id`/`invalid`/`aria-describedby`/`required`/`onBlur`/`onFocus`.
  - `SearchInput`/`PasswordInput`: add `invalid` prop with `aria-invalid` and danger-border styling.
  - `CurrencyInput`: forward `ref`, inherit all `NumberInput` props instead of a hand-written subset.

  **ARIA correctness**: `aria-required` and `aria-invalid` are omitted from `role="button"` elements (ColorPicker, DatePicker, MultiSelect triggers) since the button role does not support them per WAI-ARIA. `aria-required` is also omitted from `role="slider"` elements (Slider, RangeSlider, Rating) for the same reason.

  **Hooks**:

  - Fix `useCopyToClipboard`: clear stale reset timers so an earlier copy's timeout can't clobber a later one, clean up on unmount, and resolve to a `boolean` so callers can react to a failed copy. `CopyButton`, `CopyField`, and `MetadataList`'s inline copy action now share this hook instead of duplicating the logic.
  - Fix `useClickOutside`'s ref type to `RefObject<T | null>`, matching what `useRef<T>(null)` actually returns.
  - Consolidate the two `useMediaQuery` implementations into one SSR-safe hook, with `useIsMobile`/`useIsTablet`/`useIsDesktop`/`usePrefersDark`/`usePrefersReducedMotion` convenience wrappers.
  - Expose the full set of utility hooks from `@officina/ui`'s root export.

  **Other**:

  - Export `DrawerProps`/`SheetProps`/`ConfirmDialogProps` from the `Dialog` barrel.
