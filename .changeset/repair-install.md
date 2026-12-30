---
'@officina/ui': minor
---

Make the documented install work.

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
