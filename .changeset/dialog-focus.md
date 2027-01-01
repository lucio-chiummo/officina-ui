---
'@officina/ui': patch
---

`Modal` now moves focus into itself when it opens, keeps Tab and Shift+Tab
inside, and gives focus back when it closes. It did none of these, so keyboard
and screen reader users could end up behind it. `Drawer` and `Sheet` get a close
button, which also gives their focus trap something to hold when the content has
nothing focusable.
