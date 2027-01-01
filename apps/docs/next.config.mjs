import { fileURLToPath } from 'node:url';

import { createMDX } from 'fumadocs-mdx/next';

const withMDX = createMDX();

// Monorepo root (two levels up from apps/docs-next) — pins Turbopack so it does
// not mis-detect a stray lockfile elsewhere on the machine as the workspace.
const workspaceRoot = fileURLToPath(new URL('../..', import.meta.url));

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  turbopack: { root: workspaceRoot },
  // The Officina packages ship ESM that must be transpiled by Next, and pull in
  // peer libraries the docs app supplies for live demos.
  transpilePackages: [
    '@officina/charts',
    '@officina/data-grid',
    '@officina/editor',
    '@officina/a2ui',
    '@officina/ai',
    '@officina/media',
    '@officina/scheduler',
    '@officina/ui',
  ],
  // Every docs page is also available as Markdown at the same URL plus ".md".
  rewrites: async () => [
    { source: '/docs.md', destination: '/llms.mdx' },
    { source: '/docs/:path*.md', destination: '/llms.mdx/:path*' },
  ],
};

export default withMDX(config);
