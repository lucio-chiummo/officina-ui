import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { ConfirmDialog } from './Dialog';
import { Dropdown } from './Dropdown';

/** Two clicks on the same element: it stays there while it fades out. */
const doubleClick = (element: HTMLElement) =>
  // In one act, so that nothing is removed between them.
  act(() => {
    fireEvent.click(element);
    fireEvent.click(element);
  });

it('ConfirmDialog confirms once', () => {
  const onConfirm = vi.fn();
  render(
    <ConfirmDialog
      open
      onClose={vi.fn()}
      onConfirm={onConfirm}
      title="Delete?"
      description="It is gone then."
    />,
  );
  doubleClick(screen.getByRole('button', { name: 'Confirm' }));
  expect(onConfirm).toHaveBeenCalledOnce();
});

it('Dropdown runs an action once, and again when its menu is opened again', async () => {
  // jsdom lays nothing out, and Headless UI closes a menu that has no size.
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 100));
  const onClick = vi.fn();
  render(<Dropdown trigger="More" sections={[{ items: [{ label: 'Copy', onClick }] }]} />);
  await userEvent.click(screen.getByRole('button', { name: 'More' }));
  doubleClick(await screen.findByText('Copy'));
  expect(onClick).toHaveBeenCalledOnce();
  await userEvent.click(screen.getByRole('button', { name: 'More' }));
  await userEvent.click(await screen.findByText('Copy'));
  expect(onClick).toHaveBeenCalledTimes(2);
});
