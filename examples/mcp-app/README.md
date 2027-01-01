# MCP app starter

An app that Claude, ChatGPT, VS Code and other
[MCP Apps](https://github.com/modelcontextprotocol/ext-apps) hosts show inside a
conversation. Ask for your orders, and a table appears in which you can refund one.

| File                | What it does                                                         |
| ------------------- | -------------------------------------------------------------------- |
| `server.ts`         | MCP server with two tools, and the app as a resource                 |
| `src/OrdersApp.tsx` | The app, made of Officina components                                 |
| `src/host-theme.ts` | Gives Officina's tokens the host's colors, corners, shadows and font |
| `vite.config.ts`    | Builds one HTML file, because hosts block every other request        |

## Use it

Copy this folder, then take the library from npm instead of this repository:

```bash
npm pkg set "dependencies[@officina/ui]=latest"
```

```bash
npm install && npm run build
```

Then connect a host in one of two ways:

- **On your computer**, as in Claude Desktop: run `npx tsx server.ts --stdio` as a
  local server, with the full path of `server.ts`.
- **Over HTTP**: `npm start` serves `http://localhost:3001/mcp`. Hosts on the web need
  a public address. Set `ALLOWED_HOST` to its host name.

## Before real use

- The server has example data and **no sign-in**. Add authorization before you give
  it a public address, and check in your API what each user may do.
- `refund_order` has `visibility: ['app']`, so hosts do not offer it to the model and
  only a click refunds. That is a promise of the host, not a security check.

## Good to know

- Hosts make the frame as high as the app. `Modal`, and long menus, would be cut off:
  ask in the page instead, as the refund does.
- Apps that load images or call an API directly must list the addresses in
  `_meta.ui.csp` of the resource. Calling a tool needs nothing.
- The accent color stays yours. Set `--color-accent` and its variants after
  `tokens.css` to change it.
