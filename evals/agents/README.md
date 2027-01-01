# Agent eval

The Phase 1 exit test in `docs/enterprise-plan.md`: does `@officina/mcp` with the
Officina skill help coding agents write screens that compile and use only real
props?

`run.mjs` packs the packages, installs them in a new project, and asks Claude Code
to build each of the 30 screens in `prompts.json` twice: once with no help, once
with the MCP server and the skill. Both runs use no user settings, plugins or other
MCP servers, and cannot run shell commands. Each screen is scored with
`tsc --strict` and with `check_usage`.

```bash
pnpm build:ui
node evals/agents/run.mjs              # all 30, about 25 minutes and US$5
node evals/agents/run.mjs --only 3,7   # some of them
```

It needs the `claude` CLI, signed in. Results go to `results/`.

## Results

| Date       | Model  | Without help: compiles | With MCP and skill: compiles | With MCP: only real props |
| ---------- | ------ | ---------------------- | ---------------------------- | ------------------------- |
| 2026-12-31 | Sonnet | 9/30 (30%)             | 28/30 (93%)                  | 30/30 (100%)              |

Without help, agents mostly invent names from other libraries (`TextField`,
`DialogTrigger`, `TabList`) and props (`loading`, `onCheckedChange`). The two
failures with help were HTML attributes (`id`, `aria-label`, `style`) on components
that do not take them, which `check_usage` let through. It now flags them.
