import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode } from 'react';
import { afterEach, expect, it, vi } from 'vitest';

import { ActionSheet } from './ActionSheet';
import { Alert } from './Alert';
import { Banner } from './Banner';
import { Button } from './Button';
import { Carousel } from './Carousel';
import { CircularProgress } from './CircularProgress';
import { CodeBlock } from './CodeBlock';
import { CommandPalette, useCommandStore } from './CommandPalette';
import { ContextMenu } from './ContextMenu';
import { CopyField } from './CopyField';
import { ConfirmDialog, Drawer } from './Dialog';
import { FloatingActionButton } from './FloatingActionButton';
import { GradientText } from './GradientText';
import { HoverCard } from './HoverCard';
import { InfiniteScroll } from './InfiniteScroll';
import { InlineNotice } from './InlineNotice';
import { KanbanBoard } from './KanbanBoard';
import { Meter } from './Meter';
import { Modal } from './Modal';
import { NavigationMenu } from './NavigationMenu';
import { NotificationCard } from './NotificationCard';
import { NotificationCenter } from './NotificationCenter';
import { PageHeader, PageSection } from './Page';
import { Pagination } from './Pagination';
import { Popper } from './Popper';
import { Spotlight } from './Spotlight';
import { StatCard } from './StatCard';
import { StatusDot } from './StatusLabel';
import { Tabs } from './Tabs';
import { Timeline } from './Timeline';
import { Tooltip } from './Tooltip';
import { TransferList } from './TransferList';
import { Window } from './Window';

const noop = () => {};

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const rect = (left: number, top: number, width: number, height: number) =>
  ({
    left,
    top,
    width,
    height,
    x: left,
    y: top,
    right: left + width,
    bottom: top + height,
  }) as DOMRect;

/** Gives the elements that match `selector` a size, which jsdom does not do. */
function sizes(of: (element: Element) => DOMRect | undefined) {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return of(this) ?? rect(0, 0, 0, 0);
  });
}

const dialogs: [string, (content: ReactNode, onClose: () => void) => ReactNode][] = [
  [
    'Modal',
    (content, onClose) => (
      <Modal open title="Settings" onClose={onClose}>
        {content}
      </Modal>
    ),
  ],
  [
    'Window',
    (content, onClose) => (
      <Window open title="Settings" onClose={onClose}>
        {content}
      </Window>
    ),
  ],
  [
    'Spotlight',
    (content, onClose) => (
      <Spotlight open onOpenChange={onClose} value="" onChange={noop}>
        {content}
      </Spotlight>
    ),
  ],
];

it.each(dialogs)(
  'closes only the Tooltip under the pointer in a %s with Escape',
  async (_, in_) => {
    const onClose = vi.fn();
    render(
      in_(
        <Tooltip content="Copies the link" delayMs={0}>
          <button type="button">Copy</button>
        </Tooltip>,
        onClose,
      ),
    );
    await userEvent.hover(screen.getByRole('button', { name: 'Copy' }));
    expect(await screen.findByRole('tooltip')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  },
);

it('shows a dismissed Alert again when it has another message', async () => {
  const { rerender } = render(<Alert dismissible>Payment failed</Alert>);
  await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
  rerender(<Alert dismissible>Payment failed</Alert>);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  rerender(
    <Alert dismissible>
      Your <b>card</b> expired
    </Alert>,
  );
  expect(screen.getByRole('alert')).toHaveTextContent('Your card expired');
});

it('shows a dismissed InlineNotice again when it has another message', async () => {
  const { rerender } = render(<InlineNotice dismissible>Saved as a draft</InlineNotice>);
  await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
  expect(screen.queryByText('Saved as a draft')).not.toBeInTheDocument();
  rerender(<InlineNotice dismissible>Not saved</InlineNotice>);
  expect(screen.getByText('Not saved')).toBeInTheDocument();
});

it('keeps a dismissed countdown away', async () => {
  const { rerender } = render(<Alert dismissible>Signing out in {10} seconds</Alert>);
  await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
  rerender(<Alert dismissible>Signing out in {9} seconds</Alert>);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('loads on when the items of an InfiniteScroll are in one element', () => {
  // As in a browser: observing an element reports it once.
  let report: (() => void) | undefined;
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(private callback: (entries: { isIntersecting: boolean }[]) => void) {}
      observe() {
        report = () => this.callback([{ isIntersecting: true }]);
      }
      unobserve() {
        report = undefined;
      }
      disconnect() {
        report = undefined;
      }
    },
  );
  const frame = () =>
    act(() => {
      const run = report;
      report = undefined;
      run?.();
    });
  const onLoadMore = vi.fn();
  const list = (length: number) => (
    <InfiniteScroll hasMore onLoadMore={onLoadMore}>
      <ul>
        {Array.from({ length }, (_, i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </InfiniteScroll>
  );
  const { rerender } = render(list(3));
  frame();
  expect(onLoadMore).toHaveBeenCalledTimes(1);
  // No new items: the load still runs.
  rerender(list(3));
  frame();
  expect(onLoadMore).toHaveBeenCalledTimes(1);
  rerender(list(6));
  frame();
  expect(onLoadMore).toHaveBeenCalledTimes(2);
});

it('opens a Window in view on a small screen, and keeps it there', () => {
  vi.stubGlobal('innerWidth', 600);
  vi.stubGlobal('innerHeight', 400);
  render(
    <Window open onClose={noop} title="Inspector">
      Text
    </Window>,
  );
  const frame = screen.getByRole('dialog');
  // 480 by 360 at 80, 80.
  expect(frame).toHaveStyle({ left: '80px', top: '40px' });
  vi.stubGlobal('innerWidth', 320);
  vi.stubGlobal('innerHeight', 256);
  fireEvent(window, new Event('resize'));
  expect(frame).toHaveStyle({ left: '0px', top: '0px' });
  expect(frame).toHaveClass('oui:max-w-[100vw]', 'oui:max-h-[100dvh]');
});

it('moves a ContextMenu that is larger than expected into view', () => {
  sizes((element) => (element.getAttribute('role') === 'menu' ? rect(0, 0, 400, 300) : undefined));
  vi.stubGlobal('innerWidth', 640);
  vi.stubGlobal('innerHeight', 600);
  render(
    <ContextMenu items={[{ label: 'Move this message to another folder' }]}>
      <p>Message</p>
    </ContextMenu>,
  );
  fireEvent.contextMenu(screen.getByText('Message'), { clientX: 500, clientY: 500 });
  const menu = screen.getByRole('menu');
  expect(menu).toHaveStyle({ left: '232px', top: '292px' });
  expect(menu).toHaveClass('oui:max-h-[calc(100dvh-1rem)]', 'oui:overflow-y-auto');
});

it('scrolls the selected one of many Tabs into view', () => {
  const list = () => screen.getByRole('tablist');
  sizes((element) => {
    if (element.getAttribute('role') === 'tablist') return rect(0, 0, 300, 40);
    if (element.getAttribute('role') !== 'tab') return undefined;
    const index = [...element.parentElement!.children].indexOf(element);
    return rect(index * 100 - element.parentElement!.scrollLeft, 0, 100, 40);
  });
  const items = Array.from({ length: 20 }, (_, i) => ({ label: `Tab ${i}`, content: i }));
  const { rerender } = render(<Tabs items={items} selectedIndex={10} />);
  expect(list().scrollLeft).toBe(800);
  rerender(<Tabs items={items} selectedIndex={9} />);
  expect(list().scrollLeft).toBe(800);
  rerender(<Tabs items={items} selectedIndex={2} />);
  expect(list().scrollLeft).toBe(200);
});

/** Makes every popup taller than the room for it. */
function tallPopups() {
  sizes((element) => (element instanceof HTMLButtonElement ? rect(0, 20, 50, 20) : undefined));
  vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(5000);
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(256);
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(320);
}

it('scrolls a HoverCard that is taller than the window', async () => {
  tallPopups();
  render(<HoverCard trigger={<button type="button">Ada</button>}>Profile</HoverCard>);
  await userEvent.hover(screen.getByRole('button'));
  const card = await screen.findByRole('dialog');
  await vi.waitFor(() => expect(card.style.overflowY).toBe('auto'));
  expect(card.style.maxHeight).not.toBe('');
});

it('scrolls a NotificationCenter that is taller than the window', async () => {
  tallPopups();
  render(<NotificationCenter notifications={[{ id: '1', title: 'Build failed' }]} />);
  await userEvent.click(screen.getByRole('button'));
  const panel = await screen.findByRole('dialog');
  await vi.waitFor(() => expect(panel.style.overflowY).toBe('auto'));
});

it('scrolls a Popper that is taller than the window', async () => {
  tallPopups();
  const anchor = document.body.appendChild(document.createElement('button'));
  render(
    <Popper anchor={anchor} open>
      Content
    </Popper>,
  );
  await vi.waitFor(() => expect(screen.getByText('Content').style.overflowY).toBe('auto'));
  expect(screen.getByText('Content')).toHaveClass('oui:max-w-[calc(100vw-1rem)]');
  anchor.remove();
});

it('leaves room for the content of dialogs in a low window', () => {
  const { unmount } = render(
    <Modal open onClose={noop} title="Address" description="Long">
      Form
    </Modal>,
  );
  expect(screen.getByRole('dialog')).toHaveClass('oui:flex', 'oui:flex-col');
  expect(screen.getByText('Form')).toHaveClass('oui:min-h-0');
  expect(screen.getByText('Address').closest('header')).toHaveClass('oui:overflow-y-auto');
  unmount();

  const drawer = render(
    <Drawer open onClose={noop} title="Order" description="Long">
      Form
    </Drawer>,
  );
  expect(screen.getByText('Order').closest('header')).toHaveClass('oui:max-h-[50dvh]');
  drawer.unmount();

  const sheet = render(
    <ActionSheet open onClose={noop} title="Share" actions={[{ label: 'Copy', onSelect: noop }]} />,
  );
  expect(screen.getByText('Share').parentElement).toHaveClass('oui:max-h-[40dvh]');
  sheet.unmount();
});

it('fits the CommandPalette in a low window', async () => {
  // Headless UI closes a dialog without a size.
  sizes(() => rect(0, 0, 100, 40));
  render(<CommandPalette />);
  act(() => useCommandStore.getState().setOpen(true));
  const list = await screen.findByRole('listbox');
  expect(list).toHaveClass('oui:min-h-0');
  expect(list.parentElement).toHaveClass('oui:flex-col', 'oui:min-h-0');
  expect(list.parentElement?.parentElement).toHaveClass('oui:max-h-full', 'oui:flex-col');
  act(() => useCommandStore.getState().setOpen(false));
});

it('puts buttons that do not fit next to each other on more lines', () => {
  const dialog = render(
    <ConfirmDialog open onClose={noop} onConfirm={noop} title="Delete" description="Gone" />,
  );
  expect(screen.getByRole('button', { name: 'Cancel' }).parentElement).toHaveClass('oui:flex-wrap');
  dialog.unmount();

  render(
    <>
      <NavigationMenu items={[{ label: 'Products', href: '#' }]} />
      <PageHeader title="Customers" actions={<Button>Export</Button>} />
      <PageSection title="Billing" actions={<Button>Pay</Button>}>
        Text
      </PageSection>
      <Carousel>{['One', 'Two']}</Carousel>
    </>,
  );
  expect(screen.getByText('Products').closest('ul')).toHaveClass('oui:flex-wrap');
  expect(screen.getByText('Export').parentElement).toHaveClass('oui:flex-wrap', 'oui:max-w-full');
  expect(screen.getByText('Pay').parentElement).toHaveClass('oui:max-sm:flex-wrap');
  expect(screen.getByRole('button', { name: 'Go to slide 1' }).parentElement).toHaveClass(
    'oui:flex-wrap',
  );
});

it.each([
  [
    'Banner',
    <Banner key="b" tone="info" actions={<Button>Read</Button>}>
      Message
    </Banner>,
  ],
  [
    'InlineNotice',
    <InlineNotice key="i" action={<Button>Read</Button>}>
      Message
    </InlineNotice>,
  ],
  [
    'NotificationCard',
    <NotificationCard key="n" title="Message" actions={<Button>Read</Button>} />,
  ],
])('puts the action of a %s below a text with too little room', (_, element) => {
  render(element);
  const row = screen.getByRole('button').closest('.oui\\:flex-wrap');
  expect(row).toContainElement(screen.getByText('Message'));
  expect(row?.firstElementChild).toHaveClass('oui:basis-32');
});

it('keeps long content inside its box', () => {
  render(
    <>
      <CopyField value="https://example.com/a/long/address" className="field" />
      <Pagination page={1} totalPages={100000} onPageChange={noop} />
    </>,
  );
  expect(document.querySelector('.field')).toHaveClass('oui:max-w-full', 'oui:min-w-0');
  const last = screen.getByRole('button', { name: '100000' });
  expect(last).toHaveClass('oui:min-w-8');
  expect(last).not.toHaveClass('oui:size-8');
});

it('keeps the aria-label of a CircularProgress', () => {
  render(<CircularProgress value={40} aria-label="Upload" />);
  expect(screen.getByRole('progressbar', { name: 'Upload' })).toBeInTheDocument();
});

it('prints all of the content and the colors that carry a value', () => {
  const exact = 'oui:[print-color-adjust:exact]';
  const { container } = render(
    <>
      <CodeBlock code="const a = 1" maxHeight={100} />
      <TransferList items={[{ value: 'a', label: 'Read' }]} value={[]} onChange={noop} />
      <KanbanBoard className="board" columns={[]} cards={[]} />
      <FloatingActionButton aria-label="New" />
      <GradientText>Headline</GradientText>
      <StatusDot data-testid="dot" />
      <Meter className="meter" value={1} label="Disk" />
      <StatCard className="stat" label="Users" value={1} sparkline={[1, 2]} />
      <Timeline items={[{ id: '1', title: 'Shipped' }]} />
    </>,
  );
  expect(container.querySelector('pre')).toHaveClass(
    'oui:print:!max-h-none',
    'oui:print:whitespace-pre-wrap',
  );
  expect(screen.getByRole('group', { name: 'Available' })).toHaveClass('oui:print:max-h-none');
  expect(container.querySelector('.board')).toHaveClass('oui:print:flex-wrap');
  expect(screen.getByRole('button', { name: 'New' })).toHaveClass('oui:print:hidden');
  expect(screen.getByText('Headline')).toHaveClass(exact);
  expect(screen.getByTestId('dot')).toHaveClass(exact);
  expect(container.querySelector('.meter')).toHaveClass(exact);
  expect(container.querySelector('.stat')?.lastElementChild).toHaveClass(exact);
  expect(screen.getByText('Shipped').closest('li')?.firstElementChild).toHaveClass(exact);
});
