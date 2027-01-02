# @officina/ai

## 0.4.0

### Minor Changes

- b40fb9f: `applyAGUIEvent` turns the events of an [AG-UI](https://docs.ag-ui.com) agent into
  messages for `AIConversation`, including approval cards when a run stops to have a
  tool call approved. `setApprovalStatus` records the user's decision.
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
