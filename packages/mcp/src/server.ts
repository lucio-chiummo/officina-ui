import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { Component, LoadedData, Status } from './data.js';

import { checkUsage } from './check.js';
import { closest, otherExports, searchComponents } from './search.js';

const READ_ONLY = { readOnlyHint: true, openWorldHint: false, idempotentHint: true } as const;

const text = (value: string) => ({ content: [{ type: 'text' as const, text: value }] });

const STATUS_NOTE: Record<Status, string> = {
  stable: 'Status: stable.',
  beta: 'Status: beta. It is tested, but may change in a minor version.',
  experimental:
    'Status: experimental. It may change or be removed in a minor version: prefer a stable component where one fits.',
};

/** Text for a Markdown table cell: on one line, with nothing that ends the cell. */
export const cell = (value: string) =>
  value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join(' ')
    .replace(/[\\|]/g, '\\$&');

export function describeComponent(loaded: LoadedData, component: Component): string {
  const { data } = loaded;
  const page = component.page ? data.pages[component.page] : undefined;
  const lines = [
    `# ${component.name}`,
    '',
    component.description,
    '',
    ...(component.status ? [STATUS_NOTE[component.status], ''] : []),
    '```tsx',
    `import { ${component.name} } from '${component.import}';`,
    '```',
    '',
  ];
  if (component.props.length > 0) {
    lines.push(
      '## Props',
      '',
      '| Prop | Type | Required | Default | Description |',
      '| --- | --- | --- | --- | --- |',
      ...component.props.map(
        (p) =>
          `| \`${p.name}\` | \`${cell(p.type)}\` | ${p.required ? 'yes' : 'no'} | ${p.defaultValue === null ? '' : `\`${cell(p.defaultValue)}\``} | ${cell(p.description)} |`,
      ),
      '',
    );
  } else {
    lines.push(`${component.name} has no props of its own.`, '');
  }
  if (component.otherProps) {
    lines.push(`It also takes ${component.otherProps.map((p) => `\`${p}\``).join(', ')}.`, '');
  }
  if (component.inheritsElement) {
    lines.push(`It accepts all standard \`<${component.inheritsElement}>\` attributes.`, '');
  } else if (component.forwardsInherited) {
    lines.push(
      'It also accepts standard HTML attributes, such as `id`, `aria-*` and event handlers.',
      '',
    );
  } else {
    lines.push('It accepts no other props: no `id`, `style` or `aria-*` attributes.', '');
  }
  if (page) {
    lines.push('## Documentation', '', `Source: ${page.url}`, '', page.markdown, '');
  }
  return lines.join('\n');
}

function findComponent(loaded: LoadedData, name: string): Component | undefined {
  const { components } = loaded.data;
  return (
    (Object.hasOwn(components, name) ? components[name] : undefined) ??
    Object.values(components).find((c) => c.name.toLowerCase() === name.trim().toLowerCase())
  );
}

/** The guides, such as installation and theming, keyed by a short name. */
function guides(loaded: LoadedData): Map<string, string> {
  return new Map(
    Object.keys(loaded.data.pages)
      .filter((slug) => !slug.startsWith('components/'))
      .map((slug) => [slug === 'index' ? 'introduction' : slug, slug]),
  );
}

export function createServer(loaded: LoadedData, serverVersion: string): McpServer {
  const { data } = loaded;
  const guideSlugs = guides(loaded);
  const origin =
    loaded.source === 'project'
      ? `the @officina/ui ${loaded.version} installed in this project`
      : `@officina/ui ${loaded.version}, bundled with this server (${loaded.reason ?? 'no project install found'})`;

  const server = new McpServer(
    { name: 'officina-ui', version: serverVersion },
    {
      instructions: [
        `Officina UI is a React component library. This server describes ${origin}.`,
        'Before writing UI with Officina: search_components to find components, get_component for their props and examples, and check_usage on the code you wrote.',
        `Import each component from the module get_component gives, such as '@officina/ui/button'. Import '@officina/ui/styles.css' once in the app. Style with the tokens from list_tokens, never hard-coded colours.`,
      ].join('\n'),
    },
  );

  server.registerTool(
    'search_components',
    {
      title: 'Search components',
      description:
        'Find Officina UI components by what they do, such as "date range", "file upload" or "toast". Returns names, import paths, status (stable, beta or experimental) and descriptions, best match first. Prefer stable components.',
      inputSchema: {
        query: z.string().min(1).describe('What the component should do, or part of its name.'),
        limit: z
          .number()
          .int()
          .min(1)
          .max(50)
          .optional()
          .describe('Most results to return. Default 10.'),
      },
      annotations: READ_ONLY,
    },
    ({ query, limit }) => {
      const results = searchComponents(data, query, limit ?? 10);
      if (results.length === 0) {
        return text(`No component matches "${query}". Try other words, or a shorter query.`);
      }
      return text(
        results
          .map(
            (r) =>
              `- **${r.name}** (\`${r.import}\`${r.status ? `, ${r.status}` : ''}): ${r.description || 'No description.'}`,
          )
          .join('\n'),
      );
    },
  );

  server.registerTool(
    'get_component',
    {
      title: 'Get component',
      description:
        'Read one Officina UI component: its import, every prop with type, default and description, and its documentation with code examples.',
      inputSchema: {
        name: z.string().min(1).describe('Exact component name, such as "Button" or "DataTable".'),
      },
      annotations: READ_ONLY,
    },
    ({ name }) => {
      const component = findComponent(loaded, name);
      if (component) return text(describeComponent(loaded, component));
      // search_components lists these too.
      const other = otherExports(data).find((one) => one.name === name.trim());
      if (other) {
        return text(
          `${other.name} is a ${other.description.slice(0, -1).replace('Function', 'function')}, not a component:\n\n` +
            `\`\`\`tsx\nimport { ${other.name} } from '${other.import}';\n\`\`\`\n\nIts types are in that module.`,
        );
      }
      const typo = closest(name, Object.keys(data.components));
      const matches = searchComponents(data, name, 5).map((r) => r.name);
      return {
        ...text(
          `No component is called "${name}".` +
            (typo ? ` Did you mean ${typo}?` : '') +
            (matches.length > 0 ? ` Related: ${matches.join(', ')}.` : ''),
        ),
        isError: true,
      };
    },
  );

  server.registerTool(
    'list_tokens',
    {
      title: 'List design tokens',
      description:
        'List the CSS variables Officina is themed with (colours, radii, shadows, motion, layout), with light and dark values. Use them instead of hard-coded values, as var(--name).',
      inputSchema: {
        filter: z
          .string()
          .optional()
          .describe(
            'Only tokens whose name or group contains this text, such as "accent" or "radius".',
          ),
      },
      annotations: READ_ONLY,
    },
    ({ filter }) => {
      const needle = filter?.trim().toLowerCase();
      const tokens = data.tokens.filter(
        (t) => !needle || t.name.includes(needle) || t.group.toLowerCase().includes(needle),
      );
      if (tokens.length === 0) return text(`No token matches "${filter}".`);
      return text(
        [
          'Dark values apply under `[data-theme="dark"]` or `.dark` on a parent element.',
          '',
          '| Token | Group | Light | Dark |',
          '| --- | --- | --- | --- |',
          ...tokens.map(
            (t) =>
              `| \`${t.name}\` | ${t.group} | \`${t.light}\` | ${t.dark ? `\`${t.dark}\`` : 'same'} |`,
          ),
        ].join('\n'),
      );
    },
  );

  server.registerTool(
    'check_usage',
    {
      title: 'Check Officina usage',
      description:
        "Check JSX or TSX code that uses Officina UI: imports from modules that do not exist or do not export a name, props a component does not have, missing required props, values outside a prop's allowed set, and experimental components. Run it on code you wrote before showing it. It does not type-check.",
      inputSchema: {
        code: z.string().min(1).describe('The source of one file.'),
      },
      annotations: READ_ONLY,
    },
    ({ code }) => {
      const issues = checkUsage(data, code);
      const errors = issues.filter((i) => i.severity === 'error').length;
      if (issues.length === 0) return text('No problems found with how this code uses Officina.');
      return text(
        [
          `${errors} error${errors === 1 ? '' : 's'}, ${issues.length - errors} other note${issues.length - errors === 1 ? '' : 's'}:`,
          '',
          ...issues.map(
            (i) =>
              `- ${i.severity}${i.line ? ` (line ${i.line}:${i.column ?? 1})` : ''}: ${i.message}`,
          ),
        ].join('\n'),
      );
    },
  );

  server.registerTool(
    'get_guide',
    {
      title: 'Read a guide',
      description: `Read an Officina UI guide: ${[...guideSlugs.keys()].join(', ')}.`,
      inputSchema: {
        name: z
          .string()
          .min(1)
          .describe(`One of: ${[...guideSlugs.keys()].join(', ')}.`),
      },
      annotations: READ_ONLY,
    },
    ({ name }) => {
      const slug = guideSlugs.get(name.trim().toLowerCase());
      const page = slug ? data.pages[slug] : undefined;
      if (!page) {
        return {
          ...text(`No guide is called "${name}". Guides: ${[...guideSlugs.keys()].join(', ')}.`),
          isError: true,
        };
      }
      return text(
        `# ${page.title}\n\n${page.description}\n\nSource: ${page.url}\n\n${page.markdown}`,
      );
    },
  );

  return server;
}
