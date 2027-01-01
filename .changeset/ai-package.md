---
'@officina/ai': minor
'@officina/editor': patch
'@officina/ui': minor
---

New package `@officina/ai`, in beta: `AIConversation` shows a conversation with an
AI assistant, with streamed Markdown answers, progress steps, tool calls, approval
cards, sources and ratings. It labels generated content, tells people they are
talking to an AI, and reads answers to screen readers sentence by sentence. Links
and images in answers only work for domains you allow.

In `@officina/ui`:

- `AIPrompt` keeps its field usable and focused while an answer is on its way.
- `Chat` announces new messages to screen readers and can be scrolled with the
  keyboard. "Failed" on a message is now the translatable "Not sent".
- `Markdown` and `Editor` keep the styles of links, lists and headings inside an app's
  `not-prose` container.
