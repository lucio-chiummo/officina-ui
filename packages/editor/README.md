# Officina UI: Editor

Rich text and code editors for Officina UI, built on Tiptap and CodeMirror.

```bash
pnpm add @officina/editor @officina/ui
```

Set up `@officina/ui` first, as the
[installation guide](https://officina-ui-docs.vercel.app/docs/installation)
describes. Its stylesheet covers this package too. Keep both at the same version.

```tsx
import { CodeEditor } from '@officina/editor';

<CodeEditor value="const answer = 42;" />;
```

## License

Apache-2.0 © Lucio Chiummo
