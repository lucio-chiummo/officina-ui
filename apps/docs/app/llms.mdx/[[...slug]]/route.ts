import { notFound } from 'next/navigation';

import { pageMarkdown } from '@/lib/llm-text';
import { source } from '@/lib/source';

export const dynamic = 'force-static';
export const dynamicParams = false;

/** Serves /docs/<page>.md through the rewrite in next.config.mjs. */
export async function GET(_: Request, props: { params: Promise<{ slug?: string[] }> }) {
  const page = source.getPage((await props.params).slug);
  if (!page) notFound();
  return new Response(await pageMarkdown(page), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
}

export function generateStaticParams() {
  return source.generateParams();
}
