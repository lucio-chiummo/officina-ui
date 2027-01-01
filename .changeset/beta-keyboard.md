---
'@officina/ui': minor
---

Keyboard and screen reader fixes for beta components:

- `Spotlight` keeps focus inside, gives it back when it closes, and has a name.
- `TreeList` is one tab stop. The arrow keys move between rows and open branches, and Enter calls
  `onRowClick`.
- `HoverCard` may hold links and buttons: Tab and the mouse can reach them. Its role is `dialog`,
  not `tooltip`.
- `Carousel` works in right-to-left text, hides the slides that do not show from the keyboard, and
  says which slide was chosen.
- `AIPrompt` says when an answer is being written and when it is ready.
- `FileItem` says its progress. Removing a file moves focus to the next one.
- The buttons of `FileItem` and `CopyField` say what they are for, such as "Remove report.pdf" and
  "Copy API key". Update tests that look for "Remove", "Retry" or "Copy".
