---
'@officina/ui': minor
'@officina/charts': minor
'@officina/data-grid': minor
'@officina/editor': minor
'@officina/media': minor
'@officina/scheduler': minor
---

**Breaking:** components with large dependencies moved out of `@officina/ui` into
`@officina/charts`, `@officina/data-grid`, `@officina/editor`, `@officina/media`
and `@officina/scheduler`. Installing `@officina/ui` no longer brings in ECharts,
Tiptap, CodeMirror, jsPDF, react-big-calendar or react-player.

- Rewrite your imports with `npx @officina/ui@latest src`. It also lists the
  packages to install, and the files to change by hand.
- Upgrade `@officina/ui` in the same step, and keep all `@officina` packages at the
  same version. With an older `@officina/ui`, the new packages have no styles.
- `@tanstack/react-table` is now a peer dependency of `@officina/data-grid` only.
- The styles of every package stay in `@officina/ui/styles.css`.
