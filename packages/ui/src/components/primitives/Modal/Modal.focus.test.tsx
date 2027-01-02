import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { ConfirmDialog, Drawer, Sheet } from '../Dialog';
import { Spotlight } from '../Spotlight';
import { Modal } from './Modal';

function Harness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Title">
        <a href="#x">Link</a>
      </Modal>
    </>
  );
}

describe('Modal focus', () => {
  it('moves focus in, keeps Tab inside, and gives it back on close', () => {
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Open' });
    opener.focus();
    fireEvent.click(opener);
    const dialog = screen.getByRole('dialog');
    expect(dialog.contains(document.activeElement)).toBe(true);

    // From the last focusable element, Tab wraps to the first.
    screen.getByRole('link', { name: 'Link' }).focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close modal' }));
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Link' }));

    act(() => {
      fireEvent.keyDown(document, { key: 'Escape' });
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(opener);
  });
});

describe('Drawer and Sheet', () => {
  it.each([
    ['Drawer', Drawer],
    ['Sheet', Sheet],
  ])('%s has a close button', (_, Component) => {
    render(
      <Component open onClose={() => {}} title="Edit">
        Body
      </Component>,
    );
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });
});

describe('A dialog on top of a Modal', () => {
  it('keeps Tab to itself', async () => {
    const modals = (isAsking: boolean) => (
      <>
        <Modal open onClose={vi.fn()} title="Order">
          <button type="button">Save</button>
        </Modal>
        <Modal open={isAsking} onClose={vi.fn()} title="Discard?">
          <button type="button">Keep</button>
          <button type="button">Discard</button>
        </Modal>
      </>
    );
    const { rerender } = render(modals(false));
    rerender(modals(true));
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Keep' })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Discard' })).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Keep' })).toHaveFocus();

    rerender(modals(false));
    screen.getByRole('button', { name: 'Save' }).focus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Close modal' })).toHaveFocus();
  });

  it('is the one that Escape closes, also when it is a ConfirmDialog', async () => {
    const onModalClose = vi.fn();
    const onConfirmClose = vi.fn();
    const dialogs = (isAsking: boolean) => (
      <>
        <Modal open onClose={onModalClose} title="Order">
          <button type="button">Save</button>
        </Modal>
        <ConfirmDialog
          open={isAsking}
          onClose={onConfirmClose}
          onConfirm={vi.fn()}
          title="Discard?"
          description="Your changes are lost."
        />
      </>
    );
    const { rerender } = render(dialogs(false));
    rerender(dialogs(true));
    const cancel = await screen.findByRole('button', { name: 'Cancel' });
    act(() => cancel.focus());
    await userEvent.keyboard('{Escape}');
    expect(onConfirmClose).toHaveBeenCalled();
    expect(onModalClose).not.toHaveBeenCalled();
  });
});

it('Modal keeps Tab inside when it starts with radio buttons', async () => {
  render(
    <Modal open onClose={vi.fn()}>
      <input type="radio" name="size" aria-label="Small" />
      <input type="radio" name="size" aria-label="Large" defaultChecked />
      <button type="button">Save</button>
    </Modal>,
  );
  const large = screen.getByRole('radio', { name: 'Large' });
  expect(large).toHaveFocus();
  await userEvent.tab({ shift: true });
  expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus();
  await userEvent.tab();
  expect(large).toHaveFocus();
});

it.each([
  [
    'Modal',
    (open: boolean) => (
      <Modal open={open} onClose={vi.fn()}>
        Text
      </Modal>
    ),
  ],
  [
    'Spotlight',
    (open: boolean) => <Spotlight open={open} onOpenChange={vi.fn()} value="" onChange={vi.fn()} />,
  ],
])('The page does not scroll behind an open %s', (_, dialog) => {
  const { rerender } = render(dialog(true));
  expect(document.body.style.overflow).toBe('hidden');
  rerender(dialog(false));
  expect(document.body.style.overflow).toBe('');
});
