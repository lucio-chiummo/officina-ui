import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { Calendar } from './Calendar';
import { Scheduler, type SchedulerEvent } from './Scheduler';

// Missing in jsdom. react-big-calendar asks it on mouse events.
beforeAll(() => void Object.assign(document, { elementFromPoint: () => null }));

const at = (hour: number) => new Date(2026, 5, 10, hour);
const review: SchedulerEvent = { id: 'e1', title: 'Design review', start: at(10), end: at(11) };
const day = new Date(2026, 5, 10);

describe.each(['week', 'day', 'month', 'agenda'] as const)(
  'Scheduler events in the %s view',
  (view) => {
    it('open with Enter and Space', async () => {
      const onEventClick = vi.fn();
      render(
        <Scheduler
          events={[review]}
          onEventsChange={vi.fn()}
          onEventClick={onEventClick}
          defaultView={view}
          defaultDate={day}
        />,
      );
      const event = screen.getByRole('button', { name: /^Design review/ });
      event.focus();
      expect(event).toHaveFocus();
      await userEvent.keyboard('{Enter}');
      expect(onEventClick).toHaveBeenCalledOnce();
      expect(onEventClick.mock.calls[0]?.[0]).toMatchObject({ id: 'e1' });
      await userEvent.keyboard(' ');
      expect(onEventClick).toHaveBeenCalledTimes(2);
    });
  },
);

it.each(['week', 'month'] as const)('lets a click on an event finish in the %s view', (view) => {
  render(
    <Scheduler events={[review]} onEventsChange={vi.fn()} defaultView={view} defaultDate={day} />,
  );
  const event = screen.getByRole('button', { name: /^Design review/ });
  // Starts a drag, which renders the calendar again.
  fireEvent.mouseDown(event, { button: 0 });
  expect(event).toBeInTheDocument();
});

it('puts month events in cells of their table row', () => {
  render(<Calendar events={[review]} defaultDate={day} />);
  const event = screen.getByRole('button', { name: /^Design review/ });
  expect(event.closest('[role="cell"]')?.closest('[role="row"]')).toBeInTheDocument();
});

it('says when an event is', () => {
  render(<Calendar events={[review]} defaultDate={day} />);
  expect(screen.getByRole('button', { name: /^Design review, Jun 10, 2026, 10:00/ })).toBeVisible();
});

it('keeps the handlers and components an app passes to Calendar', async () => {
  const onKeyPressEvent = vi.fn();
  const onSelectEvent = vi.fn();
  render(
    <Calendar
      events={[review]}
      defaultDate={day}
      onKeyPressEvent={onKeyPressEvent}
      onSelectEvent={onSelectEvent}
      components={{
        eventWrapper: (props) => (
          <section aria-label="Mine">{(props as { children?: React.ReactNode }).children}</section>
        ),
      }}
    />,
  );
  within(screen.getByRole('region', { name: 'Mine' }))
    .getByText('Design review')
    .parentElement?.focus();
  await userEvent.keyboard('{Enter}');
  expect(onKeyPressEvent).toHaveBeenCalledOnce();
  expect(onSelectEvent).toHaveBeenCalledOnce();
});

describe('the popup of hidden events', () => {
  // jsdom lays nothing out. react-big-calendar measures how many events fit into a day.
  beforeEach(() => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 50, 50));
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('takes the focus, and gives it back on Escape', async () => {
    const events = Array.from({ length: 6 }, (_, i) => ({
      ...review,
      id: `e${String(i)}`,
      title: `Event ${String(i)}`,
    }));
    render(
      <Scheduler events={events} onEventsChange={vi.fn()} defaultView="month" defaultDate={day} />,
    );
    const more = await screen.findByRole('button', { name: /more$/ });
    more.focus();
    await userEvent.keyboard('{Enter}');
    const dialog = await screen.findByRole('dialog', { name: /Jun/ });
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: /^Event 0/ })).toHaveFocus(),
    );
    expect(within(dialog).queryByRole('cell')).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(more).toHaveFocus();
  });
});
