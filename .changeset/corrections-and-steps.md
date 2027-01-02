---
'@officina/ui': minor
---

Corrections while typing, and steps that change:

- `MaskedInput` keeps the caret where the text is corrected. Before, it went to the end.
- `AsyncSelect` searches once the person stops typing, by default after 200 ms (`debounceMs`), and says when a search fails (`errorMessage`). Before, it searched for every letter, and a failed search looked like one without results.
- `DateTimePicker` takes `label`, `id`, `name`, `disabled`, `invalid`, `className`, the `aria-` props of a field and a ref.
- `Wizard` goes to a step that `onNext` has just added, and shows the last step when the open one is removed.
- `Pagination` shows the page number where dots would hide only that page.
