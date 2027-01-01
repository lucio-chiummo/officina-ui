# Officina UI

An open-source React library of more than 200 components, themed with design
tokens.

- **Package:** `@officina/ui` (Apache-2.0)
- **Docs:** [officina-ui-docs.vercel.app](https://officina-ui-docs.vercel.app/) —
  live demos and API reference for every component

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

## For coding agents

The docs are available as plain text:
[llms.txt](https://officina-ui-docs.vercel.app/llms.txt) lists every page, and
adding `.md` to a docs URL returns that page as Markdown.

## License

Apache-2.0 © Lucio Chiummo
