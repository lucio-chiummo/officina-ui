# Officina UI

The complete Officina React component library — 250+ primitives, token-driven
theming, and composable components, shipped as a single install.

- **Package:** `@officina/ui` (Apache-2.0)
- **Docs:** [officina-ui-docs.vercel.app](https://officina-ui-docs.vercel.app/) —
  live demos and API reference for every component; source lives in
  [`apps/docs`](./apps/docs)

## Install

```bash
pnpm add @officina/ui react react-dom @tanstack/react-query @tanstack/react-router @tanstack/react-table
```

Import the token and component CSS once in your app entry:

```tsx
import '@officina/ui/tokens.css';
import '@officina/ui/styles.css';
```

Then add the `officina-ui` class to the element that contains your app, usually
`<body>`. Tailwind is not required; if you use it, see the
[installation guide](https://officina-ui-docs.vercel.app/docs/installation).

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
packages/ui     # @officina/ui — the published component library
apps/docs       # documentation site (Next.js + fumadocs)
```

## Develop

```bash
pnpm install
pnpm build:ui      # build the library
pnpm dev:docs      # run the docs site against the built library
```

`pnpm check:consumer vite8` installs the packed library in a new app and checks
that it renders. See [AGENTS.md](./AGENTS.md) for the other checks.

## License

Apache-2.0 © Lucio Chiummo
