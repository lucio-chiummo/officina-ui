---
'@officina/ui': patch
---

- Long words and web addresses break instead of leaving their box, for example in `ActivityFeed`, `Chat`, `ErrorState`, `EmptyState`, `Banner`, `NotificationCard` and `DescriptionList`.
- `Tabs` and `ToggleGroup` scroll sideways when they are wider than the page. On a phone, the last options could not be reached.
- Long labels wrap or end in "…" in `Accordion`, `Collapsible`, `Slider`, `RangeSlider`, `Meter`, `Progress`, `Stepper`, `TreeView`, `TransferList`, `BottomNavigation`, `DropDownTree`, `MultiSelect`, `TagInput` and `Chip`, and no longer push icons and values out of the component.
- `TimePicker`, `Rating` and `DropDownTree` accept a `name`, and send their value with a form.
