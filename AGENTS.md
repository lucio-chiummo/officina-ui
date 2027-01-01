# Working on Officina UI

React component library and its docs site (`apps/docs`, Next.js + fumadocs). pnpm workspace, Node 22.

## Commands

```bash
pnpm install
pnpm build:ui               # builds every package; run it before lint, typecheck, test and the docs
pnpm typecheck
pnpm lint
pnpm test
pnpm format:check
pnpm drift:generate         # after changing a component's props; commit the result
pnpm docs:props && pnpm agent:generate   # after changing props or docs pages; commit the result
pnpm check:consumer vite8   # also: vite6, vite7, react18, next
pnpm check:size             # after build:ui; fails when a component outgrows its budget
pnpm check:a11y             # after build:ui and build:docs; axe-core on every demo, light and dark
pnpm check:docs-examples    # after build:ui; type-checks every example in the docs and READMEs
pnpm check:mcp-app          # after build:ui; shows examples/mcp-app in a test host
pnpm check:keyboard         # after build:ui and build:docs; keyboard scenarios for core components
pnpm check:forced-colors    # after build:ui and build:docs; focus and selected states in Windows contrast themes
pnpm check:visual           # after build:ui and build:docs; pictures of stable components, --update after an intended change
```

`check:consumer` packs the packages, installs them in a new app outside the
workspace, and checks them in a browser. Run it after changing the build, the
dependencies, the CSS or an import from a dependency: the docs site cannot catch
those faults, because it runs its own Tailwind and resolves packages through the
workspace. It uses Chrome, or the browser in `CHROMIUM_PATH`.

## Conventions

- `packages/ui` is the core, published as `@officina/ui`. Components with large
  dependencies live in `packages/{a2ui,ai,charts,data-grid,editor,media,scheduler}/src/<Name>/`
  and are exported from `src/index.ts`. Those packages import the core only as
  `@officina/ui/<entry>`, with shared helpers in `@officina/ui/internal`. The core
  never imports them.
- `@officina/ui/styles.css` holds the styles of every package. Do not add a
  stylesheet per package: a class repeated in a later file would override
  responsive and state variants of an earlier one.
- Core components live in `packages/ui/src/components/primitives/<Name>/` and are
  exported from that folder's `index.ts` and from `primitives/index.ts`. The
  folder also becomes an entry point: `JSONViewer` → `@officina/ui/json-viewer`.
- Colors, radii and motion come from the variables in `src/tokens.css`. Do not
  hardcode them. Form controls take their border from `--color-border-input`.
- `src/tokens.css` and `src/tokens.ts` are generated: edit
  `packages/ui/tokens/*.tokens.json` and run
  `pnpm --filter @officina/ui build:tokens`. Then run `pnpm check:contrast`:
  text needs 4.5:1 and control borders 3:1 in the light and dark themes, and
  7:1 and 4.5:1 with more contrast.
- Tailwind classes in `packages/ui` start with `oui:`, before any variant:
  `oui:hover:bg-[…]`. An unprefixed class gets no styles. The docs site uses its
  own, unprefixed Tailwind.
- `src/preferences.css` draws focus and selected states in Windows contrast themes,
  which drop shadows and background colors, and stops transitions for people who ask
  for less motion. A state that is only a background and has no `aria-selected`,
  `aria-pressed` or `aria-current` needs its own `oui:forced-colors:` class.
- Use direction-aware utilities (`ms-2`, `ps-3`, `start-0`, `border-s`,
  `rounded-e`, `text-start`), not left/right ones, so components work in
  right-to-left text. A test fails on physical ones. Mirror arrows and chevrons
  that point forward or back with `oui:rtl:-scale-x-100`.
- Classes must appear as complete strings in the source. `dist/styles.css` only
  contains classes Tailwind can find there.
- React 18.3 and 19 are both supported. Use `forwardRef`, and read another
  element's ref with `getElementRef`, not from its props.
- No inline `<style>` tags: strict content security policies block them.
- Document every prop with a JSDoc comment. The API tables, the Markdown docs
  and the agent data (`packages/ui/agent/data.json`, served by `@officina/mcp`)
  are generated from them.
- Every component page has a `status` in its front matter: `stable`, `beta` or
  `experimental`. New components start as beta. The support page says what each
  label promises.
- Code examples in the docs must pass `check_usage`: the `@officina/mcp` tests
  run it on every one.
- No English written into a component. Put the text in
  `src/lib/i18n/messages.ts` and read it with
  `useMessages('<group>', <group>Text)`, from `@lib/i18n/context` in the core or
  `@officina/ui/internal` in the other packages. Text with a value in it is a
  function. A test fails on hard-coded text.
- Wrap default imports from CommonJS packages in `interopDefault`: some bundlers
  return the whole module.
- GitHub Actions are pinned to commit hashes, with the version in a comment.
  Dependabot updates them; do not add an action by tag.
- Releases, and what a new package needs before its first one: `docs/releasing.md`.
- A change to a package that users will notice needs a changeset
  (`pnpm changeset`) and a test.
