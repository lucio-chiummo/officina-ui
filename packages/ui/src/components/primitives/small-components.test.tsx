import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ActivityFeed } from './ActivityFeed';
import { Breadcrumb } from './Breadcrumb';
import { ClickAwayListener } from './ClickAwayListener';
import { Collapsible } from './Collapsible';
import { Confetti } from './Confetti';
import { CopyButton } from './CopyButton';
import { CopyField } from './CopyField';
import { CurrencyInput } from './CurrencyInput';
import { DiffViewer } from './DiffViewer';
import { diffLines } from './DiffViewer/diffLines';
import { JSONViewer } from './JSONViewer';
import { Map as MapSurface } from './Map';
import { Markdown } from './Markdown';
import { Marquee } from './Marquee';
import { Masonry } from './Masonry';
import { NotificationCard } from './NotificationCard';
import { NumberInput } from './NumberInput';
import { OrgChart } from './OrgChart';
import { PasswordInput } from './PasswordInput';
import { PinInput } from './PinInput';
import { Progress } from './Progress';
import { Timeline } from './Timeline';
import { toast } from './Toast';
import { useMediaQuery } from './useMediaQuery';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('NumberInput', () => {
  it.each(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'])(
    'keeps the browser from acting on %s too, which would step twice',
    (key) => {
      render(<NumberInput value={5} onChange={vi.fn()} min={0} max={9} ariaLabel="Seats" />);
      // fireEvent returns false when the default action was prevented.
      expect(fireEvent.keyDown(screen.getByRole('spinbutton'), { key })).toBe(false);
    },
  );

  it('leaves the other keys alone, and Home and End without limits', () => {
    render(<NumberInput value={5} onChange={vi.fn()} ariaLabel="Seats" />);
    for (const key of ['1', 'Tab', 'Enter', 'Home', 'End'])
      expect(fireEvent.keyDown(screen.getByRole('spinbutton'), { key })).toBe(true);
  });

  it('makes room for a long prefix and suffix', () => {
    render(
      <NumberInput value={5} onChange={vi.fn()} prefix="CHF" suffix="hours" ariaLabel="Seats" />,
    );
    const { style } = screen.getByRole('spinbutton');
    const remOf = (length: string) => Number(/[\d.]+/.exec(length)?.[0]);
    expect(remOf(style.paddingInlineStart)).toBeGreaterThan(2.5);
    expect(remOf(style.paddingInlineEnd)).toBeGreaterThan(5);
  });
});

it.each([
  ['USD', '0.01', 1.01],
  ['JPY', '1', 2],
  ['KWD', '0.001', 1.001],
])('CurrencyInput steps by the smallest unit of %s', (currency, step, next) => {
  const onChange = vi.fn();
  render(<CurrencyInput currency={currency} value={1} onChange={onChange} ariaLabel="Amount" />);
  const input = screen.getByRole('spinbutton');
  expect(input).toHaveAttribute('step', step);
  fireEvent.keyDown(input, { key: 'ArrowUp' });
  expect(onChange).toHaveBeenCalledWith(next);
});

describe('DiffViewer', () => {
  it('keeps shared lines together when a line is added above them', () => {
    expect(diffLines('a\nb\nc', 'new\na\nb\nc').filter((row) => row.changed)).toEqual([
      { after: 'new', changed: true },
    ]);
  });

  it('finds separate changes, and puts removed next to added', () => {
    expect(diffLines('a\nb\nc\nd\ne', 'a\nB\nc\ne\nf')).toEqual([
      { before: 'a', after: 'a', changed: false },
      { before: 'b', after: 'B', changed: true },
      { before: 'c', after: 'c', changed: false },
      { before: 'd', changed: true },
      { before: 'e', after: 'e', changed: false },
      { after: 'f', changed: true },
    ]);
  });

  it('still shows both texts when they are too long to compare', () => {
    const lines = (name: string) => Array.from({ length: 2100 }, (_, i) => `${name}${i}`);
    const rows = diffLines(lines('a').join('\n'), lines('b').join('\n'));
    expect(rows.map((row) => row.before)).toEqual(lines('a'));
    expect(rows.map((row) => row.after)).toEqual(lines('b'));
  });

  it('says in words which lines were removed and added', () => {
    render(<DiffViewer oldValue={'name\nprice: 99'} newValue={'name\nprice: 129'} />);
    expect(screen.getByRole('cell', { name: 'Removed price: 99' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Added price: 129' })).toBeInTheDocument();
    expect(screen.getAllByRole('cell', { name: 'name' })).toHaveLength(2);
  });
});

describe('JSONViewer', () => {
  it('shows values that JSON.stringify leaves out or refuses', () => {
    const value: Record<string, unknown> = {
      big: 10n,
      missing: undefined,
      date: new Date(0),
      '': 'empty key',
    };
    value.self = value;
    const { container } = render(<JSONViewer value={value} />);
    expect(container).toHaveTextContent('"big":10');
    expect(container).toHaveTextContent('"missing":undefined');
    expect(container).toHaveTextContent('"date":"1970-01-01T00:00:00.000Z"');
    expect(container).toHaveTextContent('"":"empty key"');
    expect(container).toHaveTextContent('"self":Circular reference');
  });

  it('shows an object again that is used twice without containing itself', () => {
    const shared = { id: 1 };
    const { container } = render(<JSONViewer value={{ a: shared, b: shared }} />);
    expect(container).not.toHaveTextContent('Circular');
  });
});

describe('copying', () => {
  const setClipboard = (writeText: () => Promise<void>) =>
    vi.spyOn(navigator.clipboard, 'writeText').mockImplementation(writeText);

  it.each([
    ['CopyButton', <CopyButton key="b" value="abc" />],
    ['CopyField', <CopyField key="f" value="abc" />],
  ])('%s says so when the browser refuses', async (_, element) => {
    const user = userEvent.setup();
    setClipboard(() => Promise.reject(new Error('denied')));
    const error = vi.spyOn(toast, 'error').mockReturnValue(1);
    render(element);
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(error).toHaveBeenCalledWith('Could not copy');
  });

  it('CopyButton confirms a copy', async () => {
    const user = userEvent.setup();
    const write = setClipboard(() => Promise.resolve());
    render(<CopyButton value="abc" />);
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(write).toHaveBeenCalledWith('abc');
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument();
  });
});

it('PasswordInput names its strength meter', () => {
  render(<PasswordInput aria-label="Password" value="Abcdefg1" onChange={vi.fn()} showStrength />);
  expect(screen.getByRole('progressbar', { name: 'Password strength' })).toHaveAttribute(
    'aria-valuenow',
    '75',
  );
});

it('Progress keeps the value it reports within its limits', () => {
  render(<Progress value={12} max={10} />);
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '10');
});

it('PinInput takes a typed code', async () => {
  // input-otp looks for password manager badges with it, and jsdom has none.
  Object.assign(document, { elementFromPoint: () => null });
  const user = userEvent.setup();
  function Example() {
    const [code, setCode] = useState('');
    return <PinInput value={code} onChange={setCode} length={4} />;
  }
  render(<Example />);
  const input = screen.getByRole('textbox', { name: 'Security code' });
  await user.type(input, '12345');
  expect(input).toHaveValue('1234');
});

it('Breadcrumb marks the current page when it is a link too', () => {
  render(
    <Breadcrumb
      items={[
        { label: 'Home', href: '/' },
        { label: 'Team', href: '/team' },
      ]}
    />,
  );
  expect(screen.getByRole('link', { name: 'Team' })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current');
});

it('Map lists its markers by name', () => {
  render(<MapSurface markers={[{ id: 'hq', label: 'HQ', x: 1, y: 1 }]} />);
  const list = screen.getByRole('list', { name: 'Map' });
  expect(within(list).getByRole('listitem')).toHaveTextContent('HQ');
});

it('NotificationCard says that it is unread', () => {
  render(<NotificationCard title="New invoice" unread />);
  expect(screen.getByRole('heading')).toHaveAccessibleName('New invoice Unread');
});

it('Timeline shows icons, and times in the horizontal layout', () => {
  render(
    <Timeline
      orientation="horizontal"
      items={[{ id: 'a', title: 'Built', timestamp: 'Mon', icon: <svg aria-label="Done" /> }]}
    />,
  );
  expect(screen.getByLabelText('Done')).toBeInTheDocument();
  expect(screen.getByText('Mon')).toBeInTheDocument();
});

it('OrgChart nests the lists like the hierarchy', () => {
  render(<OrgChart node={{ id: 'a', label: 'Ada', children: [{ id: 'b', label: 'Grace' }] }} />);
  const [root] = screen.getAllByRole('listitem');
  expect(root).toHaveTextContent('Ada');
  expect(within(root!).getByRole('listitem')).toHaveTextContent('Grace');
});

it('ActivityFeed keeps its class without items', () => {
  const { container } = render(<ActivityFeed items={[]} empty="Nothing yet" className="mine" />);
  expect(container.firstChild).toHaveClass('mine');
});

it('Marquee offers its content once to screen readers and the keyboard', () => {
  const { container } = render(
    <Marquee paused>
      <a href="/a">Logo</a>
    </Marquee>,
  );
  expect(screen.getAllByRole('link')).toHaveLength(1);
  expect(container.querySelector('[aria-hidden="true"]')).toHaveAttribute('inert');
  expect(container.firstChild).toHaveAttribute('data-paused');
});

it('Masonry passes its gap to the items', () => {
  const { container } = render(<Masonry gap={20} />);
  expect(
    (container.firstChild as HTMLElement).style.getPropertyValue('--officina-masonry-gap'),
  ).toBe('20px');
});

it('Collapsible opens with its button', async () => {
  const user = userEvent.setup();
  render(<Collapsible title="Details">Hidden text</Collapsible>);
  expect(screen.queryByText('Hidden text')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Details' }));
  expect(screen.getByText('Hidden text')).toBeInTheDocument();
});

it('ClickAwayListener reports presses outside only', async () => {
  const user = userEvent.setup();
  const onClickAway = vi.fn();
  render(
    <>
      <ClickAwayListener onClickAway={onClickAway}>
        <button type="button">In</button>
      </ClickAwayListener>
      <button type="button">Out</button>
    </>,
  );
  await user.click(screen.getByRole('button', { name: 'In' }));
  expect(onClickAway).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: 'Out' }));
  expect(onClickAway).toHaveBeenCalledOnce();
});

it('Markdown drops scripts and script links', () => {
  const { container } = render(
    <Markdown>{'# Title\n\n<script>alert(1)</script>\n\n[x](javascript:alert(1))'}</Markdown>,
  );
  expect(screen.getByRole('heading', { name: 'Title' })).toBeInTheDocument();
  expect(container.querySelector('script')).toBeNull();
  expect(container.innerHTML).not.toContain('javascript:');
});

describe('media queries', () => {
  /** A `matchMedia` whose answers the test changes. */
  const fakeMedia = (matching: Set<string>) => {
    const listeners = new Set<() => void>();
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) =>
        ({
          get matches() {
            return matching.has(query);
          },
          addEventListener: (_: string, listener: () => void) => listeners.add(listener),
          removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
        }) as unknown as MediaQueryList,
    );
    return () => listeners.forEach((listener) => listener());
  };
  const Show = ({ query }: { query: string }) => <p>{String(useMediaQuery(query))}</p>;

  it('useMediaQuery follows the page, and a new query at once', () => {
    const matching = new Set(['(a)']);
    const notify = fakeMedia(matching);
    const { container, rerender } = render(<Show query="(a)" />);
    expect(container).toHaveTextContent('true');
    rerender(<Show query="(b)" />);
    expect(container).toHaveTextContent('false');
    matching.add('(b)');
    act(notify);
    expect(container).toHaveTextContent('true');
  });

  it('useMediaQuery renders the same on the server as while hydrating', () => {
    fakeMedia(new Set(['(a)']));
    expect(renderToString(<Show query="(a)" />)).toBe('<p>false</p>');
  });

  it('Confetti draws nothing for people who ask for less motion', () => {
    fakeMedia(new Set(['(prefers-reduced-motion: reduce)']));
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    render(<Confetti />);
    expect(getContext).not.toHaveBeenCalled();
  });
});
