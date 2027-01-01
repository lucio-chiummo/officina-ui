import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';

import { asText } from './A2UIRenderer/functions';
import {
  A2UI_CATALOG_ID,
  A2UIRenderer,
  applyA2UIMessage,
  checkA2UIMessage,
  type A2UISurfaces,
} from './index';

type Part = { id: string; component: string; [property: string]: unknown };
const create = (components: unknown, dataModel: object = {}) => ({
  version: '1.0',
  createSurface: { surfaceId: 's', catalogId: A2UI_CATALOG_ID, components, dataModel },
});
const update = (kind: string, body: object) => ({
  version: '1.0',
  [kind]: { surfaceId: 's', ...body },
});

let send: (message: unknown) => void;
let current: A2UISurfaces;
function App({ start }: { start: unknown }) {
  const [surfaces, setSurfaces] = useState(() => applyA2UIMessage({}, start));
  send = (message) => act(() => setSurfaces((old) => applyA2UIMessage(old, message)));
  current = surfaces;
  return <A2UIRenderer surfaces={surfaces} onSurfacesChange={setSurfaces} onAction={vi.fn()} />;
}
const show = (parts: Part[], data?: object) => render(<App start={create(parts, data)} />);
const root = (...children: string[]): Part => ({ id: 'root', component: 'Stack', children });
const field = (path = '/name'): Part => ({
  id: 'field',
  component: 'TextInput',
  label: 'Name',
  value: { '@path': path },
});
const label = (id: string): Part => ({ id, component: 'Text', text: id });

it('survives data that is nested too deep to write', () => {
  const deep = JSON.parse('['.repeat(20_000) + ']'.repeat(20_000)) as unknown;
  expect(() =>
    show([{ id: 'root', component: 'Text', text: { '@path': '/deep' } }], { deep }),
  ).not.toThrow();
  let call: unknown = 'x';
  for (let count = 0; count < 20_000; count += 1) {
    call = { '@call': 'concat', args: { values: call } };
  }
  const nested = create([{ id: 'root', component: 'Text', text: call }]);
  expect(checkA2UIMessage({}, nested)[0]?.error.message).toContain('at most 50 calls');
});

it.each([5, null, ['form'], { a: 1 }])('keeps the data when a path is %j', (path) => {
  const surfaces = applyA2UIMessage({}, create([root()], { form: { name: 'Ada' } }));
  const message = update('updateDataModel', { path, value: {} });
  expect(applyA2UIMessage(surfaces, message)).toBe(surfaces);
  expect(checkA2UIMessage(surfaces, message)).toMatchObject([{ error: { path: '/path' } }]);
});

it('keeps the focus in a field when the agent adds something before it', async () => {
  show([root('field'), field(), label('new')]);
  await userEvent.click(screen.getByRole('textbox'));
  const input = document.activeElement;
  send(update('updateComponents', { components: [root('new', 'field')] }));
  expect(screen.getByText('new')).toBeInTheDocument();
  expect(input).toHaveFocus();
  expect(input).toBeInTheDocument();
});

it('keeps the focus in a tab whose label changes', async () => {
  const tabs = (name: string): Part => ({
    id: 'root',
    component: 'Tabs',
    items: [{ label: name, child: 'field' }],
  });
  show([tabs('Order'), field()]);
  await userEvent.click(screen.getByRole('textbox'));
  send(update('updateComponents', { components: [tabs('Order (1)')] }));
  expect(screen.getByRole('tab')).toHaveTextContent('Order (1)');
  expect(screen.getByRole('textbox')).toHaveFocus();
});

it('takes numbers outside of the limits while they are typed', async () => {
  show([{ ...field('/amount'), id: 'root', component: 'NumberInput', min: 10, max: 99 }], {
    amount: null,
  });
  await userEvent.type(screen.getByRole('spinbutton'), '25');
  expect(current['s']?.data).toEqual({ amount: 25 });
});

it('keeps the row of a list whose field the user clears', async () => {
  const row: Part = { ...field('.'), id: 'row', component: 'NumberInput' };
  show([{ id: 'root', component: 'Stack', children: { path: '/list', componentId: 'row' } }, row], {
    list: [5, 6, 7],
  });
  await userEvent.clear(screen.getAllByRole('spinbutton')[0]);
  expect(current['s']?.data).toEqual({ list: [null, 6, 7] });
  // For the agent, null deletes.
  send(update('updateDataModel', { path: '/list/0', value: null }));
  expect(current['s']?.data).toEqual({ list: [6, 7] });
});

it('leaves nothing behind when names are there twice', () => {
  const details = (...values: string[]): Part => ({
    id: 'root',
    component: 'Details',
    items: values.map((value) => ({ term: 'Item', value })),
  });
  show([details('one', 'two')]);
  send(update('updateComponents', { components: [details('three')] }));
  expect(screen.getAllByRole('definition').map((item) => item.textContent)).toEqual(['three']);
});

it('cuts text that is too long to read, but not in fields', () => {
  const long = 'x'.repeat(100_000);
  show(
    [
      root('a', 'b', 'field'),
      { ...label('a'), text: { '@path': '/long' } },
      field('/long'),
      {
        ...label('b'),
        text: { '@call': 'concat', args: { values: [{ '@path': '/long' }, { '@path': '/long' }] } },
      },
    ],
    { long },
  );
  for (const text of document.querySelectorAll('p[class*="pre-line"]')) {
    expect(text.textContent).toHaveLength(10_001);
  }
  expect(screen.getByRole('textbox')).toHaveValue(long);
});

it('writes an object once, however many components show it', () => {
  const big = { a: 'x' };
  const stringify = vi.spyOn(JSON, 'stringify');
  expect(asText(big)).toBe(asText(big));
  expect(stringify).toHaveBeenCalledOnce();
  stringify.mockRestore();
});

it('names choices and links them to their errors', async () => {
  const checks = (path: string) => ({
    value: { '@path': path },
    '@checks': [{ condition: { '@call': 'required', args: { value: { '@path': path } } } }],
  });
  show([
    root('size', 'terms', 'news', 'field', 'day'),
    {
      id: 'size',
      component: 'RadioGroup',
      label: 'Size',
      help: 'In cm',
      options: [{ value: 's', label: 'Small' }],
      ...checks('/size'),
    },
    { id: 'terms', component: 'Checkbox', label: 'Terms', help: 'Read them', ...checks('/terms') },
    {
      id: 'news',
      component: 'Switch',
      label: 'News',
      '@accessibility': { label: 'Get the newsletter' },
      ...checks('/news'),
    },
    { ...field(), '@accessibility': { label: 'Name of the company' } },
    {
      id: 'day',
      component: 'DateInput',
      label: 'Day',
      value: '2027-01-31',
      '@accessibility': { label: 'Day of delivery' },
    },
  ]);
  const size = screen.getByRole('radiogroup', { name: 'Size' });
  expect(size).toHaveAccessibleDescription('In cm');
  for (let count = 0; count < 4; count += 1) await userEvent.tab();
  const error = 'Fill in this field.';
  expect(size).toHaveAccessibleDescription(`In cm ${error}`);
  expect(screen.getByRole('checkbox', { name: 'Terms' })).toHaveAccessibleDescription(
    `Read them ${error}`,
  );
  expect(screen.getByRole('switch', { name: 'Get the newsletter' })).toHaveAccessibleDescription(
    error,
  );
  expect(screen.getByRole('textbox', { name: 'Name of the company' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /^Day of delivery .*2027/ })).toBeInTheDocument();
});

it.each([
  ['a component in itself', create([root('a'), { ...root('root'), id: 'a' }]), 'is in itself'],
  ['components that are no list', create({}), 'Expected a list'],
  ['a field without a path', create([{ ...field(), value: 'Ada' }]), 'Expected a path'],
])('says that %s is wrong', (_, message, reason) => {
  expect(checkA2UIMessage({}, message).map(({ error }) => error.message)).toEqual([
    expect.stringContaining(reason),
  ]);
});

it('says that an update without components is wrong, and finds circles over several messages', () => {
  const surfaces = applyA2UIMessage({}, create([root('a'), label('b')]));
  expect(checkA2UIMessage(surfaces, update('updateComponents', {}))).toHaveLength(1);
  const closes = update('updateComponents', { components: [{ ...root('root'), id: 'a' }] });
  expect(checkA2UIMessage(surfaces, closes)).toHaveLength(1);
  const fine = update('updateComponents', { components: [{ ...root('b', 'b'), id: 'a' }] });
  expect(checkA2UIMessage(surfaces, fine)).toEqual([]);
});
