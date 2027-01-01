---
'@officina/ui': minor
---

Accessibility, from an audit against WCAG 2.2 AA:

- Keyboard focus and selected, checked, current and active states show in Windows
  contrast themes. They were drawn with shadows and background colors, which those
  themes remove.
- `Accordion`, `ToggleGroup` and the panel of `Tabs` show keyboard focus.
- The active option of `Combobox`, `MultiColumnCombobox`, `MultiSelect`,
  `MentionInput` and `CommandPalette` has a thin line around it. Gray alone was too
  faint.
- Invalid fields get a clear red ring when they have focus.
- `Popover`, and the calendars and menus in it, scroll when they are taller than the
  window.
- `Stepper` wraps on narrow screens instead of being cut off.
- `Tooltip` stays open while the pointer moves to it slowly.
- The `pulse` of `StatusLabel` and `StatusDot` stops after four seconds.
- Nothing slides or grows for people who ask their system for less motion.
