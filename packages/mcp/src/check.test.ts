import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { checkUsage } from './check.js';
import { loadData } from './data.js';

const { data } = loadData('/nonexistent');
const messages = (code: string) => checkUsage(data, code).map((i) => `${i.severity}: ${i.message}`);

describe('checkUsage', () => {
  it('accepts correct code', () => {
    expect(
      messages(`
        import { Button } from '@officina/ui/button';
        import '@officina/ui/styles.css';
        export const Save = () => (
          <Button variant="primary" size="sm" id="save" aria-label="Save" data-x="1" onClick={() => {}}>
            Save
          </Button>
        );
      `),
    ).toEqual([]);
  });

  it('flags unknown props and suggests the closest', () => {
    const [issue] = messages(`
      import { Button } from '@officina/ui/button';
      export const A = () => <Button isLoadin>Go</Button>;
    `);
    expect(issue).toMatch(/^error: Button has no prop "isLoadin". Did you mean "isLoading"\?/);
  });

  it('flags HTML attributes on components that do not forward them', () => {
    // Found by the agent eval: both compile errors passed the check before.
    expect(
      messages(`
        import { DateRangePicker } from '@officina/ui/date-picker';
        export const A = () => <DateRangePicker id="dates" className="w-full" value={{ from: undefined }} onChange={() => {}} />;
      `),
    ).toEqual([expect.stringMatching(/^error: DateRangePicker has no prop "id"/)]);
    expect(
      messages(`
        import { Chat } from '@officina/ui/chat';
        export const A = () => <Chat aria-label="Support" style={{}} messages={[]} onSend={() => {}} />;
      `),
    ).toEqual([
      expect.stringMatching(/^error: Chat has no prop "aria-label"/),
      expect.stringMatching(/^error: Chat has no prop "style"/),
    ]);
  });

  it('flags values outside a fixed set', () => {
    expect(
      messages(`
        import { Button } from '@officina/ui/button';
        export const A = () => <Button variant="primry">Go</Button>;
      `),
    ).toEqual([expect.stringMatching(/does not accept "primry". Did you mean "primary"\?/)]);
  });

  it('flags numbers outside a fixed set', () => {
    const stack = (attrs: string) =>
      messages(
        `import { Stack } from '@officina/ui/layout';\nexport const A = () => <Stack ${attrs} />;`,
      );
    expect(stack('gap={7}')).toEqual([
      'error: Stack prop "gap" does not accept {7}. Allowed: {0}, {1}, {2}, {3}, {4}, {5}, {6}, {8}.',
    ]);
    expect(stack('gap="2"')).toEqual([
      'error: Stack prop "gap" takes a number: write gap={2}, not gap="2".',
    ]);
    expect(stack('gap={2}')).toEqual([]);
  });

  it('flags names a module does not export, and points to the right one', () => {
    expect(messages(`import { LineChart } from '@officina/ui/button';`)).toEqual([
      'error: "@officina/ui/button" does not export LineChart. Import it from "@officina/charts".',
    ]);
  });

  it('flags modules that do not exist, such as entries that moved in 0.4', () => {
    expect(messages(`import { LineChart } from '@officina/ui/chart';`)).toEqual([
      'error: "@officina/ui/chart" is not an Officina module. Import from "@officina/charts" instead.',
    ]);
  });

  it('flags default imports', () => {
    expect(messages(`import Button from '@officina/ui/button';`)[0]).toMatch(
      /has no default export/,
    );
  });

  it('suggests the component entry point over the root', () => {
    expect(messages(`import { Button } from '@officina/ui';`)).toEqual([
      'suggestion: Import Button from "@officina/ui/button" to load only that component.',
    ]);
  });

  it('flags missing required props unless props are spread', () => {
    const required = Object.values(data.components).find((c) =>
      c.props.some((p) => p.required && p.name !== 'children'),
    );
    expect(required).toBeDefined();
    const name = required!.name;
    const code = (attrs: string) =>
      `import { ${name} } from '${required!.import}';\nexport const A = (p: object) => <${name} ${attrs} />;`;
    expect(messages(code('')).some((m) => m.includes(`needs the prop`))).toBe(true);
    expect(messages(code('{...p}')).some((m) => m.includes(`needs the prop`))).toBe(false);
  });

  it('warns about components used without an import', () => {
    expect(messages(`export const A = () => <Badge>New</Badge>;`)).toEqual([
      expect.stringMatching(
        /^warning: Badge is used but not imported. Officina exports it from "@officina\/ui\/badge"/,
      ),
    ]);
  });

  it('does not warn about local components with an Officina name', () => {
    expect(
      messages(`function Badge() { return null; }\nexport const A = () => <Badge />;`),
    ).toEqual([]);
  });

  it('checks namespace imports', () => {
    expect(
      messages(
        `import * as O from '@officina/ui';\nexport const A = () => <O.Button variant="nope" />;`,
      ),
    ).toEqual([expect.stringMatching(/does not accept "nope"/)]);
  });

  it('warns about experimental components only', () => {
    expect(
      messages(`
        import { Confetti } from '@officina/ui/confetti';
        import { Button } from '@officina/ui/button';
        import { LineChart } from '@officina/charts';
      `),
    ).toEqual([expect.stringMatching(/^warning: Confetti is experimental/)]);
  });

  it('reports code that does not parse', () => {
    expect(messages(`export const A = () => <Button`)[0]).toMatch(
      /^error: The code does not parse/,
    );
  });

  it('ignores type-only imports', () => {
    expect(messages(`import type { ButtonProps } from '@officina/ui/button';`)).toEqual([]);
  });

  it('accepts either alternative of props typed as a union', () => {
    const code = (attrs: string) =>
      `import { SavedViews } from '@officina/data-grid';\nexport const A = () => <SavedViews ${attrs} />;`;
    expect(messages(code('urlKey="q"'))).toEqual([]);
    expect(
      messages(code('storageKey="k" value={null} onChange={() => {}} currentFilters={{}}')),
    ).toEqual([]);
    expect(messages(code(''))).toEqual([
      'error: SavedViews needs either "urlKey", or "currentFilters", "onChange", "storageKey", "value".',
    ]);
  });

  it('knows names that come out of an object', () => {
    expect(
      messages('const { Button, Card: Badge = Div } = ours; <><Button /><Badge /></>'),
    ).toEqual([]);
    expect(messages('const Row = ({ Button }) => <Button />;')).toEqual([]);
  });
});

const tsxBlocks = (markdown: string) =>
  [...markdown.matchAll(/^```tsx\n([\s\S]*?)^```$/gm)].map((match) => match[1]);

describe('the examples agents learn from', () => {
  it('the skill example has no issues', () => {
    const skill = readFileSync(
      new URL('../../ui/agent/skills/officina-ui/SKILL.md', import.meta.url),
      'utf8',
    );
    const blocks = tsxBlocks(skill);
    expect(blocks.length).toBeGreaterThan(0);
    for (const block of blocks) expect(checkUsage(data, block)).toEqual([]);
  });

  it('docs examples have no errors', () => {
    const errors = Object.entries(data.pages).flatMap(([slug, page]) =>
      tsxBlocks(page.markdown).flatMap((block) =>
        checkUsage(data, block)
          .filter((issue) => issue.severity === 'error')
          .map((issue) => `${slug}: ${issue.message}`),
      ),
    );
    expect(errors).toEqual([]);
  });
});
