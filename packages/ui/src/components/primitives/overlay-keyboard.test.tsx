import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';

import { ColorPicker } from './ColorPicker';
import { DatePicker } from './DatePicker';
import { Drawer } from './Dialog';
import { List, ListItem, ListItemButton } from './List';
import { Modal } from './Modal';
import { Pagination } from './Pagination';
import { Popover } from './Popover';
import { TimePicker, type TimeValue } from './TimePicker';

const inModal = (children: React.ReactNode, onClose = vi.fn()) => {
  render(
    <Modal open title="Settings" onClose={onClose}>
      {children}
    </Modal>,
  );
  return onClose;
};

it('puts popups inside the Modal they belong to', async () => {
  inModal(
    <>
      <Popover trigger={<button type="button">More</button>}>Details</Popover>
      <ColorPicker value="#2563eb" onChange={vi.fn()} />
    </>,
  );
  const modal = screen.getByRole('dialog', { name: 'Settings' });
  await userEvent.click(screen.getByRole('button', { name: 'More' }));
  expect(within(modal).getByText('Details')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: /#2563eb/, expanded: false }));
  expect(within(modal).getByLabelText('Hex value')).toBeInTheDocument();
});

it('closes one layer with each Escape, wherever focus is', async () => {
  const onClose = inModal(
    <Popover trigger={<button type="button">More</button>}>
      <Popover trigger={<button type="button">Even more</button>}>Inner</Popover>
    </Popover>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'More' }));
  await userEvent.click(screen.getByRole('button', { name: 'Even more' }));
  screen.getByRole('button', { name: 'Close modal' }).focus();
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByText('Inner')).not.toBeInTheDocument();
  expect(screen.getByText('Even more')).toBeInTheDocument();
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByText('Even more')).not.toBeInTheDocument();
  expect(onClose).not.toHaveBeenCalled();
  await userEvent.keyboard('{Escape}');
  expect(onClose).toHaveBeenCalledOnce();
});

it('closes a Modal with a click outside it, but not when a drag ends there', async () => {
  const onClose = inModal(<p>Some text</p>);
  const outside = screen.getByRole('dialog').parentElement as HTMLElement;
  const user = userEvent.setup();
  await user.click(screen.getByText('Some text'));
  await user.pointer([
    { keys: '[MouseLeft>]', target: screen.getByText('Some text') },
    { target: outside },
    { keys: '[/MouseLeft]', target: outside },
  ]);
  expect(onClose).not.toHaveBeenCalled();
  await user.click(outside);
  expect(onClose).toHaveBeenCalledOnce();
});

it('names a DatePicker after its label and its date', () => {
  render(<DatePicker label="Due date" value={new Date(2026, 0, 1)} onChange={vi.fn()} />);
  expect(screen.getByLabelText('Due date')).toHaveAccessibleName('Due date Jan 1, 2026');
});

function Time({ hour12 = false }) {
  const [value, setValue] = useState<TimeValue>({ hours: 9, minutes: 30 });
  return (
    <>
      <TimePicker label="Start" hour12={hour12} value={value} onChange={setValue} />
      <output>{value.hours}</output>
    </>
  );
}

it('names a TimePicker after its label and its time', () => {
  render(<Time />);
  expect(screen.getByRole('button')).toHaveAccessibleName('Start: 09:30');
});

it('sets the afternoon with a 12-hour clock', async () => {
  render(<Time hour12 />);
  await userEvent.click(screen.getByRole('button', { name: 'Start: 09:30 AM' }));
  await userEvent.click(screen.getByRole('button', { name: 'PM' }));
  expect(screen.getByRole('status')).toHaveTextContent('21');
  expect(screen.getByRole('button', { name: 'Start: 09:30 PM' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'AM' }));
  expect(screen.getByRole('status')).toHaveTextContent('9');
});

it('keeps focus on Next at the last page of a Pagination', async () => {
  const onPageChange = vi.fn();
  const { rerender } = render(<Pagination page={1} totalPages={2} onPageChange={onPageChange} />);
  const next = screen.getByRole('button', { name: /next/i });
  await userEvent.click(next);
  expect(onPageChange).toHaveBeenCalledWith(2);
  rerender(<Pagination page={2} totalPages={2} onPageChange={onPageChange} />);
  expect(next).toHaveFocus();
  expect(next).toHaveAttribute('aria-disabled', 'true');
  await userEvent.keyboard('{Enter}');
  expect(onPageChange).toHaveBeenCalledOnce();
});

it('tells screen readers which list item is selected', () => {
  render(
    <List>
      <ListItem>
        <ListItemButton selected>Inbox</ListItemButton>
        <ListItemButton>Sent</ListItemButton>
      </ListItem>
    </List>,
  );
  expect(screen.getByRole('button', { current: true })).toHaveTextContent('Inbox');
});

it('works in the other dialogs too', async () => {
  const onClose = vi.fn();
  render(
    <Drawer open title="Settings" onClose={onClose}>
      <Popover trigger={<button type="button">More</button>}>
        <button type="button">Inside</button>
      </Popover>
    </Drawer>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'More' }));
  await userEvent.click(await screen.findByText('Inside'));
  expect(onClose).not.toHaveBeenCalled();
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByText('Inside')).not.toBeInTheDocument();
  expect(onClose).not.toHaveBeenCalled();
  await userEvent.keyboard('{Escape}');
  expect(onClose).toHaveBeenCalledOnce();
});
