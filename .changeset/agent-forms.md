---
'@officina/ui': patch
---

- `Slider`, `RangeSlider`, `Rating`, `Checkbox`, `RadioGroup` and `FileUpload` are disabled in a `<fieldset disabled>`, as native fields are. Before, the keyboard and dropped files still changed them.
- A disabled `FileUpload` that is `required` no longer blocks the form.
- A disabled `Combobox` can no longer be cleared, and `Combobox` shows no clear button for an `undefined` value. `Combobox` and `MultiColumnCombobox` keep the focus when they are cleared with the keyboard.
- `Combobox` and `AsyncSelect` take a `ref`, so that react-hook-form can move the focus to them when they have an error.
- `AsyncSelect` no longer shows the answers to the old text when it opens again.
- A reset button in `Form` resets the values that are sent. Before, only the fields looked reset.
- Enter in the search field of `MultiSelect` no longer sends the form around it.
- The numbers in `TimePicker` can be emptied and typed again. On a 12-hour clock, an emptied hour became 12, and the next digit made it 125.
- `PinInput` takes pasted codes such as "123 456", and `MaskedInput` no longer cuts a pasted text before it takes out the spaces.
- The strength meter of `PasswordInput` works without `value`, as with `register` of react-hook-form.
- `NumberInput` with `precision`, `min` and no `step` no longer makes the browser refuse numbers with decimals.
- `Field` keeps the `id` and `aria-invalid` of its control.
- `TagInput` drops the error of `validate` when the text changes.
