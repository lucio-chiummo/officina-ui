---
'@officina/a2ui': minor
'@officina/ai': minor
'@officina/ui': minor
---

`@officina/ai` and `@officina/a2ui` hold up against more of what an agent can send:

- Markdown and data that are nested too deep no longer freeze or crash the page.
- `'self'` in `linkDomains` and `imageDomains` no longer allows addresses such as
  `https:example.com`, which lead to another site from pages without HTTPS.
- An approval card warns when the agent does not say which call it is for, and shows
  arguments as written when JavaScript would round them.
- Events that arrive late or twice no longer add answers, and agent updates no longer
  take the focus from a field, wipe what the user entered or delete a list row.
- `checkA2UIMessage` also finds wrong paths, components in themselves and fields that
  store their value nowhere.
- Long answers stream faster, because only the part that grows is read again.

In `@officina/ui`:

- `NumberInput` lets users type a number whose first digits are outside of `min` and
  `max`, such as 25 with a minimum of 10. It is corrected when they leave the field or
  press Enter, and until then `onChange` is not called. Before, every key was corrected.
- `RadioGroup`, `Checkbox` and `Switch` take `aria-describedby`, and `RadioGroup` and
  `Checkbox` also `aria-label`. An `aria-label` now wins over the visible `label` of a
  `Switch`.
- Items of `Tabs` can have an `id`, which keeps their content when the label changes.
- `Tabs` and `DescriptionList` no longer mix up items with the same name.
