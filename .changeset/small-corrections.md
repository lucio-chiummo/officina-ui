---
'@officina/ui': patch
---

Small corrections:

- `Accordion` with `allowMultiple={false}` and an empty `defaultOpenIds` starts closed. Before, it opened the first panel.
- `Gauge` takes `thresholds` in any order.
- `Dropdown`, `Menu`, `ActionMenu` and `SplitButton` take items and sections with the same label.
- `CodeBlock` copies the code as it shows it, without empty lines around it.
- `SwatchPicker` shows a short color such as `#abc` in its field for other colors, which used to be black.
