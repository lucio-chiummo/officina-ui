import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Accordion } from './Accordion';
import { AnimatedList } from './AnimatedList';
import { Barcode } from './Barcode';
import { encodeCode128, QUIET_ZONE } from './Barcode/code128';
import { CodeBlock } from './CodeBlock';
import { CommandPalette, registerCommands, useCommandStore } from './CommandPalette';
import { Dropdown } from './Dropdown';
import { GanttChart } from './GanttChart';
import { Gauge } from './Gauge';
import { InfiniteScroll } from './InfiniteScroll';
import { Shortcut } from './Kbd';
import { Megamenu } from './Megamenu';
import { NavigationMenu } from './NavigationMenu';
import { Progress } from './Progress';
import { SearchInput } from './SearchInput';
import { Select } from './Select';
import { Separator } from './Separator';
import { Sparkline } from './Sparkline';
import { barHeights } from './Sparkline/barHeights';
import { SplitButton } from './SplitButton';
import { StatCard } from './StatCard';
import { TransferList } from './TransferList';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** jsdom lays nothing out, and Headless UI closes what has no size. */
function withLayout() {
  Element.prototype.scrollIntoView = vi.fn();
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 100));
}

/** The bars as a string of dark (1) and light (0) modules, without the quiet zones. */
function modules(value: string) {
  const code = encodeCode128(value)!;
  const line = Array.from({ length: code.width }, () => '0');
  for (const bar of code.bars) line.fill('1', bar.x, bar.x + bar.width);
  return line.slice(QUIET_ZONE, -QUIET_ZONE).join('');
}

describe('Barcode', () => {
  it('encodes text as Code 128, with checksum', () => {
    // Start B, "A", checksum (104 + 33) % 103 = 34, stop.
    expect(modules('A')).toBe('11010010000' + '10100011000' + '10001011000' + '1100011101011');
  });

  it('puts two digits in one symbol', () => {
    // Start C, 12, 34, checksum (105 + 12 + 2 * 34) % 103 = 82, stop.
    expect(modules('1234')).toBe(
      '11010011100' + '10110011100' + '10001011000' + '10010011110' + '1100011101011',
    );
  });

  it('shows only the text when it cannot be encoded', () => {
    render(<Barcode value="Größe" />);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('Größe')).toBeInTheDocument();
  });

  it('draws the bars at the given width', () => {
    render(<Barcode value="A" barWidth={3} />);
    expect(screen.getByRole('img')).toHaveAttribute('width', String((46 + 2 * QUIET_ZONE) * 3));
  });
});

describe('small charts', () => {
  it('gives higher values higher bars, also below zero', () => {
    expect(barHeights([0, 0])).toEqual([0, 0]);
    expect(barHeights([5, 10])).toEqual([50, 100]);
    expect(barHeights([-10, -5])).toEqual([0, 50]);
    expect(barHeights([-10, 10])).toEqual([0, 100]);
  });

  it('draws a line for a single value', () => {
    const { container } = render(<Sparkline data={[4]} />);
    expect(container.querySelector('path')?.getAttribute('d')).toMatch(/^M2\.0,.* L118\.0,/);
  });

  it('accepts repeated values in StatCard, and shows hint beside delta', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<StatCard label="MRR" value="1" delta={2} hint="Before tax" sparkline={[1, 1, 1, 1]} />);
    expect(error).not.toHaveBeenCalled();
    expect(screen.getByText('Before tax')).toBeInTheDocument();
  });

  it('shows no NaN in Progress without a maximum', () => {
    render(<Progress value={0} max={0} showValue />);
    expect(screen.getByText('0%')).toBeInTheDocument();
  });

  it('says the formatted value of a Gauge', () => {
    const { rerender } = render(<Gauge value={40} formatValue={(v) => `${v} GB`} />);
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuetext', '40 GB');
    rerender(<Gauge value={40} variant="linear" formatValue={(v) => `${v} GB`} />);
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuetext', '40 GB');
  });

  it('says the dates of GanttChart items', () => {
    render(
      <GanttChart
        items={[
          { id: 'a', label: 'Design', start: new Date(2027, 0, 4), end: new Date(2027, 0, 9) },
        ]}
      />,
    );
    expect(screen.getByText(', Jan 4 – Jan 9')).toBeInTheDocument();
  });
});

describe('text', () => {
  it('keeps the indentation of the first line of CodeBlock', () => {
    const { container } = render(<CodeBlock code={'\n\n  a: 1\n  b: 2\n'} language="yaml" />);
    const lines = [...container.querySelectorAll('pre > div')].map((line) => line.textContent);
    expect(lines).toEqual(['  a: 1', '  b: 2']);
  });

  it('reads the plus key in Shortcut', () => {
    render(
      <>
        <Shortcut keys="mod++" />
        <Shortcut keys="+" />
      </>,
    );
    expect(screen.getByRole('img', { name: 'Ctrl++' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '+' })).toBeInTheDocument();
  });

  it('hydrates Shortcut on Apple platforms without a warning', async () => {
    const html = renderToString(<Shortcut keys="mod+k" />);
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel');
    const onRecoverableError = vi.fn();
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const host = document.createElement('div');
    host.innerHTML = html;
    await act(() => {
      hydrateRoot(host, <Shortcut keys="mod+k" />, { onRecoverableError });
      return Promise.resolve();
    });
    expect(error).not.toHaveBeenCalled();
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(host.textContent).toBe('⌘K');
  });

  it('names a Separator by its label, and a NavigationMenu', () => {
    render(
      <>
        <Separator label="or" />
        <NavigationMenu items={[{ label: 'Home', href: '/' }]} />
        <NavigationMenu aria-label="Help" items={[{ label: 'Docs', href: '/docs' }]} />
      </>,
    );
    expect(screen.getByRole('separator', { name: 'or' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Help' })).toBeInTheDocument();
  });
});

describe('fields', () => {
  it('shows a list when Select has several lines', () => {
    render(
      <>
        <Select aria-label="One" />
        <Select aria-label="Many" multiple />
        <Select aria-label="Rows" size={4} />
      </>,
    );
    expect(screen.getByLabelText('One').className).toContain('oui:h-9');
    expect(screen.getByLabelText('Many').className).not.toContain('oui:h-9');
    expect(screen.getByLabelText('Rows').className).not.toContain('oui:h-9');
    expect(screen.getByLabelText('Many')).not.toHaveAttribute('data-density-control');
  });

  it('offers no clear button in a SearchInput that cannot change', () => {
    const { rerender } = render(<SearchInput value="abc" onChange={() => {}} disabled />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    rerender(<SearchInput value="abc" onChange={() => {}} readOnly />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('does not add an item to TransferList twice', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const items = [
      { value: 'a', label: 'A' },
      { value: 'b', label: 'B' },
    ];
    const { rerender } = render(<TransferList items={items} value={[]} onChange={onChange} />);
    await user.click(screen.getByLabelText('A'));
    rerender(<TransferList items={items} value={['a']} onChange={onChange} />);
    await user.click(screen.getByRole('button', { name: 'Move selected right' }));
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('menus', () => {
  it('calls onClick of a Dropdown item with href', async () => {
    withLayout();
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Dropdown
        trigger={<button type="button">Open</button>}
        sections={[{ items: [{ label: 'Docs', href: '#docs', onClick }] }]}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Docs' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('disables both parts of a SplitButton, and keeps its className', () => {
    render(<SplitButton label="Save" actions={[]} size="sm" disabled className="mine" />);
    const [main, more] = screen.getAllByRole('button');
    expect(main).toBeDisabled();
    expect(main).toHaveClass('mine');
    expect(more).toBeDisabled();
    expect(more?.className).toContain('oui:h-8');
  });

  it('closes Megamenu when a link is followed', async () => {
    withLayout();
    const user = userEvent.setup();
    render(
      <Megamenu trigger="Products" columns={[{ items: [{ label: 'Plans', href: '#plans' }] }]} />,
    );
    await user.click(screen.getByRole('button', { name: 'Products' }));
    await user.click(await screen.findByRole('link', { name: 'Plans' }));
    await waitFor(() => expect(screen.queryByRole('link')).not.toBeInTheDocument());
  });

  it('opens only one panel of a single Accordion', () => {
    const items = ['a', 'b'].map((id) => ({ id, title: id, content: `Panel ${id}` }));
    render(<Accordion items={items} allowMultiple={false} defaultOpenIds={['a', 'b']} />);
    expect(screen.getByText('Panel a')).toBeInTheDocument();
    expect(screen.queryByText('Panel b')).not.toBeInTheDocument();
  });
});

describe('CommandPalette', () => {
  const action = (id: string, perform = () => {}) =>
    ({ id, label: 'Open settings', section: 'actions', perform }) as const;

  afterEach(() => act(() => useCommandStore.setState({ actions: [], open: false })));

  it('keeps two actions with the same label apart', async () => {
    withLayout();
    const user = userEvent.setup();
    const second = vi.fn();
    registerCommands([action('one'), { ...action('two', second), keywords: ['team'] }]);
    render(<CommandPalette />);
    fireEvent.keyDown(window, { key: 'K', ctrlKey: true });
    await screen.findByRole('dialog');
    expect(screen.getAllByRole('option', { selected: true })).toHaveLength(1);
    await user.keyboard('two');
    expect(screen.queryByRole('option')).not.toBeInTheDocument();
    await user.keyboard('{Backspace>3/}team{Enter}');
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('stays open for an action that opens it again', async () => {
    withLayout();
    registerCommands([action('more', () => useCommandStore.getState().setOpen(true))]);
    render(<CommandPalette />);
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    await userEvent.click(await screen.findByRole('option', { name: 'Open settings' }));
    expect(useCommandStore.getState().open).toBe(true);
  });

  it('leaves Ctrl+Shift+K to the browser', () => {
    render(<CommandPalette />);
    fireEvent.keyDown(window, { key: 'K', ctrlKey: true, shiftKey: true });
    expect(useCommandStore.getState().open).toBe(false);
  });

  it('keeps an action that another component registered again', () => {
    const removeFirst = registerCommands([action('one')]);
    registerCommands([action('one')]);
    removeFirst();
    expect(useCommandStore.getState().actions).toHaveLength(1);
  });
});

describe('lists', () => {
  it('removes the last item of a long AnimatedList at once', async () => {
    const all = Array.from({ length: 100 }, (_, index) => `Item ${index}`);
    const list = (items: string[]) => (
      <AnimatedList items={items} getKey={(item) => item} renderItem={(item) => item} />
    );
    const { rerender } = render(list(all));
    rerender(list(all.slice(0, -1)));
    // The position in the list used to add 4 seconds.
    await waitFor(() => expect(screen.queryByText('Item 99')).not.toBeInTheDocument(), {
      timeout: 1500,
    });
  });

  it('loads one page of InfiniteScroll at a time with an inline callback', () => {
    let isInView = true;
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(private readonly report: (entries: { isIntersecting: boolean }[]) => void) {}
        observe() {
          this.report([{ isIntersecting: isInView }]);
        }
        disconnect() {}
      },
    );
    const onLoadMore = vi.fn();
    function Feed() {
      const [count, setCount] = useState(1);
      const [, setTick] = useState(0);
      return (
        <>
          <button type="button" onClick={() => setTick((n) => n + 1)}>
            Render
          </button>
          <button type="button" onClick={() => setCount((n) => n + 1)}>
            Arrive
          </button>
          <InfiniteScroll hasMore onLoadMore={() => void onLoadMore()}>
            {Array.from({ length: count }, (_, index) => (
              <p key={index}>{index}</p>
            ))}
          </InfiniteScroll>
        </>
      );
    }
    render(<Feed />);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('Render'));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    // The page was too short: the end is still in view.
    fireEvent.click(screen.getByText('Arrive'));
    expect(onLoadMore).toHaveBeenCalledTimes(2);
    isInView = false;
    fireEvent.click(screen.getByText('Arrive'));
    expect(onLoadMore).toHaveBeenCalledTimes(2);
  });
});
