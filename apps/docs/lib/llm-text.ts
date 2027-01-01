import componentProps from '@/lib/component-props.json';
import { componentPages, source } from '@/lib/source';
import { STATUS_SUMMARY, STATUSES } from '@/lib/status';

type DocPage = (typeof source)['$inferPage'];

type ComponentDoc = {
  props: {
    name: string;
    type: string;
    required: boolean;
    defaultValue: string | null;
    description: string;
  }[];
  inheritsElement?: string;
};

const docs = componentProps as Record<string, ComponentDoc>;

export const SITE_URL = 'https://officina-ui-docs.vercel.app';

function cell(text: string): string {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join(' ')
    .replace(/[\\|]/g, '\\$&');
}

/** Markdown version of what the PropsTable component renders. */
function propsTable(name: string): string {
  const doc = docs[name];
  if (!doc || doc.props.length === 0) {
    return doc?.inheritsElement
      ? `\`${name}\` adds no props of its own. It accepts all standard \`<${doc.inheritsElement}>\` attributes.`
      : `\`${name}\` has no props of its own.`;
  }
  const rows = doc.props.map(
    (p) =>
      `| \`${p.name}\` | \`${cell(p.type)}\` | ${p.required ? 'yes' : 'no'} | ${p.defaultValue === null ? '' : `\`${cell(p.defaultValue)}\``} | ${cell(p.description)} |`,
  );
  return [
    `Props of \`${name}\`:`,
    '',
    '| Prop | Type | Required | Default | Description |',
    '| --- | --- | --- | --- | --- |',
    ...rows,
  ].join('\n');
}

/** Markdown version of what the ComponentIndex component renders. */
function componentIndex(): string {
  return STATUSES.map((status) => {
    const names = componentPages()
      .filter((page) => page.data.status === status)
      .map((page) => `[${page.data.title}](${SITE_URL}${page.url})`);
    return `**${status}** (${names.length}): ${names.join(', ')}`;
  }).join('\n\n');
}

/** Replaces MDX that only means something in a browser, leaving code blocks alone. */
function toMarkdown(mdx: string): string {
  return mdx
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .split(/(^```[\s\S]*?^```$)/m)
    .map((part) =>
      part.startsWith('```')
        ? part
        : part
            .replace(/^import .*;\n/gm, '')
            .replace(/^<Demo[^>]*>[\s\S]*?^<\/Demo>\n?/gm, '')
            .replace(/^<ComponentIndex \/>$/gm, componentIndex)
            .replace(/<PropsTable name="([^"]+)" \/>/g, (_, name: string) => propsTable(name))
            .replace(/^<\/?Callout[^>]*>\n?/gm, '')
            .replace(/\]\(\/docs/g, `](${SITE_URL}/docs`),
    )
    .join('')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function pageMarkdown(page: DocPage): Promise<string> {
  const body = toMarkdown(await page.data.getText('raw'));
  const { status } = page.data;
  const label = status ? `Status: ${status}. ${STATUS_SUMMARY[status]}.\n\n` : '';
  return `# ${page.data.title}\n\n${page.data.description ?? ''}\n\n${label}Source: ${SITE_URL}${page.url}\n\n${body}\n`;
}
