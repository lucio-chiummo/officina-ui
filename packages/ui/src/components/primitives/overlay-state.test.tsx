import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Accordion } from './Accordion';
import { ActionSheet } from './ActionSheet';
import { ContextMenu } from './ContextMenu';
import { ConfirmDialog, Drawer, Sheet } from './Dialog';
import { Dropdown } from './Dropdown';
import { KanbanBoard } from './KanbanBoard';
import { Modal } from './Modal';
import { Pagination } from './Pagination';
import { Popover } from './Popover';
import { SortableList } from './SortableList';
import { Tabs } from './Tabs';
import { Window } from './Window';
import { Wizard } from './Wizard';

/** A button that opens something, and the thing it opens. */
function Opener({ children }: { children: (open: boolean, close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      {children(open, () => setOpen(false))}
    </>
  );
}

/** Long enough for the frames in which Headless UI moves the focus. */
const frames = () => act(() => new Promise((resolve) => setTimeout(resolve, 120)));

afterEach(() => {
  vi.restoreAllMocks();
});

/** Headless UI closes a dialog without a size, which is every one in jsdom. */
const giveElementsASize = () =>
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 100));

describe('A field with autoFocus', () => {
  it.each([
    ['Modal', Modal],
    ['Window', Window],
  ])('has the focus in a %s, which gives it back on closing', async (_, Component) => {
    render(
      <StrictMode>
        <Opener>
          {(open, close) => (
            <Component open={open} onClose={close} title="Edit">
              {/* eslint-disable-next-line jsx-a11y/no-autofocus -- what this test is about */}
              <input aria-label="Name" autoFocus />
            </Component>
          )}
        </Opener>
      </StrictMode>,
    );
    const opener = screen.getByRole('button', { name: 'Open' });
    await userEvent.click(opener);
    if (Component === Modal) expect(screen.getByLabelText('Name')).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });
});

describe('A dialog opened from a Dropdown', () => {
  function FromMenu({ dialog }: { dialog: (open: boolean, close: () => void) => ReactNode }) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Dropdown
          trigger="Actions"
          sections={[{ items: [{ label: 'Edit', onClick: () => setOpen(true) }] }]}
        />
        {dialog(open, () => setOpen(false))}
      </>
    );
  }

  it('gives the focus back to the button of the menu', async () => {
    render(
      <FromMenu
        dialog={(open, close) => (
          <Modal open={open} onClose={close} title="Edit">
            Body
          </Modal>
        )}
      />,
    );
    const button = screen.getByRole('button', { name: 'Actions' });
    button.focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Edit' }));
    await frames();
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement);
    await userEvent.keyboard('{Escape}');
    expect(button).toHaveFocus();
  });

  it('keeps the focus when it is on the panel of the dialog', async () => {
    render(
      <FromMenu
        dialog={(open, close) => (
          <Window open={open} onClose={close} title="Edit">
            Body
          </Window>
        )}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Actions' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Edit' }));
    await frames();
    expect(screen.getByRole('dialog', { name: 'Edit' })).toHaveFocus();
  });
});

describe('A dialog that the app keeps open', () => {
  it.each([
    ['Drawer', 'Close'],
    ['ConfirmDialog', 'Cancel'],
  ])('%s asks to close again', async (name, button) => {
    giveElementsASize();
    const onClose = vi.fn();
    render(
      name === 'Drawer' ? (
        <Drawer open onClose={onClose} title="Edit">
          Body
        </Drawer>
      ) : (
        <ConfirmDialog open onClose={onClose} onConfirm={vi.fn()} title="T" description="D" />
      ),
    );
    await frames();
    onClose.mockClear();
    await userEvent.click(screen.getByRole('button', { name: button }));
    await frames();
    await userEvent.click(screen.getByRole('button', { name: button }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

it.each([
  ['Drawer', 'Close'],
  ['ConfirmDialog', 'Cancel'],
])('%s can be closed each time it opens', async (name, button) => {
  giveElementsASize();
  render(
    <Opener>
      {(open, close) =>
        name === 'Drawer' ? (
          <Drawer open={open} onClose={close} title="Edit">
            Body
          </Drawer>
        ) : (
          <ConfirmDialog
            open={open}
            onClose={close}
            onConfirm={vi.fn()}
            title="T"
            description="D"
          />
        )
      }
    </Opener>,
  );
  for (let time = 0; time < 2; time += 1) {
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    await frames();
    await userEvent.click(screen.getByRole('button', { name: button }));
    await waitFor(() => expect(screen.queryByText(/^(Body|D)$/)).not.toBeInTheDocument());
  }
});

it('ConfirmDialog asks for the name again after the app closed it', async () => {
  const dialog = (open: boolean) => (
    <ConfirmDialog
      open={open}
      onClose={vi.fn()}
      onConfirm={vi.fn()}
      title="Delete"
      description="D"
      typeToConfirm="prod"
    />
  );
  const { rerender } = render(dialog(true));
  await userEvent.type(screen.getByRole('textbox'), 'prod');
  expect(screen.getByRole('button', { name: 'Confirm' })).toBeEnabled();
  rerender(dialog(false));
  await waitFor(() => expect(screen.queryByRole('textbox')).not.toBeInTheDocument());
  rerender(dialog(true));
  expect(await screen.findByRole('textbox')).toHaveValue('');
  expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled();
});

describe('Dialogs with more content than fits', () => {
  // jsdom has no layout, so these look for what makes the content scroll.
  it('Sheet and ActionSheet scroll their content, ConfirmDialog as a whole', () => {
    const { unmount } = render(
      <Sheet open onClose={vi.fn()} title="Terms">
        <p>Long text</p>
      </Sheet>,
    );
    const body = screen.getByText('Long text').parentElement;
    expect(body).toHaveClass('oui:min-h-0', 'oui:overflow-y-auto');
    expect(body?.parentElement).toHaveClass('oui:flex', 'oui:flex-col');
    unmount();

    const sheet = render(
      <ActionSheet open onClose={vi.fn()} actions={[{ label: 'Share', onSelect: vi.fn() }]} />,
    );
    const list = screen.getByRole('button', { name: 'Share' }).parentElement;
    expect(list).toHaveClass('oui:min-h-0', 'oui:overflow-y-auto');
    expect(list?.parentElement).toHaveClass('oui:flex', 'oui:flex-col', 'oui:max-h-full');
    sheet.unmount();

    render(<ConfirmDialog open onClose={vi.fn()} onConfirm={vi.fn()} title="T" description="D" />);
    expect(screen.getByText('D').parentElement).toHaveClass(
      'oui:max-h-full',
      'oui:overflow-y-auto',
    );
  });
});

it('An action of an ActionSheet can open the sheet again with other actions', async () => {
  giveElementsASize();
  function Harness() {
    const [shown, setShown] = useState<'main' | 'more' | null>('main');
    return (
      <ActionSheet
        open={shown !== null}
        onClose={() => setShown(null)}
        actions={[
          shown === 'more'
            ? { label: 'Archive', onSelect: vi.fn() }
            : { label: 'More', onSelect: () => setShown('more') },
        ]}
      />
    );
  }
  render(<Harness />);
  await userEvent.click(screen.getByRole('button', { name: 'More' }));
  expect(screen.getByRole('button', { name: 'Archive' })).toBeInTheDocument();
});

describe('ContextMenu', () => {
  const rightClick = (text: string) => fireEvent.contextMenu(screen.getByText(text));

  it('closes when the menu of another region opens', () => {
    render(
      <>
        <ContextMenu items={[{ label: 'Rename first' }]}>First</ContextMenu>
        <ContextMenu items={[{ label: 'Rename second' }]}>Second</ContextMenu>
      </>,
    );
    rightClick('First');
    rightClick('Second');
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'Rename second',
    ]);
  });

  it('opens one menu for a region inside another', () => {
    render(
      <ContextMenu items={[{ label: 'New file' }]}>
        <p>Folder</p>
        <ContextMenu items={[{ label: 'Rename' }]}>File</ContextMenu>
      </ContextMenu>,
    );
    rightClick('Folder');
    expect(screen.getByRole('menuitem')).toHaveTextContent('New file');
    rightClick('File');
    expect(screen.getByRole('menuitem')).toHaveTextContent('Rename');
    rightClick('Folder');
    expect(screen.getByRole('menuitem')).toHaveTextContent('New file');
  });

  it('is not placed in the region, whose transform would move it, but stays in a Modal', () => {
    const region = (
      <div data-testid="row" style={{ transform: 'translateY(400px)' }}>
        <ContextMenu items={[{ label: 'Rename' }]}>File</ContextMenu>
      </div>
    );
    const { unmount } = render(region);
    rightClick('File');
    expect(screen.getByTestId('row')).not.toContainElement(screen.getByRole('menu'));
    expect(screen.getByRole('menu')).toHaveFocus();
    unmount();

    render(
      <Modal open onClose={vi.fn()} title="Files">
        {region}
      </Modal>,
    );
    rightClick('File');
    expect(screen.getByRole('dialog')).toContainElement(screen.getByRole('menu'));
    expect(screen.getByTestId('row')).not.toContainElement(screen.getByRole('menu'));
  });
});

it('A ContextMenu in a Popover leaves it open', async () => {
  const onRename = vi.fn();
  render(
    <Popover trigger={<button type="button">Files</button>}>
      <ContextMenu items={[{ label: 'Rename', onClick: onRename }]}>
        <button type="button">File</button>
      </ContextMenu>
    </Popover>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Files' }));
  const file = screen.getByRole('button', { name: 'File' });
  file.focus();
  fireEvent.contextMenu(file);
  await frames();
  await userEvent.click(screen.getByRole('menuitem', { name: 'Rename' }));
  expect(onRename).toHaveBeenCalledTimes(1);
  expect(file).toHaveFocus();
});

it('Escape closes the Window with the focus, not the one opened last', async () => {
  const onCloseFirst = vi.fn();
  const onCloseSecond = vi.fn();
  render(
    <>
      <Window open onClose={onCloseFirst} title="First">
        <input aria-label="Note" />
      </Window>
      <Window open onClose={onCloseSecond} title="Second">
        Body
      </Window>
    </>,
  );
  await userEvent.click(screen.getByLabelText('Note'));
  await userEvent.keyboard('{Escape}');
  expect(onCloseFirst).toHaveBeenCalledTimes(1);
  expect(onCloseSecond).not.toHaveBeenCalled();
});

describe('Items that change', () => {
  const tabs = (labels: string[], disabled?: string) =>
    labels.map((label) => ({
      label,
      content: `Content of ${label}`,
      disabled: label === disabled,
    }));

  it('Tabs stays on its tab when one before it goes, and on the next one when it goes', async () => {
    const { rerender } = render(<Tabs items={tabs(['A', 'B', 'C', 'D'])} defaultIndex={1} />);
    const shows = (label: string) =>
      expect(screen.getByRole('tabpanel')).toHaveTextContent(`Content of ${label}`);
    shows('B');
    rerender(<Tabs items={tabs(['B', 'C', 'D'])} />);
    shows('B');
    rerender(<Tabs items={tabs(['New', 'B', 'C', 'D'])} />);
    shows('B');
    await userEvent.click(screen.getByRole('tab', { name: 'C' }));
    rerender(<Tabs items={tabs(['B', 'C', 'D'])} />);
    shows('C');
    rerender(<Tabs items={tabs(['B', 'D'])} />);
    shows('D');
  });

  it('Tabs still starts on a tab that can be used', () => {
    render(<Tabs items={tabs(['A', 'B'], 'A')} />);
    expect(screen.getByRole('tab', { name: 'B' })).toHaveAttribute('aria-selected', 'true');
  });

  it('Accordion keeps one item open when another is added above it', () => {
    const items = (ids: string[]) => ids.map((id) => ({ id, title: id, content: `In ${id}` }));
    const { rerender } = render(<Accordion allowMultiple={false} items={[]} />);
    rerender(<Accordion allowMultiple={false} items={items(['A', 'B'])} />);
    rerender(<Accordion allowMultiple={false} items={items(['New', 'A', 'B'])} />);
    const open = screen.getAllByRole('button', { expanded: true });
    expect(open.map((button) => button.textContent)).toEqual(['A']);
  });

  it('Wizard stays on its step when one before it goes', async () => {
    const steps = (ids: string[]) => ids.map((id) => ({ id, label: id, content: `Fill ${id}` }));
    const { rerender } = render(<Wizard steps={steps(['Login', 'Address', 'Pay'])} />);
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Fill Address')).toBeInTheDocument();
    rerender(<Wizard steps={steps(['Address', 'Pay'])} />);
    expect(screen.getByText('Fill Address')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Fill Pay')).toBeInTheDocument();
  });

  it('Pagination goes back to a page that exists', async () => {
    const onPageChange = vi.fn();
    render(<Pagination page={9} totalPages={3} onPageChange={onPageChange} />);
    const [previous] = within(screen.getByRole('navigation')).getAllByRole('button');
    await userEvent.click(previous!);
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  const pickUp = async () => {
    screen.getAllByRole('button')[0]?.focus();
    await userEvent.keyboard(' ');
    await frames();
  };
  const drop = async () => {
    await frames();
    fireEvent.keyDown(document, { code: 'Space' });
    await frames();
  };

  it('SortableList changes nothing when the picked up item is gone', async () => {
    const onChange = vi.fn();
    const list = (ids: string[]) => (
      <SortableList
        items={ids.map((id) => ({ id }))}
        onChange={onChange}
        renderItem={({ id }) => id}
      />
    );
    const { rerender } = render(list(['a', 'b', 'c', 'd']));
    await pickUp();
    rerender(list(['b', 'c', 'd']));
    await drop();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('KanbanBoard moves no card that is gone', async () => {
    const onMoveCard = vi.fn();
    const board = (cards: string[]) => (
      <KanbanBoard
        columns={[
          { id: 'todo', title: 'To do' },
          { id: 'done', title: 'Done' },
        ]}
        cards={cards.map((id) => ({ id, columnId: 'todo', content: id }))}
        onMoveCard={onMoveCard}
      />
    );
    const view = render(board(['a', 'b']));
    await pickUp();
    view.rerender(board(['b']));
    await drop();
    expect(onMoveCard).not.toHaveBeenCalled();
  });
});
