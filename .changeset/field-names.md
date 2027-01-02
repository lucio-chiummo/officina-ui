---
'@officina/ui': patch
---

- `Field` and `FormControl` name every control for screen readers. The label was not read for `Slider`, `RangeSlider`, `Rating`, `PinInput`, `FileUpload`, `ColorPicker`, `Checkbox`, `RadioGroup`, `ToggleGroup`, `SwatchPicker` and `TimePicker`.
- In a `Field`, screen readers read the chosen value of `DatePicker`, `DateTimePicker`, `MultiSelect` and `DropDownTree` after the label.
- A `required` `Field` marks every control that can be required for screen readers.
- A click on the label of a `Field` moves the focus to sliders, checkboxes and drop zones too.
- `TimePicker`, `ToggleGroup` and `SwatchPicker` accept `id`, `aria-labelledby` and `aria-describedby`, and `TimePicker` also accepts `invalid`.
- `Chat` no longer causes a hydration error when the server is in another time zone. It shows that a message failed also when the message has no time.
