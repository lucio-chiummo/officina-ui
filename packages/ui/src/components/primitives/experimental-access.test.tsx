import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState } from 'react';
import { expect, it, vi } from 'vitest';

import { OnboardingTour } from './OnboardingTour';
import { SpeedDial } from './SpeedDial';
import { Window } from './Window';

it('SpeedDial is a menu that gives focus back', async () => {
  const onClick = vi.fn();
  render(
    <SpeedDial
      actions={[
        { label: 'Create', onClick: vi.fn() },
        { label: 'Settings', onClick },
      ]}
    />,
  );
  const trigger = screen.getByRole('button', { name: 'Open actions' });
  await userEvent.click(trigger);
  expect(screen.getByRole('menuitem', { name: 'Create' })).toHaveFocus();
  await userEvent.keyboard('{ArrowDown}{Enter}');
  expect(onClick).toHaveBeenCalledOnce();
  expect(trigger).toHaveFocus();
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

it('Window takes focus, moves with the arrow keys, and gives focus back', async () => {
  function Example() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open
        </button>
        <Window open={open} onClose={() => setOpen(false)} title="Notes">
          Text
        </Window>
      </>
    );
  }
  render(<Example />);
  await userEvent.click(screen.getByRole('button', { name: 'Open' }));
  const frame = screen.getByRole('dialog', { name: 'Notes' });
  expect(frame).toHaveFocus();
  await userEvent.tab();
  await userEvent.keyboard('{ArrowRight}{Shift>}{ArrowUp}{/Shift}');
  expect(frame).toHaveStyle({ left: '90px', top: '30px' });
  await userEvent.keyboard('{Escape}');
  expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus();
});

it('OnboardingTour does not start again when the app renders, and closes once', async () => {
  const onClose = vi.fn();
  const tour = (title: string) => (
    <StrictMode>
      <OnboardingTour
        steps={[{ popover: { title } }, { popover: { title: 'Second' } }]}
        options={{ animate: false }}
        onClose={onClose}
      />
    </StrictMode>
  );
  const { rerender } = render(tour('First'));
  await screen.findByText('First');
  // Strict Mode mounts twice. That is not the user closing the tour.
  expect(onClose).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  await screen.findByText('Second');
  rerender(tour('First again'));
  expect(screen.getByText('Second')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Close' }));
  await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
});
