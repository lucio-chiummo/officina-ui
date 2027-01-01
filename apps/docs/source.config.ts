import { defineDocs, defineConfig, frontmatterSchema } from 'fumadocs-mdx/config';
import { z } from 'zod';

import { STATUSES } from './lib/status';

export const docs = defineDocs({
  dir: 'content/docs',
  docs: {
    // Required on component pages: `pnpm agent:generate` fails without it.
    schema: frontmatterSchema.extend({ status: z.enum(STATUSES).optional() }),
  },
});

export default defineConfig({
  mdxOptions: {
    // Token-driven syntax theme; matches the Officina docs surface.
    rehypeCodeOptions: {
      themes: { light: 'github-light', dark: 'github-dark' },
    },
  },
});
