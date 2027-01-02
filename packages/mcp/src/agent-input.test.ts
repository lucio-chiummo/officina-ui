import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { expect, it } from 'vitest';

import { checkUsage } from './check.js';
import { loadData } from './data.js';
import { searchComponents } from './search.js';
import { createServer } from './server.js';

const loaded = loadData('/nonexistent');

it('checks code in a Markdown fence, and counts its lines', () => {
  const code = (size: string) =>
    [
      "import { Button } from '@officina/ui/button';",
      `export const Save = () => <Button size="${size}">Save</Button>;`,
    ].join('\n');
  for (const [open, close] of [
    ['```tsx\n', '\n```'],
    ['```\n', '\n```\n'],
    ['\n```jsx\n', ''],
  ]) {
    expect(checkUsage(loaded.data, open + code('sm') + close)).toEqual([]);
    expect(checkUsage(loaded.data, open + code('huge') + close)).toMatchObject([
      { severity: 'error', line: open.split('\n').length + 1 },
    ]);
  }
});

it('describes the functions and hooks that search_components finds', async () => {
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await createServer(loaded, '0.0.0-test').connect(serverSide);
  const client = new Client({ name: 'test', version: '1' });
  await client.connect(clientSide);
  for (const [name, from] of [
    ['useHotkeys', '@officina/ui/hooks'],
    ['toast', '@officina/ui/toast'],
  ]) {
    const result = await client.callTool({ name: 'get_component', arguments: { name } });
    expect(result.isError).toBeFalsy();
    expect(JSON.stringify(result.content)).toContain(`import { ${name} } from '${from}';`);
  }
});

it('finds components by their plural', () => {
  const first = (query: string) => searchComponents(loaded.data, query, 3).map((one) => one.name);
  for (const [query, name] of [
    ['tooltips', 'Tooltip'],
    ['tables', 'Table'],
    ['buttons', 'Button'],
    ['checkboxes', 'Checkbox'],
    ['date pickers', 'DatePicker'],
    ['tabs', 'Tabs'],
    ['progress', 'Progress'],
  ]) {
    expect(first(query), query).toContain(name);
  }
});
