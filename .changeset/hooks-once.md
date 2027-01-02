---
'@officina/ui': patch
---

`useClickOutside` calls its handler once for a tap on a touch screen, not twice. `useDisclosure` calls
`onOpen` and `onClose` once in strict mode when you toggle. `useList` no longer moves the last item when
the position is -1. `useMeasure` returns a plain object from the start.
