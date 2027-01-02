import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { beforeAll, describe, expect, it } from 'vitest';

import { loadData } from './data.js';
import { cell, createServer } from './server.js';

let client: Client;

const call = async (name: string, args: Record<string, unknown>) => {
  const result = (await client.callTool({ name, arguments: args })) as {
    content: { type: string; text: string }[];
    isError?: boolean;
  };
  return { text: result.content.map((c) => c.text).join('\n'), isError: result.isError ?? false };
};

beforeAll(async () => {
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await createServer(loadData('/nonexistent'), '0.0.0-test').connect(serverSide);
  client = new Client({ name: 'test', version: '1' });
  await client.connect(clientSide);
});

it('keeps any text inside one Markdown table cell', () => {
  expect(cell('a | b')).toBe('a \\| b');
  expect(cell('a \\| b')).toBe('a \\\\\\| b');
  expect(cell('one\n\n  two ')).toBe('one two');
});

describe('server', () => {
  it('lists read-only tools', async () => {
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual([
      'check_usage',
      'get_component',
      'get_guide',
      'list_tokens',
      'search_components',
    ]);
    for (const tool of tools) expect(tool.annotations?.readOnlyHint).toBe(true);
  });

  it('does not take a name that every object has for a component', async () => {
    const { text, isError } = await call('get_component', { name: 'constructor' });
    expect(isError).toBe(true);
    expect(text).toContain('No component is called "constructor"');
  });

  it('finds components by what they do', async () => {
    const { text } = await call('search_components', { query: 'date range' });
    expect(text.split('\n').slice(0, 2).join('\n')).toContain('DateRangePicker');
    expect((await call('search_components', { query: 'toast' })).text).toMatch(
      /^- \*\*toast\*\* \(`@officina\/ui\/toast`\)/,
    );
  });

  it('describes a component with props and examples', async () => {
    const { text } = await call('get_component', { name: 'button' });
    expect(text).toContain("import { Button } from '@officina/ui/button';");
    expect(text).toContain('| `variant` |');
    expect(text).toContain('```tsx');
  });

  it.each([
    ['Modal', 'title'],
    ['NumberInput', 'prefix'],
    ['OfficinaProvider', 'nonce'],
    ['BorderBeam', 'color'],
    ['Checkbox', 'defaultChecked'],
    ['Sheet', 'title'],
  ])('lists props named like HTML attributes: %s %s', async (name, prop) => {
    expect((await call('get_component', { name })).text).toContain(`| \`${prop}\` |`);
  });

  it('shows the status of components', async () => {
    const search = await call('search_components', { query: 'button' });
    expect(search.text).toMatch(/^- \*\*Button\*\* \(`@officina\/ui\/button`, stable\)/);
    expect((await call('get_component', { name: 'Button' })).text).toContain('Status: stable.');
    expect((await call('get_component', { name: 'LineChart' })).text).toContain('Status: beta.');
    expect((await call('get_component', { name: 'Confetti' })).text).toContain(
      'Status: experimental.',
    );
  });

  it('suggests a name for unknown components', async () => {
    const result = await call('get_component', { name: 'Buton' });
    expect(result.isError).toBe(true);
    expect(result.text).toContain('Did you mean Button?');
  });

  it('lists tokens with dark values', async () => {
    const { text } = await call('list_tokens', { filter: 'accent' });
    expect(text).toMatch(/\| `--color-accent` \| .* \| `#[0-9a-f]+` \| `#[0-9a-f]+` \|/);
  });

  it('checks code', async () => {
    const { text } = await call('check_usage', {
      code: `import { Button } from '@officina/ui/button';\nexport const A = () => <Button sise="sm" />;`,
    });
    expect(text).toContain('1 error');
    expect(text).toContain('Did you mean "size"?');
  });

  it('reads guides', async () => {
    const { text } = await call('get_guide', { name: 'theming' });
    expect(text).toContain('# Theming');
  });
});
