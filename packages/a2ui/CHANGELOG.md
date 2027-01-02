# @officina/a2ui

## 0.4.0

### Minor Changes

- 7c19b0a: `A2UIRenderer` supports the functions between agent and renderer of A2UI 1.0. A button can
  run a function of the agent with `onFunctionCall`: it waits for the answer, and says when
  the function fails or no answer comes in time. With `answerA2UIMessage`, the agent can use
  `formatNumber`, `formatCurrency` and `formatDate` in the user's language.
- c2c69b0: New package, in beta: `A2UIRenderer` shows screens that an AI agent describes as data,
  with the [A2UI](https://a2ui.org) 1.0 protocol. Its catalog has 26 components, from
  tables to forms with checks. The agent can run no code, links only work for domains
  you allow, and everything it sends is checked.
- 2d81ae5: `@officina/ai` and `@officina/a2ui` hold up against more of what an agent can send:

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

### Patch Changes

- 5a9de72: `MultiViewCalendar` and `DateRangeFilter` open on the month of their value, not on today's.
  `DatePicker` takes an `aria-label`, and screen readers read the chosen date after it. `DateInput`
  in A2UI now uses the name that the agent gives for screen readers, and has its date read too.
- Updated dependencies [fc6bfa8]
- Updated dependencies [7c19b0a]
- Updated dependencies [c5a79cd]
- Updated dependencies [24a000e]
- Updated dependencies [c65d8a0]
- Updated dependencies [5246a19]
- Updated dependencies [2d81ae5]
- Updated dependencies [6f1aaee]
- Updated dependencies [6c3104a]
- Updated dependencies [bb5c0bf]
- Updated dependencies [5a9de72]
- Updated dependencies [cf6b5b3]
- Updated dependencies [6df3e5b]
- Updated dependencies [3c905e3]
- Updated dependencies [abb8b4f]
- Updated dependencies [8d4860c]
- Updated dependencies [70539de]
- Updated dependencies [a287f05]
- Updated dependencies [7f6590e]
- Updated dependencies [fdb54bc]
- Updated dependencies [3c8db56]
- Updated dependencies [cfe6718]
- Updated dependencies [7f6590e]
- Updated dependencies [fb24ab0]
- Updated dependencies [47b2a9c]
- Updated dependencies [598d027]
- Updated dependencies [74f08cb]
- Updated dependencies [b069cdb]
- Updated dependencies [9423c94]
- Updated dependencies [7d2e2d7]
- Updated dependencies [058144c]
- Updated dependencies [a58f39c]
- Updated dependencies [48a86a8]
- Updated dependencies [09ebce7]
- Updated dependencies [33522db]
- Updated dependencies [c4b018c]
- Updated dependencies [0b512ec]
- Updated dependencies [7f6590e]
- Updated dependencies [e343d1e]
- Updated dependencies [8124cbb]
- Updated dependencies [88a8ee9]
- Updated dependencies [21f9e2d]
- Updated dependencies [799b4f2]
- Updated dependencies [3c19db0]
- Updated dependencies [ac40c02]
- Updated dependencies [c0c8699]
- Updated dependencies [2cb9d93]
- Updated dependencies [212aa16]
- Updated dependencies [ab306db]
- Updated dependencies [4c202dd]
- Updated dependencies [440ed3d]
- Updated dependencies [a28ffe0]
- Updated dependencies [a1fb632]
  - @officina/ui@0.4.0
