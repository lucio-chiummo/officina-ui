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

describe('empty slots', () => {
  const slot = (name: RegExp) => screen.getByRole('button', { name });
  const show = (props: Partial<React.ComponentProps<typeof Scheduler>> = {}) => {
    const onSlotSelect = vi.fn();
    const ui = (
      <Scheduler
        events={[]}
        onEventsChange={vi.fn()}
        onSlotSelect={onSlotSelect}
        defaultDate={day}
        {...props}
      />
    );
    return { onSlotSelect, ...render(ui) };
  };

  it('are one tab stop, and the arrow keys move between them', async () => {
    const { onSlotSelect } = show();
    slot(/^Select .*9:00 AM$/).focus();
    await userEvent.keyboard('{Home}{ArrowDown}{ArrowLeft>9}{/ArrowLeft}{ArrowRight}');
    expect(screen.getAllByRole('button', { name: /^Select / })).toHaveLength(1);
    expect(slot(/^Select Monday, June 8th, 2026.*12:30 AM$/)).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onSlotSelect).toHaveBeenCalledExactlyOnceWith({
      start: new Date(2026, 5, 8, 0, 30),
      end: new Date(2026, 5, 8, 1),
    });
  });

  it('are days in the month view, and keep the time for the other views', async () => {
    const { onSlotSelect } = show({ defaultView: 'month' });
    (await screen.findByRole('button', { name: /^Select / })).focus();
    await userEvent.keyboard('{ArrowLeft>45}{/ArrowLeft}{ArrowDown}{ArrowRight} ');
    // The first day shown is Sunday 31 May.
    expect(onSlotSelect).toHaveBeenCalledExactlyOnceWith({
      start: new Date(2026, 5, 8),
      end: new Date(2026, 5, 9),
    });
    await userEvent.click(screen.getByRole('button', { name: 'Week' }));
    expect(slot(/^Select Monday, June 8th, 2026.*9:00 AM$/)).toBeInTheDocument();
  });

  it('name their resource', async () => {
    const { onSlotSelect } = show({
      defaultView: 'day',
      resources: [
        { id: 'a', title: 'Room A' },
        { id: 'b', title: 'Room B' },
      ],
    });
    slot(/Room A$/).focus();
    await userEvent.keyboard('{ArrowRight}{Enter}');
    expect(slot(/Room B$/)).toHaveFocus();
    expect(onSlotSelect.mock.calls[0]?.[0]).toMatchObject({ resourceId: 'b' });
  });

  it('start at a free one, and keep the focus when an event takes it', async () => {
    // Opens on today, where the first slot is at 9:00 unless an event is there.
    const today = (hour: number) => new Date(new Date().setHours(hour, 0, 0, 0));
    const taken = { ...review, start: today(9), end: today(11) };
    const props = { defaultDate: today(0), onEventsChange: vi.fn(), onSlotSelect: vi.fn() };
    const { rerender } = render(<Scheduler events={[taken]} {...props} />);
    const free = slot(/^Select .*8:30 AM$/);
    free.focus();
    await userEvent.keyboard('{Enter}');
    rerender(
      <Scheduler
        events={[taken, { ...taken, id: 'e2', start: today(8), end: today(9) }]}
        {...props}
      />,
    );
    expect(free).toHaveFocus();
    expect(free).toHaveAttribute('tabindex', '0');
  });

  it('are no tab stops when they cannot be chosen', () => {
    show({ readOnly: true });
    expect(screen.queryByRole('button', { name: /^Select / })).not.toBeInTheDocument();
  });
});
