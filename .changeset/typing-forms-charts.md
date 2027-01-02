---
'@officina/ui': patch
'@officina/data-grid': patch
---

Enter no longer sends, adds or chooses anything while an input method for Japanese, Chinese or Korean
is composing a word, in `Chat`, `TagInput`, `MentionInput`, `MultiSelect`, `Combobox`,
`MultiColumnCombobox` and the cells of `DataGrid`.

`Field` shows the errors of nested fields such as `address.city`, and tells screen readers that a
field is required. The components it holds, such as `Combobox`, `TagInput` and `DatePicker`, now look
invalid when it shows an error. `CheckboxGroup` submits its checked options under `name`, as
documented, and `Checkbox` takes a `value`.

`MentionInput` adds mentions anywhere in the text, finds names with accents, closes when the focus
leaves, and stays closed in email addresses. "Select all" in `MultiSelect` skips disabled options.
`Chip` with both `interactive` and `onRemove` renders two buttons side by side: `className` is on the
element around them, the other props on the first one.

`AnimatedNumber` announces the value only, as text and not as `aria-label`, and continues from the
number it shows when the value changes early. `Window` can be dragged on touch screens and stays in
reach. `Rating` no longer scrolls the page, `Meter` reports fractions, `Carousel` counts stops when
it scrolls several slides, and `Ripple` leaves nothing behind for people who ask for less motion.
