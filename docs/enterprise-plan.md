# Officina UI: plan for enterprise use

Written 30 December 2026, based on `@officina/ui` 0.2.2 (commit `b6593aa`). The package on npm is
byte-identical to that commit, so the test results below apply to what people install today.

## Summary

Officina UI is not ready for an enterprise pilot yet. The first obstacle is the installation, not a
missing feature: in a new Vite 8 app that follows the published guide, the build fails. Once that is
worked around, the README example crashes. On Vite 6 and 7 it runs, but with no styling.

The plan has five phases:

| Phase                                | Result                                                                  | Release                                |
| ------------------------------------ | ----------------------------------------------------------------------- | -------------------------------------- |
| 0. Repair the install                | The documented install works, with no known vulnerabilities             | 0.2.3, 0.3.0                           |
| 1. Restructure the package           | Teams download and audit only what they use                             | 0.4                                    |
| 2. Accessibility, languages, theming | A defined set of components meets WCAG 2.2 AA and works in any language | 0.5 to 0.9                             |
| 3. Trust                             | Support policy, security evidence, stable API                           | 1.0                                    |
| 4. AI protocols                      | Agents can build with Officina, and Officina can render agent output    | Starts in Phase 0, main part after 1.0 |

Three choices shape the rest:

1. **Guarantee about 60 components, not all 215.** One maintainer cannot audit and support 215
   components at enterprise level. The rest stay available, labelled as beta.
2. **Do the cheap AI work early and the protocol work late.** Documentation for agents costs little
   because the component data already exists. Agent-rendered UI needs a stable API first.
3. **Add no new components until 1.0**, except the AI set in Phase 4.

Phases end when their exit test passes, not on a date.

## What blocks adoption today

I installed the package in clean apps, ran the tests, and audited dependencies and tokens.

### Installation

| Finding                                                 | Evidence                                                                                                                                                                                                                                                                                                          |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The build fails with the documented install             | The "optional" TanStack packages are imported by the main file, so Vite 8 stops with missing exports. The docs say this only fails when a component renders.                                                                                                                                                      |
| With those packages added, the app crashes on Vite 8    | The production build of the README example crashes. In dev mode every import crashes, even a single `Button`. Cause: `Scheduler.tsx:62` calls a CommonJS default import when the library loads. Charts have the same fault and crash when they render. Vite 6, Vite 7 and the Next.js docs site are not affected. |
| Components have no styling unless the app uses Tailwind | The docs say Tailwind is not required and that compiled CSS is included. The shipped `styles.css` is 1.4 KB and contains no component styles.                                                                                                                                                                     |
| The documented dark mode does not work                  | The docs say to use `data-theme`. The tokens only react to a `.dark` class, while `Scrollbar` only reads `data-theme`.                                                                                                                                                                                            |
| The npm page is empty                                   | The package has no README.                                                                                                                                                                                                                                                                                        |

### Security and size

| Finding                                                         | Evidence                                                                                                |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Every install has 2 high-severity advisories with no fix on npm | Both come from `xlsx` 0.18.5. Many companies block installs on this alone.                              |
| Large dependency tree                                           | 400 packages and 592 MB in `node_modules`, including one install script (`core-js`).                    |
| One `Button` is expensive                                       | It adds 62 KB of gzipped JavaScript to a plain React page, plus 19 KB of CSS from unrelated components. |
| Strict content security policies will block a style             | `NumberInput` renders an inline `<style>` tag.                                                          |
| Strict TypeScript projects get an error                         | With `skipLibCheck: false`, types for `react-big-calendar` are missing.                                 |

### Accessibility and languages

| Finding                                   | Evidence                                                                                                                                                                              |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Almost no automated accessibility testing | 249 tests pass with 63% line coverage, but only one test runs an accessibility scan. No test runs in a real browser.                                                                  |
| Some colours fail WCAG AA contrast        | Below 4.5:1: info button in light mode (3.68), primary button in dark mode (4.43), subtle text in dark mode (3.67). Input borders are 1.48 light and 1.70 dark, against a 3:1 target. |
| Chat does not announce new messages       | `Chat` and `AIPrompt` have no live regions for screen readers.                                                                                                                        |
| English is hard-coded                     | About 100 labels and placeholders. `Calendar` and `Scheduler` only support `en-US`. `CurrencyInput` defaults to `en-US`, although its docs say it uses the user's locale.             |
| No right-to-left support                  | 98 left/right style classes against 9 direction-aware ones.                                                                                                                           |

### What is already good

- Releases use npm trusted publishing with provenance, so buyers can verify where a build came from.
- The code is Apache-2.0, and dependency licences are permissive. One package, `cldrjs`, declares no
  licence in the lockfile and needs a manual check.
- TypeScript is strict, linting covers accessibility rules, and rendered Markdown is sanitised.
- The docs already generate structured data for every component's props. That is the base for the AI
  work.

## What the research says

### What companies need

- **Accessibility evidence is standard among competitors.** [AG Grid][aggrid],
  [KendoReact][kendo] and [Material UI][mui] all publish conformance reports.
- **WCAG 2.2 AA is the right target.** The European standard EN 301 549 v4.1.1 now uses it. As of
  September 2026 the legal reference was [still the older version][en301549], based on WCAG 2.1.
- **The EU Cyber Resilience Act reaches your customers first.** Manufacturers have had to
  [report exploited vulnerabilities][cra] since 11 September 2026, so they will ask suppliers for
  dependency and vulnerability data. Open source that its maker does [not monetise][cra-oss] is
  generally out of scope. Selling a paid edition could change that for you.
- **Provenance alone is no longer enough.** Several 2026 npm attacks went through legitimate release
  pipelines. npm now offers [staged publishing][staged], where a person approves each release with
  two-factor authentication.

### What the people using it need

- **Design system teams are short of people.** In a [2026 survey of 147 practitioners][zeroheight],
  3 in 5 teams were understaffed, and adoption was the top challenge for the fifth year. A library
  has to reduce work: working defaults, migration tools, and accessibility guidance per component.
- **Only 40% of those teams have a token pipeline.** Tokens in the [stable standard format][dtcg]
  give them one.
- **Many developers are still on React 18.** In the [State of React 2025 survey][react-survey], 48%
  used React 19 daily and 41% used React 18. Officina requires 19. I found no enterprise-only data.
- **Users need to know when they are dealing with AI.** The EU's [transparency rules][ai-act] have
  applied since 2 August 2026. Chat and AI components should make disclosure easy.

### Which AI standards to adopt

A [July 2026 study of 21 design systems][ai-ds] found an MCP server in 20, agent skills in 19 and
`llms.txt` in 15. A [separate audit of 37][ai-37] found fewer (14 with an MCP server), so the exact
share depends on the sample. Among leading open-source systems these are now expected.

| Standard                              | What it does                                                    | Decision                                                                                  |
| ------------------------------------- | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `llms.txt`, `AGENTS.md`, agent skills | Teach coding agents to use the library correctly                | **Now**, Phase 0 to 1                                                                     |
| [MCP][mcp] server                     | Lets agents look up components, props and tokens                | **Phase 1.** The July 2026 version removed sessions, which suits a read-only server.      |
| [Design Tokens 2025.10][dtcg]         | Shares tokens between code, Figma and other tools               | **Phase 2**                                                                               |
| [MCP Apps][mcp-apps]                  | Shows interactive UI inside Claude, ChatGPT, VS Code and others | **Phase 4.** Stable since January 2026.                                                   |
| [A2UI][a2ui]                          | Agents describe a screen as data, and your components render it | **Phase 4**, in a separate package. The spec is at 1.0, but its React package is at 0.17. |
| [AG-UI][ag-ui]                        | Streams agent events to an app                                  | **Phase 4**, as an adapter for the chat components                                        |
| [WebMCP][webmcp]                      | Lets web pages offer tools to browser agents                    | **Wait.** Still a draft, in trial in Chrome and Edge only.                                |

## The plan

Sizes are relative: S, M, L.

### Phase 0: repair the install

**Status: done** on 30 December 2026, not yet released. The exit test passes. The findings above
describe 0.2.2.

| #   | Work                                                                                                                                                     | Size |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| 0.1 | Fix the `Scheduler` import, and check every other CommonJS default import for the same fault                                                             | S    |
| 0.2 | Make the three TanStack packages required for now. Phase 1 makes them optional again, properly.                                                          | S    |
| 0.3 | Replace `xlsx` with a small built-in writer, loaded only when someone exports. It uses `fflate`, which `jspdf` already installs, so it adds no packages. | S    |
| 0.4 | Ship compiled CSS, with a small reset limited to Officina components                                                                                     | M    |
| 0.5 | Make `data-theme` and `.dark` both work                                                                                                                  | S    |
| 0.6 | Correct the docs (Tailwind, dark mode, optional packages) and add a package README                                                                       | S    |
| 0.7 | Add a CI job that packs the library, installs it in new Vite 6, 7, 8 and Next.js apps, and checks the rendered result in dev and production              | M    |
| 0.8 | Publish `llms.txt`, Markdown versions of the docs pages, and `AGENTS.md`                                                                                 | S    |

Item 0.7 matters most. The docs site hides these faults because it uses the library from inside the
repository and has its own Tailwind setup.

I tested 0.1 and 0.4 in a scratch copy. The README components then rendered with styling on Vite 8
without Tailwind in the app. The full CSS was 79 KB, or 12 KB gzipped. It does need the reset in
0.4: without one, an input overflowed its card.

**Exit test:** the 0.7 job passes everywhere, and `npm audit` on a clean install reports nothing.

### Phase 1: restructure the package

**Status: done** on 31 December 2026, not yet released (1.2, 1.3 and 1.7 wait for 0.4). The
exit test passes:

- `Button` adds 7.9 KB gzipped, against a limit of 25 KB.
- The core package has no install scripts, and React 18 and 19 pass the consumer checks.
- Agents, measured with `evals/agents` on 30 fixed prompts with Sonnet: 9 of 30 screens compiled
  without help, 28 of 30 with `@officina/mcp` and the skill. With them, all 30 used only real
  props.

The editors still insert `<style>` tags, which 2.5 has to solve with a nonce.

| #   | Work                                                                                                                                                                                                  | Size |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| 1.1 | Add an entry point per component, such as `@officina/ui/button`                                                                                                                                       | M    |
| 1.2 | Move heavy features into their own packages: `charts`, `data-grid`, `editor`, `scheduler`, `media`. `@officina/ui` keeps the core.                                                                    | L    |
| 1.3 | Prefix all generated CSS classes, so they cannot clash with a company's Tailwind or Bootstrap                                                                                                         | M    |
| 1.4 | Support React 18.3 alongside 19, and test both. I found no React 19-only APIs in the source, but have not run it on 18.                                                                               | M    |
| 1.5 | Remove inline `<style>` tags and test under a strict content security policy                                                                                                                          | S    |
| 1.6 | Set size limits in CI, and type-check with `skipLibCheck: false`                                                                                                                                      | S    |
| 1.7 | Ship agent skills in the package and release `@officina/mcp`: search components, read props and examples, read tokens, check usage. Read-only. It runs locally, so company code stays on the machine. | M    |

In the same scratch copy, a separate `Button` entry point cut its cost from 62 KB to 24 KB.

Items 1.2 and 1.3 are breaking changes. Do them now, while there are few users, and ship a codemod
that rewrites imports.

**Exit test:** `Button` adds at most 25 KB gzipped, the core package has no install scripts, and both
React versions pass. For agents: from 30 fixed prompts, record how many generated screens compile
and use only real props, with and without the MCP server and skills.

### Phase 2: accessibility, languages and theming

**Status** on 1 January 2027, not yet released: 2.1, 2.2, 2.3, 2.5, 2.6 and 2.7 are done. For 2.3,
every demo is scanned with axe-core in Chrome, light and dark, and the issues it found are fixed;
60 components have keyboard tests in Chrome, and every stable one is compared with its
picture in light, dark and right-to-left and checked in two contrast themes. Our own
review against the keyboard and visual criteria of WCAG 2.2 AA is done, and its findings are
fixed, but it does not replace 2.8. Two things need a mouse or touch still: selecting empty slots in `Scheduler`, and the zoom slider
of `CandlestickChart`. For 2.4, the pages of 64 components list their keys; testing with screen
readers needs people, and so does 2.8.

| #   | Work                                                                                                                                           | Size |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| 2.1 | Choose the enterprise core of about 60 components and label every component stable, beta or experimental                                       | S    |
| 2.2 | Fix the failing colours and check all token pairs in CI                                                                                        | S    |
| 2.3 | For each core component: accessibility scan, keyboard tests in a real browser, and visual tests in light, dark and right-to-left               | L    |
| 2.4 | Test the core by hand with NVDA, JAWS and VoiceOver, and publish keyboard and screen reader notes                                              | L    |
| 2.5 | Add an `OfficinaProvider` for language, text direction, theme, CSP nonce and overlay container. Move all built-in text into it.                | L    |
| 2.6 | Replace left/right styles with direction-aware ones, and accept any locale in date and number components                                       | M    |
| 2.7 | Make standard-format token files the source, and generate CSS, TypeScript and Figma variables from them. Add high-contrast and compact themes. | M    |
| 2.8 | Commission an independent audit, then publish a conformance report covering WCAG 2.2, EN 301 549 and Section 508                               | L    |

**Exit test:** the core has no known WCAG 2.2 AA failures, or each one is listed in the report. One
demo app runs fully in German and Arabic.

### Phase 3: trust and version 1.0

**Status** on 1 January 2027, not yet released: 3.1 and 3.5 are written (Support, and Security
and data, in the docs). For 3.2 and 3.3, releases attach a bill of materials, actions are pinned,
and CodeQL runs; staged publishing and branch protection are repository settings, left to you.

| #   | Work                                                                                                                                                   | Size |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ---- |
| 3.1 | Publish a support policy. Suggested: security fixes for the previous major version for 12 months, and one minor version of warning before any removal. | S    |
| 3.2 | Attach a software bill of materials to each release, and publish response targets for security reports                                                 | S    |
| 3.3 | Harden releases: staged publishing with manual approval, GitHub Actions pinned to commit hashes, code scanning, a protected main branch                | S    |
| 3.4 | Add a second maintainer with release rights                                                                                                            | M    |
| 3.5 | Write the pages reviewers ask for: security, data handling, browser support, licences, upgrade guides                                                  | M    |
| 3.6 | Run pilots with two or three companies and fix what they find                                                                                          | L    |

A single maintainer is a risk that enterprise reviewers will raise, and code cannot solve it. Start
looking for the second person during Phase 1.

**Exit test:** at least one pilot company has it in production and has passed its own security and
accessibility review.

### Phase 4: AI interfaces and protocols

**Status:** 4.1, 4.2 and 4.4 are done as a first beta, not yet released. 4.3 is done in
`examples/mcp-app`, tested with a host of our own. Still open: trying it in two real hosts,
which needs accounts there.

| #   | Work                                                                                                                                                                                                                  | Size |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| 4.1 | `@officina/ai`: messages with text, sources, tool calls and results; approval cards for agent actions; progress steps; AI labels; feedback; stop, retry and error states; screen reader announcements while streaming | L    |
| 4.2 | Adapter from AG-UI events to those components                                                                                                                                                                         | M    |
| 4.3 | MCP Apps starter: a single-file build, with host theme variables mapped to Officina tokens                                                                                                                            | M    |
| 4.4 | `@officina/a2ui`: a versioned catalogue of about 25 core components that agents can use to describe screens                                                                                                           | M    |

Today `Chat` only accepts plain text from "user" or "other", so 4.1 is a rebuild.

Safety rules for this phase:

- Agents send data, never code.
- Links and images are limited to approved domains.
- Any action that changes something needs a user click on an approval card.

**Exit test:** one demo agent works in a normal web app through AG-UI and in at least two MCP Apps
hosts, using the same components.

## Leave out for now

- **WebMCP**, until it is on by default in at least one browser.
- **Figma Code Connect.** It needs a maintained Figma library first, and only 3 of the 21 systems
  studied have it.
- **Copy-paste distribution of core components**, as shadcn does. Companies need security fixes to
  arrive as a version update. The format would suit page templates later.
- **Vue, Angular or Web Component versions.**

## Decisions for you

Decided: the library stays free until 1.0, and breaking changes in 0.4 are accepted.

| Decision                                       | My recommendation                               | Why it matters                                                                                          |
| ---------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Free or paid?                                  | Stay free until 1.0, then consider paid support | A paid product may bring legal duties under the Cyber Resilience Act. Get legal advice before charging. |
| Limit the guarantee to about 60 components?    | Yes                                             | Without this limit, Phases 2 and 3 are too large for a small team.                                      |
| Accept breaking changes in 0.4?                | Yes                                             | The same changes after 1.0 would hurt real customers.                                                   |
| Support React 18?                              | Yes, until 2.0                                  | It opens the library to teams that have not upgraded.                                                   |
| Budget for an independent accessibility audit? | Yes, in Phase 2                                 | A self-written report carries less weight with buyers.                                                  |

## Limits of this research

- The survey figures come from developers and design system teams in general, not only enterprises.
- The sources for the EU AI Act, WebMCP and State of React figures are secondary. Check the
  originals before making legal claims.
- I did not test with screen readers, on React 18, or under a strict content security policy.

[aggrid]: https://www.ag-grid.com/react-data-grid/accessibility-conformance-report-vpat/
[kendo]: https://www.telerik.com/kendo-react-ui/components/accessibility/accessibility-compliance
[mui]: https://mui.com/material-ui/getting-started/accessibility/
[en301549]: https://accessible-eu-centre.ec.europa.eu/content-corner/news/european-accessibility-standard-en-301-549-has-been-updated-2026-09-07_en
[cra]: https://digital-strategy.ec.europa.eu/en/policies/cra-reporting
[cra-oss]: https://digital-strategy.ec.europa.eu/en/policies/cra-open-source
[staged]: https://docs.npmjs.com/staged-publishing
[zeroheight]: https://report.zeroheight.com/2026/
[dtcg]: https://www.w3.org/community/design-tokens/2025/10/28/design-tokens-specification-reaches-first-stable-version/
[react-survey]: https://strapi.io/blog/state-of-react-2025-key-takeaways
[ai-act]: https://www.joneswalker.com/en/insights/blogs/ai-law-blog/yes-august-2-still-matters-the-eu-approved-a-high-risk-ai-delay-but-most-trans.html
[ai-ds]: https://state-of-ai-in-design-systems.netlify.app/
[ai-37]: https://www.designsystems.one/ai-ready/systems
[mcp]: https://blog.modelcontextprotocol.io/posts/2026-07-28/
[mcp-apps]: https://blog.modelcontextprotocol.io/posts/2026-01-26-mcp-apps/
[a2ui]: https://github.com/a2ui-project/a2ui/blob/main/specification/v1_0/docs/a2ui_protocol.md
[ag-ui]: https://docs.ag-ui.com/introduction
[webmcp]: https://www.spronta.com/blog/state-of-webmcp-july-2026/
