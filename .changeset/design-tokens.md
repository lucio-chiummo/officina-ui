---
'@officina/ui': minor
---

Design tokens now come from Design Tokens Format 2025.10 files, shipped in
`@officina/ui/tokens/*.tokens.json` for Figma variables, Tokens Studio and Style
Dictionary. `tokens.css` is generated from them and has the same values.

- New `data-contrast="more"`: text meets WCAG AAA (7:1) and borders get darker,
  in the light and the dark theme.
- New `data-density="compact"`: buttons, inputs and textareas one size smaller.
- New `@officina/ui/tokens` entry: `tokens['color-accent']` gives
  `var(--color-accent)`, and `tokenValues.light` / `.dark` the values, for a
  canvas or anything else that cannot read CSS variables.
