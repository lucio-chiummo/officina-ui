import type { ComponentType } from 'react';
import type { EventInteractionArgs } from 'react-big-calendar/lib/addons/dragAndDrop';

import { render } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { Scheduler, type SchedulerEvent } from './Scheduler';

type Drop = (args: EventInteractionArgs<SchedulerEvent>) => void;
const calendar = vi.hoisted((): { drop?: Drop; resize?: Drop } => ({}));

// jsdom has no layout, which dragging needs.
vi.mock('react-big-calendar/lib/addons/dragAndDrop', () => ({
  default:
    (Calendar: ComponentType<object>) => (props: { onEventDrop: Drop; onEventResize: Drop }) => {
      calendar.drop = props.onEventDrop;
      calendar.resize = props.onEventResize;
      return <Calendar {...props} />;
    },
}));

const at = (day: number, hour = 0) => new Date(2026, 5, day, hour);
const meeting: SchedulerEvent = { id: '1', title: 'Meeting', start: at(10, 9), end: at(10, 10) };
const holiday: SchedulerEvent = {
  id: '1',
  title: 'Holiday',
  start: at(10),
  end: at(10),
  allDay: true,
};
const trip: SchedulerEvent = { id: '1', title: 'Trip', start: at(10, 9), end: at(12, 9) };

function move(
  event: SchedulerEvent,
  args: { start: Date; end: Date; isAllDay?: boolean },
  { view = 'week', how = 'drop' }: { view?: 'week' | 'month'; how?: 'drop' | 'resize' } = {},
) {
  const onEventsChange = vi.fn<(events: SchedulerEvent[]) => void>();
  render(
    <Scheduler
      events={[event]}
      onEventsChange={onEventsChange}
      defaultDate={at(10)}
      defaultView={view}
    />,
  );
  calendar[how]!({ event, ...args });
  return onEventsChange.mock.calls[0][0][0];
}

it('makes an event last all day when it is dropped on the row for those', () => {
  const args = { start: at(11), end: at(11, 1), isAllDay: true };
  expect(move(meeting, args)).toMatchObject({ allDay: true, start: at(11) });
  // This one is in that row already, with its times.
  expect(move(trip, { start: at(11, 9), end: at(13, 9), isAllDay: true })).not.toHaveProperty(
    'allDay',
  );
});

it('gives an all-day event an hour when it is dropped on a time', () => {
  expect(move(holiday, { start: at(11, 14), end: at(12, 14) })).toMatchObject({
    allDay: false,
    start: at(11, 14),
    end: at(11, 15),
  });
});

it('keeps all-day events as they are in the month view, and when resized', () => {
  const args = { start: at(11), end: at(12) };
  expect(move(holiday, args, { view: 'month' })).toMatchObject({ allDay: true, end: at(12) });
  expect(move(holiday, args, { how: 'resize' })).toMatchObject({ allDay: true, end: at(12) });
});
