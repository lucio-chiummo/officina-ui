import { act, screen } from '@testing-library/react';
import { type ReactElement } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { AnimatedNumber } from './AnimatedNumber';
import { DatePicker, DateRangePicker, MultiViewCalendar } from './DatePicker';
import { GanttChart } from './GanttChart';
import { DateTimePicker } from './TimePicker';

/** Evening of June 10 in London, and already June 11 on Kiritimati, 14 hours ahead of UTC. */
const moment = new Date('2026-06-10T20:30:00Z');
const noop = vi.fn();
const timeZone = process.env.TZ;
let host: HTMLDivElement;

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
});
afterEach(() => {
  if (timeZone === undefined) delete process.env.TZ;
  else process.env.TZ = timeZone;
  vi.restoreAllMocks();
  vi.useRealTimers();
  host.remove();
});

/** Renders it on a server in London and takes it over in a browser on Kiritimati. */
function hydrate(element: ReactElement, before = () => undefined as void) {
  process.env.TZ = 'UTC';
  host.innerHTML = renderToString(element);
  process.env.TZ = 'Pacific/Kiritimati';
  before();
  const onRecoverableError = vi.fn();
  act(() => {
    hydrateRoot(host, element, { onRecoverableError });
  });
  expect(onRecoverableError).not.toHaveBeenCalled();
}

it('DatePicker shows and sends the day of the browser', () => {
  hydrate(
    <form>
      <DatePicker name="day" label="Day" value={moment} onChange={noop} />
    </form>,
  );
  expect(screen.getByRole('button', { name: 'Day Jun 11, 2026' })).toBeInTheDocument();
  expect(new FormData(host.querySelector('form')!).get('day')).toBe('2026-06-11');
});

it('DateRangePicker shows the days of the browser', () => {
  hydrate(<DateRangePicker value={{ from: moment, to: undefined }} onChange={noop} />);
  expect(screen.getByRole('button')).toHaveTextContent('Jun 11, 2026');
});

it('DateTimePicker shows and names the time of the browser', () => {
  hydrate(<DateTimePicker value={moment} onChange={noop} />);
  expect(screen.getByRole('button', { name: /10:30/ })).toHaveTextContent('10:30');
});

it('GanttChart shows the days of the browser', () => {
  hydrate(<GanttChart items={[{ id: '1', label: 'Plan', start: moment, end: moment }]} />);
  expect(host).toHaveTextContent('Jun 11 - 1 day');
});

it('MultiViewCalendar marks the day of the browser as today', () => {
  vi.useFakeTimers({ now: moment, toFake: ['Date'] });
  hydrate(<MultiViewCalendar value={undefined} onChange={noop} months={1} />);
  expect(host.querySelector('[data-today]')).toHaveTextContent('11');
});

it('AnimatedNumber writes the number in the language of the browser', () => {
  const inGerman = (value: number) => new Intl.NumberFormat('de').format(value);
  hydrate(<AnimatedNumber value={8421} />, () => {
    vi.spyOn(Number.prototype, 'toLocaleString').mockImplementation(function (this: number) {
      return inGerman(Number(this));
    });
  });
  expect(screen.getByRole('status')).toHaveTextContent('8.421');
});
