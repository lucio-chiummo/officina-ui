---
'@officina/ai': patch
'@officina/editor': patch
'@officina/mcp': patch
'@officina/media': patch
'@officina/ui': patch
---

- `Player` no longer pauses, and no longer resets volume and speed, when the page around it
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
