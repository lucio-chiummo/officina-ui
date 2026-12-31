---
'@officina/ui': minor
---

**Breaking:** all CSS classes now carry an `oui:` prefix, so they cannot clash with
your app's Tailwind or Bootstrap.

- Classes you pass through `className` now always win over a component's own
  styles, including its dark and hover styles.
- If you use Tailwind, remove the `@source` line that points at `@officina/ui`.
- If you do not use Tailwind, utility classes such as `p-4` no longer come with
  `styles.css`. Use your own classes instead.
- If you render components inside Tailwind Typography's `prose`, wrap them in
  `not-prose`.
- Tests or CSS that select components by class name need updating.
- Tailwind's theme variables in `styles.css` are prefixed too: `--spacing` is now
  `--oui-spacing`. The design tokens, such as `--color-accent`, are unchanged.

`BorderBeam` and `GradientText` now animate. Their animation classes had the wrong
name.
