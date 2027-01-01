---
'@officina/ui': minor
---

Colours now meet WCAG 2.2 AA contrast in both themes, and CI checks them.

- Form controls, such as inputs, selects, checkboxes and radios, have darker
  borders, from the new `--color-border-input` token. Popovers, menus and cards
  keep `--color-border-strong`.
- Light theme: `--color-info` is darker, so white text on info buttons is readable.
- Dark theme: `--color-accent` is lighter, for dark text on primary buttons, and
  `--color-fg-subtle` is lighter.

If you override these tokens, check your values against the same targets.
