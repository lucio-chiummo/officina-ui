import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Ajv2020 from 'ajv/dist/2020';
import { axe } from 'jest-axe';
import { StrictMode, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import agentToRenderer from '../test-schemas/agent_to_renderer.json';
import catalogDefinition from '../test-schemas/catalog_definition.json';
import commonTypes from '../test-schemas/common_types.json';
import rendererToAgent from '../test-schemas/renderer_to_agent.json';
import { catalogDocument, components } from './A2UIRenderer/catalog';
import { getData, setData } from './A2UIRenderer/data';
import { functions } from './A2UIRenderer/functions';
import {
  A2UI_CATALOG_ID,
  A2UIRenderer,
  answerA2UIMessage,
  applyA2UIMessage,
  checkA2UIMessage,
  type A2UIActionMessage,
  type A2UIFunctionCallMessage,
  type A2UIRendererProps,
  type A2UISurfaces,
} from './index';

const catalog = catalogDocument();
const ajv = new Ajv2020({ strict: false, allErrors: true });
for (const schema of [commonTypes, catalogDefinition, agentToRenderer, rendererToAgent]) {
  ajv.addSchema(schema);
}
// The catalog refers to the shared types next to it, which the protocol allows.
const sharedTypes = { ...commonTypes, $id: new URL('common_types.json', A2UI_CATALOG_ID).href };
ajv.addSchema(sharedTypes);
ajv.addSchema(catalog);

const valid = (id: string, data: unknown) => {
  const validate = ajv.getSchema(id);
  if (!validate) throw new Error(`No schema ${id}`);
  void validate(data);
  return validate.errors ?? [];
};

type Part = { id: string; component: string; [property: string]: unknown };

const create = (parts: Part[], dataModel: object = {}, more: object = {}) => ({
  version: '1.0',
  createSurface: {
    surfaceId: 's',
    catalogId: A2UI_CATALOG_ID,
    components: parts,
    dataModel,
    ...more,
  },
});
const update = (kind: string, body: object) => ({
  version: '1.0',
  [kind]: { surfaceId: 's', ...body },
});
const apply = (...messages: unknown[]) =>
  messages.reduce<A2UISurfaces>((surfaces, message) => applyA2UIMessage(surfaces, message), {});

function App({ start, ...props }: { start: A2UISurfaces } & Partial<A2UIRendererProps>) {
  const [surfaces, setSurfaces] = useState(start);
  return (
    <A2UIRenderer
      surfaces={surfaces}
      onSurfacesChange={setSurfaces}
      onAction={vi.fn()}
      {...props}
    />
  );
}
const show = (parts: Part[], data?: object, props?: Partial<A2UIRendererProps>, more?: object) =>
  render(<App start={apply(create(parts, data, more))} {...props} />);

const form: Part[] = [
  { id: 'root', component: 'Stack', children: ['name', 'mail', 'send'] },
  {
    id: 'name',
    component: 'TextInput',
    label: 'Name',
    value: { '@path': '/form/name' },
    required: true,
    '@checks': [{ condition: { '@call': 'required', args: { value: { '@path': '/form/name' } } } }],
  },
  {
    id: 'mail',
    component: 'TextInput',
    label: 'Email',
    type: 'email',
    value: { '@path': '/form/mail' },
    '@checks': [
      {
        condition: { '@call': 'email', args: { value: { '@path': '/form/mail' } } },
        message: 'That is no email address.',
      },
    ],
  },
  {
    id: 'send',
    component: 'Button',
    text: 'Send order',
    variant: 'primary',
    action: {
      event: {
        name: 'send_order',
        userMessage: {
          '@call': 'concat',
          args: { values: ['Ordered for ', { '@path': '/form/name' }] },
        },
        context: { name: { '@path': '/form/name' }, '@@type': 'order', '@odd': 1 },
      },
    },
    '@checks': [{ condition: { '@call': 'required', args: { value: { '@path': '/form/name' } } } }],
  },
];

/** One of each component, used the way the catalog says. */
const everything: Part[] = [
  {
    id: 'root',
    component: 'Stack',
    children: Object.keys(components)
      .filter((name) => name !== 'Stack')
      .map((name) => `the${name}`),
  },
  { id: 'theGrid', component: 'Grid', columns: '3', children: ['item'] },
  { id: 'item', component: 'Text', text: 'In a grid', tone: 'muted' },
  { id: 'theCard', component: 'Card', title: 'Order', description: 'Open', children: ['inCard'] },
  { id: 'inCard', component: 'Text', text: 'In a card' },
  { id: 'theTabs', component: 'Tabs', items: [{ label: 'First', child: 'inTab' }] },
  { id: 'inTab', component: 'Text', text: 'In a tab' },
  { id: 'theAccordion', component: 'Accordion', items: [{ title: 'More', child: 'inMore' }] },
  { id: 'inMore', component: 'Text', text: 'In a section' },
  { id: 'theDivider', component: 'Divider', label: 'or' },
  { id: 'theHeading', component: 'Heading', text: 'A heading', level: '3' },
  { id: 'theText', component: 'Text', text: 'A paragraph' },
  { id: 'theLink', component: 'Link', text: 'Terms', url: 'https://example.com/terms' },
  { id: 'theBadge', component: 'Badge', text: 'Paid', tone: 'success' },
  { id: 'theAlert', component: 'Alert', title: 'Careful', text: 'Late', tone: 'warning' },
  { id: 'theProgress', component: 'Progress', label: 'Upload', value: 40 },
  { id: 'theStat', component: 'Stat', label: 'Sales', value: '1,204', change: 4.5, hint: 'June' },
  { id: 'theDetails', component: 'Details', items: [{ term: 'Ship to', value: 'Rome' }] },
  {
    id: 'theTable',
    component: 'Table',
    columns: [
      { key: 'name', label: 'Product' },
      { key: 'price', label: 'Price', align: 'end' },
    ],
    rows: { '@path': '/products' },
  },
  {
    id: 'theSteps',
    component: 'Steps',
    items: [{ label: 'Packed', description: 'Monday' }, { label: 'Sent' }],
    current: 1,
  },
  { id: 'theEmptyState', component: 'EmptyState', title: 'No returns', description: 'Good.' },
  {
    id: 'theButton',
    component: 'Button',
    text: 'Track',
    action: { functionCall: { '@call': 'openUrl', args: { url: 'https://example.com/track' } } },
  },
  {
    id: 'theTextInput',
    component: 'TextInput',
    label: 'Name',
    value: { '@path': '/name' },
    help: 'As on the card',
  },
  { id: 'theTextArea', component: 'TextArea', label: 'Note', value: { '@path': '/note' } },
  {
    id: 'theNumberInput',
    component: 'NumberInput',
    label: 'Amount',
    value: { '@path': '/amount' },
    min: 1,
    max: 9,
  },
  { id: 'theDateInput', component: 'DateInput', label: 'Day', value: { '@path': '/day' } },
  {
    id: 'theSelect',
    component: 'Select',
    label: 'Size',
    value: { '@path': '/size' },
    options: [{ value: 's', label: 'Small' }],
  },
  {
    id: 'theRadioGroup',
    component: 'RadioGroup',
    label: 'Shipping',
    value: { '@path': '/shipping' },
    options: [
      { value: 'slow', label: 'Slow' },
      { value: 'fast', label: 'Fast' },
    ],
  },
  { id: 'theCheckbox', component: 'Checkbox', label: 'Gift', value: { '@path': '/gift' } },
  { id: 'theSwitch', component: 'Switch', label: 'News', value: { '@path': '/news' } },
];
const everyData = {
  products: [{ name: 'Lamp', price: '€ 40' }],
  name: 'Ada',
  amount: 2,
  day: '2027-01-31',
  size: 's',
  shipping: 'fast',
  gift: true,
  news: false,
};

afterEach(() => vi.restoreAllMocks());

describe('catalog', () => {
  it('is the published file', async () => {
    await expect(`${JSON.stringify(catalog, null, 2)}\n`).toMatchFileSnapshot('../catalog.json');
  });

  it('follows the protocol', () => {
    expect(valid(catalogDefinition.$id, catalog)).toEqual([]);
  });

  it('accepts the same components as the checks of the renderer', () => {
    const wrong = [
      { id: 'a', component: 'Text' },
      { id: 'a', component: 'Text', text: 4 },
      { id: 'a', component: 'Badge', text: 'x', tone: 'pink' },
      { id: 'a', component: 'Tabs', items: [{ label: 'x' }] },
      { id: 'a', component: 'Stack', children: 'b' },
      { id: 'a', component: 'Button', text: 'x', action: 'go' },
      { id: 'a', component: 'Iframe', url: 'https://example.com' },
    ];
    const id = `${A2UI_CATALOG_ID}#/$defs/anyComponent`;
    for (const part of [...everything, ...form]) {
      expect(valid(id, part), part.id).toEqual([]);
      expect(checkA2UIMessage({}, create([part])), part.id).toEqual([]);
    }
    for (const part of wrong) {
      expect(valid(id, part), JSON.stringify(part)).not.toEqual([]);
      const errors = checkA2UIMessage({}, create([part]));
      expect(errors, JSON.stringify(part)).not.toEqual([]);
      for (const error of errors) expect(valid(rendererToAgent.$id, error)).toEqual([]);
    }
    expect(valid(agentToRenderer.$id, create(everything, everyData))).toEqual([]);
  });
});

describe('messages', () => {
  it('creates, changes and deletes surfaces without changing the old ones', () => {
    const first = apply(create(form, { form: { name: 'Ada' } }));
    const copy = structuredClone(first);
    const second = applyA2UIMessage(first, update('updateDataModel', { path: '/a/b', value: 1 }));
    const third = applyA2UIMessage(
      second,
      update('updateComponents', { components: [{ id: 'name', component: 'Text', text: 'x' }] }),
    );
    expect(first).toEqual(copy);
    expect(third['s']?.data).toEqual({ form: { name: 'Ada' }, a: { b: 1 } });
    expect(third['s']?.components['name']?.component).toBe('Text');
    expect(third['s']?.components['mail']?.component).toBe('TextInput');
    expect(applyA2UIMessage(third, update('deleteSurface', {}))).toEqual({});
  });

  it('ignores what it cannot apply, and says why', () => {
    const surfaces = apply(create(form));
    for (const [message, code] of [
      [create(form), 'INTEGRITY_ERROR'],
      [{ ...create(form), version: '0.9' }, 'VALIDATION_FAILED'],
      [{ ...create(form), ...update('deleteSurface', {}) }, 'VALIDATION_FAILED'],
      [{ version: '1.0', updateDataModel: { surfaceId: 'x', value: 1 } }, 'INTEGRITY_ERROR'],
      [update('updateDataModel', { path: '/a' }), 'VALIDATION_FAILED'],
      ['hello', 'VALIDATION_FAILED'],
      [null, 'VALIDATION_FAILED'],
    ] as const) {
      expect(applyA2UIMessage(surfaces, message)).toBe(surfaces);
      expect(checkA2UIMessage(surfaces, message)[0]?.error.code).toBe(code);
    }
  });

  it('cannot reach or change the prototypes of objects', () => {
    const attack = JSON.parse('{"__proto__":{"hacked":true}}') as object;
    const surfaces = apply(
      create(form, attack),
      update('updateDataModel', { path: '/__proto__/hacked', value: true }),
      update('updateDataModel', { path: '/constructor/prototype/hacked', value: true }),
      { version: '1.0', createSurface: { surfaceId: '__proto__', dataModel: { hacked: true } } },
    );
    expect(({} as Record<string, unknown>)['hacked']).toBeUndefined();
    expect(Object.keys(surfaces)).toEqual(['s', '__proto__']);
    expect(getData({}, '/constructor/name')).toBeUndefined();
  });

  it('writes lists item by item, without gaps', () => {
    expect(setData({ a: [1, 2] }, '/a/2', 3)).toEqual({ a: [1, 2, 3] });
    expect(setData({ a: [1, 2] }, '/a/-', 3)).toEqual({ a: [1, 2, 3] });
    expect(setData({ a: [1, 2] }, '/a/0', null)).toEqual({ a: [2] });
    expect(setData({ a: [1, 2] }, '/a/999999999', 3)).toEqual({ a: [1, 2] });
    expect(setData({ a: 1, 'b/c': 2 }, '/b~1c', null)).toEqual({ a: 1 });
    expect(setData({}, '/a'.repeat(100_000), 1)).toEqual({});
  });
});

describe('A2UIRenderer', () => {
  it('draws every component, without accessibility faults', async () => {
    const { container } = show(everything, everyData, { linkDomains: ['example.com'] });
    expect(screen.getByRole('link', { name: /Terms/ })).toHaveAttribute(
      'href',
      'https://example.com/terms',
    );
    expect(screen.getByRole('cell', { name: '€ 40' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Ada');
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveAccessibleDescription(
      'As on the card',
    );
    expect(screen.getByRole('spinbutton', { name: 'Amount' })).toHaveValue(2);
    expect(screen.getByLabelText('Day')).toHaveTextContent(/2027/);
    expect(screen.getByRole('combobox', { name: 'Size' })).toHaveValue('s');
    expect(screen.getByRole('radio', { name: 'Fast' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Gift' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'News' })).not.toBeChecked();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('stores what the user enters and sends it with the action', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn<A2UIRendererProps['onAction']>();
    show(form, {}, { onAction }, { sendDataModel: true });
    const send = screen.getByRole('button', { name: 'Send order' });
    expect(send).toBeDisabled();
    expect(screen.queryByRole('alert')).toBeNull();

    await user.click(screen.getByRole('textbox', { name: 'Name' }));
    await user.tab();
    expect(screen.getByRole('alert')).toHaveTextContent('Fill in this field.');
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Ada');
    expect(screen.queryByRole('alert')).toBeNull();

    await user.type(screen.getByRole('textbox', { name: 'Email' }), 'ada');
    await user.tab();
    expect(screen.getByRole('alert')).toHaveTextContent('That is no email address.');

    await user.click(send);
    const [message, metadata] = onAction.mock.calls[0] as [A2UIActionMessage, unknown];
    expect(valid(rendererToAgent.$id, message)).toEqual([]);
    expect(message.action).toMatchObject({
      name: 'send_order',
      surfaceId: 's',
      sourceComponentId: 'send',
      userMessage: 'Ordered for Ada',
      context: { name: 'Ada', '@type': 'order' },
    });
    expect(message.action.context).not.toHaveProperty('@odd');
    expect(metadata).toEqual({
      a2uiRendererDataModel: {
        version: '1.0',
        surfaces: { s: { form: { name: 'Ada', mail: 'ada' } } },
      },
    });
  });

  it('repeats a template for each item, with paths from the item', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn<A2UIRendererProps['onAction']>();
    show(
      [
        { id: 'root', component: 'Stack', children: { path: '/people', componentId: 'row' } },
        { id: 'row', component: 'Card', children: ['name', 'pick'] },
        {
          id: 'name',
          component: 'Text',
          text: {
            '@call': 'concat',
            args: {
              values: [
                { '@call': '@index', args: { offset: 1 } },
                '. ',
                { '@path': 'name' },
                ' of ',
                { '@path': '/company' },
              ],
            },
          },
        },
        {
          id: 'pick',
          component: 'Checkbox',
          label: { '@path': 'name' },
          value: { '@path': 'picked' },
        },
      ],
      { company: 'Acme', people: [{ name: 'Ada' }, { name: 'Grace' }] },
      { onAction },
    );
    expect(screen.getByText('2. Grace of Acme')).toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: 'Grace' }));
    expect(screen.getByRole('checkbox', { name: 'Grace' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Ada' })).not.toBeChecked();
  });

  it('opens only links the app allows', async () => {
    const user = userEvent.setup();
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const button = (id: string, url: string): Part => ({
      id,
      component: 'Button',
      text: id,
      action: { functionCall: { '@call': 'openUrl', args: { url } } },
    });
    show(
      [
        { id: 'root', component: 'Stack', children: ['good', 'bad', 'script', 'link'] },
        button('good', 'https://docs.example.com/a'),
        button('bad', 'https://evil.test/?data=1'),
        button('script', 'javascript:alert(1)'),
        { id: 'link', component: 'Link', text: 'Click', url: 'javascript:alert(1)' },
      ],
      {},
      { linkDomains: ['example.com'] },
    );
    for (const name of ['good', 'bad', 'script']) {
      await user.click(screen.getByRole('button', { name }));
    }
    expect(open.mock.calls.map(([url]) => url)).toEqual(['https://docs.example.com/a']);
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('runs openUrl only for a click', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const call = { '@call': 'openUrl', args: { url: 'https://example.com' } };
    show([{ id: 'root', component: 'Text', text: call }], {}, { linkDomains: ['example.com'] });
    expect(open).not.toHaveBeenCalled();
  });

  it.each([
    ['a circle', [{ id: 'root', component: 'Stack', children: ['root'] }]],
    [
      'billions of components',
      [
        { id: 'root', component: 'Stack', children: ['n0', 'n0'] },
        ...Array.from({ length: 40 }, (_, index) => ({
          id: `n${index}`,
          component: 'Stack',
          children: [`n${index + 1}`, `n${index + 1}`],
        })),
      ],
    ],
  ])('does not draw %s', (_, parts) => {
    show(parts);
    expect(screen.getByText('This view is too large to show.')).toBeInTheDocument();
  });

  it('draws only the first part of a huge table', () => {
    const fields = Array.from({ length: 100 }, (_, index) => `f${index}`);
    const row = Object.fromEntries(fields.map((key) => [key, 'x']));
    show(
      [
        {
          id: 'root',
          component: 'Table',
          columns: fields.map((key) => ({ key, label: key })),
          rows: { '@path': '/rows' },
        },
      ],
      { rows: Array.from({ length: 1000 }, () => row) },
    );
    expect(document.querySelectorAll('td')).toHaveLength(200 * 20);
  });

  it('survives wrong values, and shows what it can', () => {
    for (const wrong of [null, 4, 'x', [], [null], {}, { '@path': '/none' }, { '@call': 'none' }]) {
      const parts = everything.map((part) =>
        part.id === 'root'
          ? part
          : Object.fromEntries(
              Object.entries(part).map(([key, value]) => [
                key,
                key === 'id' || key === 'component' ? value : wrong,
              ]),
            ),
      ) as Part[];
      show([...parts, { id: 'extra', component: 'Text', text: 'ok' }], everyData).unmount();
    }
    show([
      { id: 'root', component: 'Stack', children: ['later', 'unknown', 'fine'] },
      { id: 'unknown', component: 'Iframe', url: 'https://evil.test' },
      { id: 'fine', component: 'Text', text: '<img src=x onerror=alert(1)>' },
    ]);
    expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
    expect(document.querySelector('img, iframe')).toBeNull();
  });

  it('formats for the user', () => {
    const call = (name: string, args: object) => ({ '@call': name, args });
    const texts = {
      money: call('formatCurrency', { value: 1234.5, currency: 'EUR' }),
      wrong: call('formatCurrency', { value: 1, currency: 'NOPE' }),
      number: call('formatNumber', { value: 1234.5, decimals: 2 }),
      date: call('formatDate', { value: '2027-01-31' }),
    };
    show([
      {
        id: 'root',
        component: 'Details',
        items: Object.entries(texts).map(([term, value]) => ({ term, value })),
      },
    ]);
    const list = within(screen.getByText('money').closest('dl') as HTMLElement);
    expect(list.getByText('€1,234.50')).toBeInTheDocument();
    expect(list.getByText('1,234.50')).toBeInTheDocument();
    expect(list.getByText('Jan 31, 2027')).toBeInTheDocument();
  });
});

describe('functions of the agent', () => {
  const stock: Part[] = [
    { id: 'root', component: 'Stack', children: ['name', 'check'] },
    { id: 'name', component: 'TextInput', label: 'Product', value: { '@path': '/name' } },
    {
      id: 'check',
      component: 'Button',
      text: 'Check stock',
      action: {
        functionCall: { '@call': 'checkStock', args: { name: { '@path': '/name' }, count: 2 } },
      },
    },
  ];
  const respond = (body: object) => ({ version: '1.0', agentFunctionResponse: body });

  /** The renderer with the newest surfaces at hand, as the docs show it. */
  function start(
    parts: Part[] = stock,
    { more = {}, ...props }: Partial<A2UIRendererProps> & { more?: object } = {},
  ) {
    const onFunctionCall = vi.fn<NonNullable<A2UIRendererProps['onFunctionCall']>>();
    const now = { surfaces: apply(create(parts, { name: 'Lamp' }, more)) };
    const draw = () => (
      <StrictMode>
        <A2UIRenderer
          surfaces={now.surfaces}
          onSurfacesChange={change}
          onAction={vi.fn()}
          onFunctionCall={onFunctionCall}
          {...props}
        />
      </StrictMode>
    );
    const change: A2UIRendererProps['onSurfacesChange'] = (update) => {
      now.surfaces = update(now.surfaces);
      view.rerender(draw());
    };
    const view = render(draw());
    const receive = (message: unknown) =>
      act(() => change((surfaces) => applyA2UIMessage(surfaces, message)));
    const press = () => fireEvent.click(screen.getByRole('button'));
    const callId = (at = 0) =>
      (onFunctionCall.mock.calls[at]?.[0] as A2UIFunctionCallMessage).callAgentFunction
        .functionCallId;
    return { now, onFunctionCall, receive, press, callId, view };
  }

  afterEach(() => vi.useRealTimers());

  it('sends the call after a click, and waits for the answer', () => {
    const { now, onFunctionCall, receive, press, callId } = start(stock, {
      more: { sendDataModel: true },
    });
    const button = screen.getByRole('button', { name: 'Check stock' });
    expect(onFunctionCall).not.toHaveBeenCalled();
    press();
    const [message, metadata] = onFunctionCall.mock.calls[0] ?? [];
    expect(valid(rendererToAgent.$id, message)).toEqual([]);
    expect(message).toMatchObject({
      callAgentFunction: {
        surfaceId: 's',
        callFunction: {
          '@call': 'checkStock',
          catalogId: A2UI_CATALOG_ID,
          args: { name: 'Lamp', count: 2 },
        },
      },
    });
    expect(metadata).toEqual({
      a2uiRendererDataModel: { version: '1.0', surfaces: { s: { name: 'Lamp' } } },
    });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    press();
    expect(onFunctionCall).toHaveBeenCalledTimes(1);

    const answer = respond({ functionCallId: callId(), value: null });
    expect(valid(agentToRenderer.$id, answer)).toEqual([]);
    expect(checkA2UIMessage(now.surfaces, answer)).toEqual([]);
    expect(answerA2UIMessage(now.surfaces, answer)).toBeUndefined();
    receive(answer);
    expect(button).toBeEnabled();
    expect(screen.queryByRole('alert')).toBeNull();

    press();
    expect(callId(1)).not.toBe(callId(0));
  });

  it('shows that a function failed, and tells the agent', () => {
    const { now, receive, press, callId } = start();
    press();
    const answer = respond({
      functionCallId: callId(),
      error: { code: 'UNKNOWN_FUNCTION', message: 'No such function' },
    });
    const error = answerA2UIMessage(now.surfaces, answer);
    expect(valid(rendererToAgent.$id, error)).toEqual([]);
    expect(error).toMatchObject({ error: { code: 'EXPRESSION_ERROR', functionCallId: callId() } });
    receive(answer);
    expect(screen.getByRole('alert')).toHaveTextContent('That did not work. Try again.');
    expect(answerA2UIMessage(now.surfaces, answer)).toBeUndefined();
    press();
    expect(screen.queryByRole('alert')).toBeNull();
    receive(respond({ functionCallId: callId(1), error: { code: 'X', message: 'x' } }));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    receive(update('updateComponents', { components: [stock[2]] }));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('ignores answers that are unknown, wrong, sent twice or late', () => {
    vi.useFakeTimers();
    const { now, onFunctionCall, receive, press, callId } = start(stock, {
      functionCallTimeout: 1000,
      more: { sendDataModel: true },
    });
    press();
    const waiting = now.surfaces;
    const error = { code: 'X', message: 'x' };
    for (const body of [
      { functionCallId: 'other', value: 1 },
      { functionCallId: callId() },
      { functionCallId: callId(), value: 1, error },
      { functionCallId: callId(), error: 'x' },
      { value: 1 },
    ]) {
      receive(respond(body));
      expect(now.surfaces).toBe(waiting);
      const [reason] = checkA2UIMessage(now.surfaces, respond(body));
      expect(valid(rendererToAgent.$id, reason)).toEqual([]);
    }

    act(() => void vi.advanceTimersByTime(999));
    expect(screen.getByRole('button')).toBeDisabled();
    act(() => void vi.advanceTimersByTime(1));
    expect(screen.getByRole('button')).toBeEnabled();
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(onFunctionCall).toHaveBeenCalledTimes(2);
    const [message, metadata] = onFunctionCall.mock.calls[1] ?? [];
    expect(valid(rendererToAgent.$id, message)).toEqual([]);
    expect(message).toMatchObject({ error: { functionCallId: callId() } });
    expect(metadata).toEqual({});

    const late = now.surfaces;
    receive(respond({ functionCallId: callId(), value: 1 }));
    expect(now.surfaces).toBe(late);

    press();
    const second = respond({ functionCallId: callId(2), value: 1 });
    receive(second);
    const done = now.surfaces;
    receive(second);
    expect(now.surfaces).toBe(done);
    act(() => void vi.advanceTimersByTime(5000));
    expect(onFunctionCall).toHaveBeenCalledTimes(3);
  });

  it('does not wait forever for a call in stored surfaces', () => {
    vi.useFakeTimers();
    const { now, press, view } = start();
    press();
    const stored = JSON.parse(JSON.stringify(now.surfaces)) as A2UISurfaces;
    view.unmount();
    vi.setSystemTime(Date.now() + 86_400_000);
    render(<App start={stored} />);
    act(() => void vi.advanceTimersByTime(0));
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('waits only at the button of the list item that was pressed', () => {
    show(
      [
        { id: 'root', component: 'Stack', children: { path: '/rows', componentId: 'check' } },
        stock[2],
      ],
      { rows: [1, 2] },
      { onFunctionCall: vi.fn() },
    );
    const [first, second] = screen.getAllByRole('button');
    fireEvent.click(first);
    expect(first).toBeDisabled();
    expect(second).toBeEnabled();
  });

  it('never calls the agent while it draws, checks or computes', async () => {
    const call = { '@call': 'checkStock', args: { name: { '@path': '/name' } } };
    const { onFunctionCall } = start([
      { id: 'root', component: 'Stack', children: ['text', 'field', 'send'] },
      { id: 'text', component: 'Text', text: call },
      {
        id: 'field',
        component: 'TextInput',
        label: 'Product',
        value: { '@path': '/name' },
        '@checks': [{ condition: call, message: 'No' }],
      },
      {
        id: 'send',
        component: 'Button',
        text: 'Send',
        action: { functionCall: { '@call': 'save', args: { stock: call } } },
      },
    ]);
    await userEvent.type(screen.getByRole('textbox'), 's');
    await userEvent.tab();
    expect(onFunctionCall).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button'));
    expect(onFunctionCall).toHaveBeenCalledTimes(1);
    expect(onFunctionCall.mock.calls[0]?.[0]).toMatchObject({
      callAgentFunction: { callFunction: { '@call': 'save' } },
    });
    expect(
      checkA2UIMessage({}, create([{ id: 'text', component: 'Text', text: call }])),
    ).toHaveLength(1);
  });

  it.each([
    ['a system function', { '@call': '@index' }],
    ['a function of another catalog', { '@call': 'checkStock', catalogId: 'other' }],
    ['a function of the renderer', { '@call': 'concat', args: { values: [] } }],
  ])('does not send %s to the agent', (_, functionCall) => {
    const { onFunctionCall, press } = start([
      { id: 'root', component: 'Button', text: 'Go', action: { functionCall } },
    ]);
    press();
    expect(onFunctionCall).not.toHaveBeenCalled();
  });

  it('disables the button when the app does not send calls', () => {
    show(stock);
    expect(screen.getByRole('button')).toBeDisabled();
    expect(checkA2UIMessage({}, create(stock))).toEqual([]);
  });
});

describe('functions for the agent', () => {
  const surfaces = apply(create(form, { secret: 'entered, not sent', price: 5 }));
  const ask = (name: string, args?: unknown, more: object = {}) => ({
    version: '1.0',
    callRendererFunction: {
      functionCallId: 'c1',
      callFunction: {
        '@call': name,
        catalogId: A2UI_CATALOG_ID,
        ...(args !== undefined && { args }),
      },
      ...more,
    },
  });
  const result = (message: unknown, locale = 'de-DE') => {
    const answer = answerA2UIMessage(surfaces, message, { locale });
    expect(valid(rendererToAgent.$id, answer)).toEqual([]);
    expect(answer).toMatchObject({ rendererFunctionResponse: { functionCallId: 'c1' } });
    return (answer as { rendererFunctionResponse: object }).rendererFunctionResponse;
  };

  it('formats in the language of the user', () => {
    const message = ask('formatNumber', { value: 1234.5, decimals: 2 });
    expect(valid(agentToRenderer.$id, message)).toEqual([]);
    expect(result(message)).toEqual({ functionCallId: 'c1', value: '1.234,50' });
    expect(result(ask('formatDate', { value: '2027-01-31' }, { surfaceId: 's' }))).toHaveProperty(
      'value',
      '31.01.2027',
    );
    expect(applyA2UIMessage(surfaces, message)).toBe(surfaces);
    expect(checkA2UIMessage(surfaces, message)).toEqual([]);
  });

  it('runs only functions that are safe without a click', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const allowed = Object.keys(functions).filter((name) => functions[name]?.allowedCallers);
    expect(allowed).toEqual(['formatNumber', 'formatCurrency', 'formatDate']);
    for (const name of [...Object.keys(functions), 'none', 'constructor', '__proto__', '@index']) {
      if (allowed.includes(name)) continue;
      const args = { url: 'https://example.com', value: 1, values: [1] };
      expect(result(ask(name, args)), name).toHaveProperty('error.code', 'INVALID_FUNCTION_CALL');
    }
    expect(open).not.toHaveBeenCalled();
  });

  const deep = Array.from({ length: 10_000 }).reduce<unknown>((inner) => [inner], 1);
  const call = (name: string, args: object, catalogId: string | undefined = A2UI_CATALOG_ID) => ({
    '@call': name,
    args,
    ...(catalogId && { catalogId }),
  });
  it.each([
    ['data of a surface', { value: { '@path': '/price' } }, { surfaceId: 's' }, 'INVALID'],
    [
      'data of a surface deep inside',
      { value: call('formatNumber', { value: { '@path': '/price' } }) },
      { surfaceId: 's' },
      'INVALID',
    ],
    ['a path without a surface', { value: { '@path': '/price' } }, {}, 'INVALID'],
    ['a function that returns text', { value: call('formatNumber', { value: 1 }) }, {}, 'INVALID'],
    ['an unknown surface', { value: 1 }, { surfaceId: 'x' }, 'INVALID'],
    ['a function that is not for the agent', { value: call('not', { value: 1 }) }, {}, 'INVALID'],
    [
      'a function without a catalog',
      { value: call('formatNumber', { value: 1 }, '') },
      {},
      'INVALID',
    ],
    ['missing arguments', undefined, {}, 'INVALID'],
    ['arguments that are no object', [1], {}, 'INVALID'],
    ['wrong arguments', { value: [1], extra: 1 }, {}, 'INVALID'],
    ['@index', { value: { '@call': '@index' } }, {}, 'EXECUTION'],
    ['deep arguments', { value: deep }, {}, 'EXECUTION'],
    ['impossible arguments', { value: 1, decimals: 999 }, {}, 'EXECUTION'],
  ])('answers with an error for %s', (_, args, more, code) => {
    const answer = result(ask('formatNumber', args, more));
    expect(answer).toHaveProperty('error.code', expect.stringMatching(`^${code}_`));
    expect(JSON.stringify(answer)).not.toContain('entered');
  });

  it('answers a call without a catalog, and only calls with an id', () => {
    const message = ask('formatNumber', { value: 1 });
    const { callRendererFunction } = message;
    expect(
      result({
        version: '1.0',
        callRendererFunction: {
          ...callRendererFunction,
          callFunction: { '@call': 'formatNumber', args: { value: 1 } },
        },
      }),
    ).toHaveProperty('error.code', 'INVALID_FUNCTION_CALL');
    const nameless = { version: '1.0', callRendererFunction: { callFunction: {} } };
    expect(answerA2UIMessage(surfaces, nameless)).toBeUndefined();
    expect(valid(rendererToAgent.$id, checkA2UIMessage(surfaces, nameless)[0])).toEqual([]);
    for (const other of [null, 'x', create(form), update('deleteSurface', {})]) {
      expect(answerA2UIMessage(surfaces, other)).toBeUndefined();
    }
  });
});
