---
'@officina/ui': minor
---

Add an entry point per component, and support React 18.3.

- **Entry points.** Import from `@officina/ui/button`, `@officina/ui/data-table`
  and so on, or `@officina/ui/hooks`. The main entry still exports everything.
- **Smaller bundles.** Unused components can now be removed by bundlers. A single
  `Button` costs about 8 kB gzipped next to React, down from 62 kB in 0.2.2.
- **React 18.3** is supported next to React 19.
- **Strict content security policies.** `NumberInput` no longer renders an inline
  `<style>` tag.
- **Strict type checks.** The types pass with `skipLibCheck: false` and with
  `moduleResolution: nodenext`.
