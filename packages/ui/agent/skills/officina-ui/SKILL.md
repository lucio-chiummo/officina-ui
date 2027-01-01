---
name: officina-ui
description: Build React UI with the Officina UI component library (@officina/ui and the @officina/a2ui, ai, charts, data-grid, editor, media and scheduler packages). Use when a project depends on @officina/ui, or when asked to build screens, forms, tables or dashboards with Officina.
---

# Building with Officina UI

Officina UI is a React 18.3+ and 19 component library themed with CSS variables.
The props in this skill's package are exact for the installed version: check them
instead of guessing.

## Look up before you write

If the `officina` MCP server is connected, use it:

1. `search_components` with what the UI must do, such as "date range" or "file upload".
2. `get_component` for each component you use: import path, props, examples.
3. `list_tokens` for colours, radii, shadows and motion.
4. `check_usage` on every file you write, and fix what it reports.

Without the server, read `node_modules/@officina/ui/agent/data.json`. It has, per
component, the module to import it from (`import`), its `status`, every prop with its type, and
the docs page with examples (`pages`). Search it rather than loading it whole.
The docs are also at https://officina-ui-docs.vercel.app/llms.txt, but they
describe the latest version, not necessarily the installed one.

## Rules

- **Import from each component's entry point**, such as
  `import { Button } from '@officina/ui/button'`. Most are named after the
  component in kebab-case, but not all: `Input` is in `@officina/ui/form` and
  `Stack` in `@officina/ui/layout`, so look the path up. Hooks are in
  `@officina/ui/hooks`. The root `@officina/ui` works but loads more.
- **Large components have their own packages.** Install them at the same version
  as `@officina/ui`:

  | Package               | Components                                        |
  | --------------------- | ------------------------------------------------- |
  | `@officina/a2ui`      | `A2UIRenderer`                                    |
  | `@officina/ai`        | `AIConversation` and its parts                    |
  | `@officina/charts`    | `LineChart`, `BarChart`, `PieChart`, other charts |
  | `@officina/data-grid` | `DataTable`, `DataGrid`, filters, `ExportToolbar` |
  | `@officina/editor`    | `Editor`, `CodeEditor`                            |
  | `@officina/media`     | `Player`, `ImageLightbox`, `ImageCropper`         |
  | `@officina/scheduler` | `Scheduler`, `Calendar`                           |

  `@officina/data-grid` also needs `@tanstack/react-table`.

- **Import the styles once**, at the app entry, before the app's own CSS:
  `import '@officina/ui/tokens.css'` then `import '@officina/ui/styles.css'`. Put
  the `officina-ui` class on `<body>` unless the app uses Tailwind. Tailwind is
  not required.
- **Use tokens, never hard-coded colours**: `var(--color-accent)`,
  `var(--color-fg-muted)`, `var(--radius-md)`. With Tailwind, write
  `bg-[var(--color-bg-subtle)]`. Dark mode is `data-theme="dark"` or the `dark`
  class on `<html>`; components follow it by themselves.
- **Never use `oui:` classes** in app code. They are internal and change between
  releases. Pass your own `className` instead; it wins over Officina's styles.
- **Prefer stable components.** Each has a status: `stable`, `beta` (may change in a
  minor version) or `experimental` (may also be removed). Use an experimental one
  only when the user asks for it or nothing else fits.
- **Use only props that exist.** Variants and sizes take fixed strings, such as
  `variant="primary"` on `Button`: read the allowed values, do not invent them.
- **Keep it accessible.** Give icon-only buttons and inputs without a visible
  label an `aria-label` or the component's `label` prop.

## Example

```tsx
import { Button } from '@officina/ui/button';
import { Card } from '@officina/ui/card';
import { Input } from '@officina/ui/form';
import { Stack } from '@officina/ui/layout';

export function Signup() {
  return (
    <Card>
      <form>
        <Stack gap={3}>
          <Input
            type="email"
            name="email"
            placeholder="you@example.com"
            aria-label="Email"
            required
          />
          <Button type="submit" variant="primary">
            Sign up
          </Button>
        </Stack>
      </form>
    </Card>
  );
}
```

Run `check_usage` on code like this before you show it.
