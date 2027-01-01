# Officina UI: AI

Conversations with AI assistants for Officina UI: streamed answers, tool calls,
approvals and sources.

```bash
pnpm add @officina/ai @officina/ui
```

Set up `@officina/ui` first, as the
[installation guide](https://officina-ui-docs.vercel.app/docs/installation)
describes. Its stylesheet covers this package too. Keep both at the same version.

```tsx
import { AIConversation } from '@officina/ai';

<AIConversation messages={[]} onSend={(text) => console.log(text)} />;
```

## License

Apache-2.0 © Lucio Chiummo
