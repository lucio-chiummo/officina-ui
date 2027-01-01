import {
  applyDocumentTheme,
  applyHostFonts,
  applyHostStyleVariables,
  type McpUiHostContext,
} from '@modelcontextprotocol/ext-apps';

// The host's variable → the Officina tokens that take its value.
const SURFACES: Record<string, string[]> = {
  '--color-background-primary': ['--color-bg-base'],
  '--color-background-secondary': ['--color-bg-subtle'],
  '--color-background-tertiary': ['--color-bg-muted'],
  '--color-text-primary': ['--color-fg-base'],
  // Not the host's tertiary text, which is often too faint to read.
  '--color-text-secondary': ['--color-fg-muted', '--color-fg-subtle'],
  '--color-border-primary': ['--color-border-strong'],
  '--color-border-tertiary': ['--color-border', '--color-border-subtle'],
};
const SHAPES: Record<string, string[]> = {
  '--border-radius-xs': ['--radius-xs'],
  '--border-radius-sm': ['--radius-sm'],
  '--border-radius-md': ['--radius-md'],
  '--border-radius-lg': ['--radius-lg'],
  '--border-radius-xl': ['--radius-xl'],
};
// The host's --shadow-sm, --shadow-md and --shadow-lg have the same names as ours.

/**
 * Makes the app look like the host it is shown in. The accent and status colors stay your own,
 * and so do the borders of form fields, which must stand out from the background.
 */
export function applyHostTheme(context: McpUiHostContext) {
  const root = document.documentElement;
  // Sets data-theme, which Officina's dark theme listens to, and color-scheme.
  if (context.theme) applyDocumentTheme(context.theme);
  if (context.locale) root.lang = context.locale;
  if (context.styles?.css?.fonts) applyHostFonts(context.styles.css.fonts);

  const variables = context.styles?.variables;
  if (!variables) return;
  applyHostStyleVariables(variables);

  const given = new Map(Object.entries(variables).filter(([, value]) => value));
  const map = (group: Record<string, string[]>) => {
    for (const [name, tokens] of Object.entries(group)) {
      for (const token of tokens) {
        if (given.has(name)) root.style.setProperty(token, `var(${name})`);
      }
    }
  };
  // The host's background with our text, or the reverse, could be unreadable.
  if (given.has('--color-background-primary') && given.has('--color-text-primary')) map(SURFACES);
  map(SHAPES);
}
