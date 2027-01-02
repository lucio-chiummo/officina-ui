import { act, fireEvent, render, screen } from '@testing-library/react';
import { flushSync } from 'react-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { Calendar } from './Calendar';
import { LONG_PRESS } from './drag';
import { Scheduler, type SchedulerEvent } from './Scheduler';

/** jsdom has no layout: every day of the month view is a square of 100 pixels. */
function rectOf(element: Element): DOMRect {
  const row = element.closest('.rbc-month-row');
  if (!row) return new DOMRect(0, 0, 700, 600);
  const top = [...document.querySelectorAll('.rbc-month-row')].indexOf(row) * 100;
  if (!element.matches('.rbc-day-bg')) return new DOMRect(0, top, 700, 100);
  const column = [...element.parentElement!.children].indexOf(element);
  return new DOMRect((element.closest('[dir="rtl"]') ? 6 - column : column) * 100, top, 100, 100);
}

// In a browser, React renders between its own listener and those of the calendar on the document.
const renderNow = () => flushSync(() => {});

const timeZone = process.env.TZ;
beforeEach(() => {
  document.body.addEventListener('mousedown', renderNow);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return rectOf(this);
  });
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return rectOf(this).width;
  });
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return rectOf(this).height;
  });
  document.elementFromPoint = () => document.querySelector('.rbc-month-view');
});
afterEach(() => {
  document.body.removeEventListener('mousedown', renderNow);
  vi.restoreAllMocks();
  Reflect.deleteProperty(document, 'elementFromPoint');
  if (timeZone === undefined) delete process.env.TZ;
  else process.env.TZ = timeZone;
});

const june = (day: number, hour = 0) => new Date(2026, 5, day, hour);
/** The middle of a day, with the first week in row 0. */
const at = (row: number, column: number) => {
  const [clientX, clientY] = [column * 100 + 50, row * 100 + 50];
  return { clientX, clientY, pageX: clientX, pageY: clientY };
};

function show(event: Partial<SchedulerEvent>, dir = 'ltr') {
  const onEventsChange = vi.fn<(events: SchedulerEvent[]) => void>();
  render(
    <div dir={dir}>
      <Scheduler
        events={[{ id: '1', title: 'Trip', ...event }]}
        onEventsChange={onEventsChange}
        defaultDate={event.start}
        defaultView="month"
      />
    </div>,
  );
  return {
    chip: screen.getAllByRole('button', { name: /^Trip/ })[0],
    moved: () => onEventsChange.mock.calls.map(([[{ start, end }]]) => [start, end]),
  };
}

// jsdom gives its mouse events no pageX, which the calendar reads.
function mouse(type: string, target: Element | Document, point: ReturnType<typeof at>) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, ...point });
  Object.defineProperties(event, { pageX: { value: point.pageX }, pageY: { value: point.pageY } });
  target.dispatchEvent(event);
}
function drag(chip: Element, from: ReturnType<typeof at>, to: ReturnType<typeof at>) {
  mouse('mousedown', chip, from);
  act(() => mouse('mousemove', document, to));
  act(() => mouse('mouseup', document.querySelector('.rbc-month-view')!, to));
}

it('moves an event of several days by as many days as the pointer', () => {
  const { chip, moved } = show({ start: june(9), end: june(12), allDay: true });
  // From Thursday, its last day, to the Thursday after.
  drag(chip, at(1, 4), at(2, 4));
  expect(moved()).toEqual([[june(16), june(19)]]);
});

it('keeps the times of an event of several days', () => {
  const { chip, moved } = show({ start: june(9, 15), end: june(11, 10) });
  drag(chip, at(1, 3), at(1, 4));
  expect(moved()).toEqual([[june(10, 15), june(12, 10)]]);
});

it('drops an event on the day under the pointer in right-to-left text', () => {
  const { chip, moved } = show({ start: june(9), end: june(10), allDay: true }, 'rtl');
  // Tuesday is the fifth day from the left, and Thursday the third.
  drag(chip, at(1, 4), at(2, 2));
  expect(moved()).toEqual([[june(18), june(19)]]);
});

it('tells Calendar about right-to-left text, unless the app does', () => {
  const calendar = (props: object) => (
    <div dir="rtl">
      <Calendar events={[]} views={['month']} {...props} />
    </div>
  );
  const { container, rerender } = render(calendar({}));
  expect(container.querySelector('.rbc-calendar')).toHaveClass('rbc-rtl');
  rerender(calendar({ rtl: false }));
  expect(container.querySelector('.rbc-calendar')).not.toHaveClass('rbc-rtl');
});

it('keeps the number of days of an event over the change from summer time', () => {
  process.env.TZ = 'Europe/Berlin';
  const october = (day: number) => new Date(2026, 9, day);
  const { chip, moved } = show({ start: october(24), end: october(26), allDay: true });
  drag(chip, at(3, 6), at(2, 2));
  expect(moved()).toEqual([[october(13), october(15)]]);
});

it('moves an event with a finger, after a long press', async () => {
  const { chip, moved } = show({ start: june(9), end: june(10), allDay: true });
  const touch = (point: ReturnType<typeof at>) => ({ touches: [point], changedTouches: [point] });
  const press = () =>
    act(() => new Promise<void>((resolve) => setTimeout(resolve, LONG_PRESS + 50)));

  // A finger that moves at once scrolls the page.
  fireEvent.touchStart(chip, touch(at(1, 2)));
  fireEvent.touchMove(chip, touch(at(2, 3)));
  await press();
  fireEvent.touchEnd(chip, { touches: [], changedTouches: [at(2, 3)] });
  expect(moved()).toEqual([]);

  fireEvent.touchStart(chip, touch(at(1, 2)));
  await press();
  fireEvent.touchMove(chip, touch(at(2, 3)));
  fireEvent.touchEnd(chip, { touches: [], changedTouches: [at(2, 3)] });
  expect(moved()).toEqual([[june(17), june(18)]]);
});
