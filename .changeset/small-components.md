---
'@officina/ui': patch
---

`NumberInput` and `CurrencyInput` change by one step for each press of an arrow key: the browser
added a second one. They make room for a prefix or suffix of several characters, such as "CHF".
`CurrencyInput` uses the decimals of its currency: none for yen, three for Kuwaiti dinars.

`DiffViewer` keeps lines that both texts share next to each other when lines above them are added
or removed, and marks changes with signs and words, not only colors. `Marquee` moves again, has a
`paused` prop, and stands still for people who ask for less motion, as `Confetti` now does.
`JSONViewer` no longer fails on big integers and objects that contain themselves. `CopyButton` and
`CopyField` say so when the browser refuses to copy. `Timeline` shows the `icon` of its items.
`OrgChart` joins its cards with lines. `useMediaQuery` follows a changed query and no longer causes
hydration warnings.

Screen readers now get the markers of `Map`, the unread state of `NotificationCard`, the current
page of a `Breadcrumb` that ends in a link, the name of the strength meter in `PasswordInput`, and
the hierarchy of `OrgChart`. `PinInput` shows which cell is next.
