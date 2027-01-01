---
'@officina/ui': patch
---

`ColorPicker` calls `onChange` only with complete `#rrggbb` colors, not with every letter typed.
It sends its value with a form when it has a `name`, and screen readers hear its `label`.
`Slider` and `RangeSlider` read the value as `formatValue` writes it, look disabled when they are,
and take focus when their label is clicked. The thumb of a `Slider` with one value is named by its
label alone. `FileUpload` no longer calls `onFiles` with an empty list when every file is rejected;
it reads its `hint` and says when it is disabled. "See all" in `NotificationCenter` shows the
remaining items when there is no `onSeeAll`: before, it closed the panel.

`useLocalStorage` and `useSessionStorage` share a value between components with the same key,
follow a changed key, and cause no hydration warnings; `useLocalStorage` also follows other tabs.
On pages rendered on the server, the first render uses the default and the stored value follows.
`useScrollLock` frees the page when several locks end in any order. `useAsync` ignores late answers
of earlier calls. `useCountdown` calls `onComplete` once in strict mode. `useHotkeys` matches signs
such as "?" and the names "space", "esc" and "plus", and ignores keys typed in an editor.
`useInfiniteScroll` takes `loading`, so that it loads again when a page did not fill the screen.
