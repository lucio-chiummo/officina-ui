---
'@officina/a2ui': minor
'@officina/ui': patch
---

`A2UIRenderer` supports the functions between agent and renderer of A2UI 1.0. A button can
run a function of the agent with `onFunctionCall`: it waits for the answer, and says when
the function fails or no answer comes in time. With `answerA2UIMessage`, the agent can use
`formatNumber`, `formatCurrency` and `formatDate` in the user's language.
