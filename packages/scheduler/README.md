# Officina UI: Scheduler

Event calendar and drag-and-drop scheduler for Officina UI.

```bash
pnpm add @officina/scheduler @officina/ui
```

Set up `@officina/ui` first, as the
[installation guide](https://officina-ui-docs.vercel.app/docs/installation)
describes. Its stylesheet covers this package too. Keep both at the same version.

```tsx
import { Scheduler } from '@officina/scheduler';

<Scheduler events={[]} onEventsChange={() => {}} />;
```

## License

Apache-2.0 © Lucio Chiummo
