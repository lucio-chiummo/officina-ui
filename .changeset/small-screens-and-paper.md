---
'@officina/ui': patch
---

Fixes for zoomed-in pages, large text, low windows and paper:

- Escape closes only the `Tooltip` under the pointer, not the `Modal`, `Window` or
  `Spotlight` around it.
- A dismissed `Alert` or `InlineNotice` shows again when it gets another message.
  A message in which only numbers change, such as a countdown, stays away.
- `InfiniteScroll` without `isLoading` goes on loading when its items are in an
  element of their own, such as a `ul`.
- `Window` opens inside the screen and stays there when the browser window gets
  smaller. `ContextMenu`, `HoverCard`, `Popper`, `NotificationCenter` and
  `CommandPalette` scroll when they are taller than the window. `Modal`, `Drawer`
  and `ActionSheet` leave room for their content below a long description.
- `ConfirmDialog`, `NavigationMenu`, `PageHeader`, `PageSection`, `Banner`,
  `InlineNotice`, `NotificationCard` and the dots of `Carousel` use more lines when
  their buttons do not fit. Some were out of reach on a small screen.
- `Tabs` scrolls its selected tab into view. `Pagination` fits long page numbers,
  and a long `CopyField` stays inside its box.
- Small text follows the text size set in the browser.
- On paper, dialogs, windows and fixed bars no longer cover each page, `CodeBlock`,
  `TransferList` and `KanbanBoard` print all of their content, and `Progress`,
  `Meter`, `Switch`, `GradientText` and status dots keep their colors.
- `CircularProgress` keeps an `aria-label` passed to it.
