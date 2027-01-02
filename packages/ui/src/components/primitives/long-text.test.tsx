import { render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';

import { Tabs } from './Tabs';
import { ToggleGroup } from './ToggleGroup';

// jsdom has no layout, so these look at the styles that do the work.

it('breaks a long word where it would leave its box', () => {
  const reset = readFileSync(join(process.cwd(), 'src/reset.css'), 'utf8');
  expect(/^:where\(\.officina-ui[^{]*\{[^}]*\}/m.exec(reset)?.[0]).toContain(
    'overflow-wrap: break-word',
  );
});

it('Tabs and ToggleGroup scroll when their options do not fit, and the options keep their width', () => {
  render(
    <>
      <Tabs items={[{ label: 'One', content: 'First' }]} />
      <ToggleGroup
        type="single"
        value="a"
        onChange={vi.fn()}
        options={[{ value: 'a', label: 'Apple' }]}
      />
    </>,
  );
  for (const [list, option] of [
    ['tablist', 'tab'],
    ['radiogroup', 'radio'],
  ] as const) {
    expect(screen.getByRole(list)).toHaveClass('oui:overflow-x-auto');
    expect(screen.getByRole(option)).toHaveClass('oui:shrink-0');
  }
});
