import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const primitives = fileURLToPath(new URL('../src/components/primitives', import.meta.url));

/** JSONViewer → json-viewer, DataTable → data-table, useMediaQuery → use-media-query. */
const kebab = (name) =>
  name
    .replace(/([a-z\d])([A-Z])/g, '$1-$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
    .toLowerCase();

/**
 * Public entry points besides the root: @officina/ui/<key> maps to src/<value>.
 * Every component folder with an index.ts gets one.
 */
export const entries = {
  hooks: 'hooks/index.ts',
  tokens: 'tokens.ts',
  // Translations of the built-in text, for OfficinaProvider.
  'messages/de': 'lib/i18n/locales/de.ts',
  'messages/ar': 'lib/i18n/locales/ar.ts',
  ...Object.fromEntries(
    readdirSync(primitives)
      .filter((name) => existsSync(`${primitives}/${name}/index.ts`))
      .map((name) => [kebab(name), `components/primitives/${name}/index.ts`]),
  ),
};
