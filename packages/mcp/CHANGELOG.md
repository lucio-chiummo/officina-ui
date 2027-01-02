# @officina/mcp

## 0.1.0

### Minor Changes

- 6df3e5b: Every component is now labelled stable, beta or experimental, in the docs and in
  the agent data. `@officina/mcp` shows the label, lists stable components before
  similar ones, and warns when code imports an experimental component. The Support
  page says what each label promises.
- c65d8a0: First release: an MCP server that lets coding agents search components, read
  their props, examples and tokens, and check the code they write. It reads the
  data of the `@officina/ui` installed in the project, runs locally and is
  read-only. `npx @officina/mcp skill` copies the Officina agent skill into a
  project.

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
- 440ed3d: `get_component` answers that there is no such component for names that every object has, such as `constructor`.
- abb8b4f: `check_usage` no longer says that a component is not imported when its name comes out of an object, such as `const { Button } = ours`.
- de7c0d3: Security: `toQueryParams` leaves out conditions on fields that are not in `fields`,
  or with an operator the field does not allow. It put any field name into the query,
  so a crafted filter link could add conditions of its own. `DataTable`, `DataGrid`
  and `useFilters` already checked this. The MCP server escapes backslashes in its
  tables.
