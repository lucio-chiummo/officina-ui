# Officina UI

An open-source React library of more than 200 components, themed with design
tokens.

- **Package:** `@officina/ui` (Apache-2.0)
- **Docs:** [officina-ui-docs.vercel.app](https://officina-ui-docs.vercel.app/) —
  live demos and API reference for every component; source lives in
  [`apps/docs`](./apps/docs)

## Install

```bash
pnpm add @officina/ui react react-dom @tanstack/react-query @tanstack/react-router
```

Import the token and component CSS once in your app entry:

```tsx
import '@officina/ui/tokens.css';
import '@officina/ui/styles.css';
```

Then add the `officina-ui` class to the element that contains your app, usually
`<body>`. Tailwind is not required; if you use it, see the
[installation guide](https://officina-ui-docs.vercel.app/docs/installation).

## Packages

Components with large dependencies have their own packages. Install the ones you
use next to `@officina/ui`, at the same version. They need no extra stylesheet.

| Package               | Components                                                     |
| --------------------- | -------------------------------------------------------------- |
| `@officina/a2ui`      | `A2UIRenderer`                                                 |
| `@officina/ai`        | `AIConversation` and its parts                                 |
| `@officina/charts`    | `LineChart`, `BarChart`, `PieChart` and the other charts       |
| `@officina/data-grid` | `DataTable`, `DataGrid`, filters, saved views, `ExportToolbar` |
| `@officina/editor`    | `Editor`, `CodeEditor`                                         |
| `@officina/media`     | `Player`, `ImageLightbox`, `ImageCropper`                      |
| `@officina/scheduler` | `Scheduler`, `Calendar`                                        |

## Usage

```tsx
import { Button, Card, CardContent, CardHeader, CardTitle } from '@officina/ui';

export function Example() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Workspace</CardTitle>
      </CardHeader>
      <CardContent>
        <Button>Invite member</Button>
      </CardContent>
    </Card>
  );
}
```

For dark mode, set `data-theme="dark"` on `<html>`.

## Repository layout

```
packages/ui     # @officina/ui — the core library, and the CSS for every package
packages/*      # a2ui, ai, charts, data-grid, editor, media, scheduler and mcp
apps/docs       # documentation site (Next.js + fumadocs)
```

## Develop

```bash
pnpm install
pnpm build:ui      # build all the packages
pnpm dev:docs      # run the docs site against the built library
```

`pnpm check:consumer vite8` installs the packed packages in a new app and checks
that it renders. See [AGENTS.md](./AGENTS.md) for the other checks.

## License

Apache-2.0 © Lucio Chiummo
