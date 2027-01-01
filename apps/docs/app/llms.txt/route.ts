import { SITE_URL } from '@/lib/llm-text';
import { source } from '@/lib/source';

export const dynamic = 'force-static';

/** Index of every docs page for language models. See https://llmstxt.org. */
export function GET() {
  const link = (page: ReturnType<typeof source.getPages>[number]) =>
    `- [${page.data.title}](${SITE_URL}${page.url}.md)${page.data.status ? ` (${page.data.status})` : ''}: ${page.data.description ?? ''}`;
  const pages = source.getPages();
  const isComponent = (page: (typeof pages)[number]) => page.slugs[0] === 'components';

  return new Response(
    [
      '# Officina UI',
      '',
      '> React 18.3+ and 19 component library, published on npm as `@officina/ui`. Typed, themed with CSS variables, Apache-2.0.',
      '',
      `Import each component from its own entry point, such as \`import { Button } from '@officina/ui/button'\`. AI conversations and screens, charts, data grids, editors, media and schedulers have their own packages, such as \`@officina/charts\`; each page shows the import. Read the installation page first. Every page in one file: ${SITE_URL}/llms-full.txt`,
      '',
      '## Guides',
      '',
      ...pages.filter((page) => !isComponent(page)).map(link),
      '',
      '## Components',
      '',
      'Prefer stable components. Beta ones may change in a minor version; experimental ones may also be removed.',
      '',
      ...pages.filter(isComponent).map(link),
      '',
    ].join('\n'),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
}
