# Officina UI: A2UI

Screens that AI agents describe as data, drawn with Officina UI components. Supports
[A2UI](https://a2ui.org) 1.0.

```bash
pnpm add @officina/a2ui @officina/ui
```

Set up `@officina/ui` first, as the
[installation guide](https://officina-ui-docs.vercel.app/docs/installation)
describes. Its stylesheet covers this package too. Keep both at the same version.

```tsx
import { A2UIRenderer, applyA2UIMessage, type A2UISurfaces } from '@officina/a2ui';
import { useState } from 'react';

const [surfaces, setSurfaces] = useState<A2UISurfaces>({});

// For each message of the agent:
setSurfaces((current) => applyA2UIMessage(current, message));

<A2UIRenderer
  surfaces={surfaces}
  onSurfacesChange={setSurfaces}
  onAction={(message) => sendToAgent(message)}
/>;
```

Give `@officina/a2ui/catalog.json` to the agent, so that it knows the components.

## License

Apache-2.0 © Lucio Chiummo
