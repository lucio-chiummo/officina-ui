---
'@officina/ui': patch
---

Form controls with form libraries, and how their states look:

- `TimePicker`, `DropDownTree`, `MultiColumnCombobox`, `FileUpload`, `MentionInput`, `ToggleGroup`, `SwatchPicker`, `DateRangePicker`, `DateTimeRangePicker`, `CheckboxGroup`, `SwitchGroup` and `RadioCardGroup` take a ref, and all of them `onBlur` and `onFocus`. A form library can focus them when their value is wrong, and knows when they were touched.
- `focus()` on the ref of a `RadioGroup`, `Slider` or `RangeSlider`, or of one of the other groups, focuses the option or thumb that the Tab key reaches. Before, nothing happened. A click on the label of a `Field` does the same.
- `RadioGroup`, `ToggleGroup`, `SwatchPicker`, `MentionInput`, `Rating`, `DateRangePicker` and `DateTimeRangePicker` take `disabled`, and a disabled `FormControl` disables them.
- Disabled `Combobox`, `Checkbox`, `RadioGroup`, `PasswordInput`, `SearchInput`, `PhoneInput` and `Rating` look disabled. So do disabled items of a `TransferList`.
- `RadioGroup`, `CheckboxGroup`, `ToggleGroup`, `MentionInput`, `MultiColumnCombobox`, `DateRangePicker` and an `InputGroup` around an invalid input look invalid.
- `Field` and `FormControl` name `CheckboxGroup`, `SwitchGroup`, `MultiColumnCombobox`, `DateRangePicker` and `DateTimeRangePicker` for screen readers, and describe their errors.
- `MultiColumnCombobox`, `MentionInput` and `DateRangePicker` take a `name` and send their value with a form.
- Controls no longer break the page when a form library has no value for them yet. `TimePicker` then shows `--:--`. `MaskedInput` and `SearchInput` no longer keep the old text.
- `NumberInput` and `CurrencyInput` read pasted numbers with a decimal comma, such as "1.234,56" and "12,50". Before, they became 1.23 and 1250. "1.234" and "1,234" can mean two numbers, and are still left to the browser.
- A reset button outside a `Form`, with its id in the `form` attribute, resets the values that are sent.
- `TextareaAutosize` shrinks when its form is reset.
- `MultiColumnCombobox` opens again on a click after an item was picked.
