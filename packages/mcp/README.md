# @officina/mcp

An [MCP](https://modelcontextprotocol.io) server that lets coding agents build with
[Officina UI](https://officina-ui-docs.vercel.app/) correctly: it looks up
components, props, examples and tokens, and checks the code an agent writes.

- **Matches your version.** It reads the data shipped inside the `@officina/ui`
  your project has installed, so agents see the props of that version. Without an
  install, or with a version older than 0.4, it uses the copy it was released with.
- **Read-only and local.** It runs on your machine over stdio. It never writes
  files or opens a network connection, so your code stays where it is.

## Add it to your agent

Run it from your project folder, or pass `--project <dir>`.

```bash
# Claude Code
claude mcp add officina -- npx -y @officina/mcp
```

For other agents, such as Cursor or VS Code, add a server with the command
`npx` and the arguments `-y @officina/mcp` to their MCP settings.

## Tools

| Tool                | What it does                                                                                                 |
| ------------------- | ------------------------------------------------------------------------------------------------------------ |
| `search_components` | Finds components by what they do, such as "date range" or "file upload", stable ones first                   |
| `get_component`     | Import path, every prop with type and default, and the docs page with examples                               |
| `list_tokens`       | The CSS variables for colours, radii, shadows and motion, with light and dark values                         |
| `check_usage`       | Checks a file: modules and names it imports, unknown or missing props, wrong values, experimental components |
| `get_guide`         | Installation, theming and the other guides                                                                   |

`check_usage` does not type-check. Run your compiler as well.

## Agent skill

`@officina/ui` also ships a skill that tells agents how to use the library. Copy it
into your project:

```bash
npx @officina/mcp skill                       # to .claude/skills/officina-ui
npx @officina/mcp skill --dir .agents/skills  # elsewhere
```

## Licence

Apache-2.0
