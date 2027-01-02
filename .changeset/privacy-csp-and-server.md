---
'@officina/ui': patch
'@officina/data-grid': patch
'@officina/media': patch
'@officina/scheduler': patch
'@officina/mcp': patch
---

Privacy, content security policies, server rendering and names:

- `PhoneInput` no longer loads its flags from a CDN. It shows the emoji of the system; Windows shows the two letters of the country.
- `PinInput` inserts no `<style>` tag, and `Scrollbar` puts the nonce of `OfficinaProvider` on its own.
- Every package loads in plain Node: the components no longer import CSS, so Vite needs no `ssr.noExternal`. The styles of the calendars, the phone field, the tour, the lightbox and the image cropper are now in `@officina/ui/styles.css`, which was always needed. Update all Officina packages together.
- The search fields of `SearchFilter` and `TableToolbar` have a name for screen readers: `aria-label`, or else the placeholder, or else "Search".
- The stars of `Rating` are next to its slider instead of inside it. A click on a star puts focus on the slider.
- `officina-mcp` explains an unknown option in one line, with the usage.
