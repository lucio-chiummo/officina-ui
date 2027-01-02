import { act, screen } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';

import { Scheduler } from './Scheduler';

const timeZone = process.env.TZ;
afterEach(() => {
  if (timeZone === undefined) delete process.env.TZ;
  else process.env.TZ = timeZone;
});

it('hydrates when the server is in another time zone', () => {
  const start = new Date('2026-06-10T20:30:00Z');
  const scheduler = (
    <Scheduler
      defaultDate={start}
      defaultView="day"
      onEventsChange={vi.fn()}
      events={[{ id: '1', title: 'Call', start, end: new Date('2026-06-10T21:30:00Z') }]}
    />
  );
  const host = document.createElement('div');
  document.body.append(host);
  process.env.TZ = 'UTC';
  host.innerHTML = renderToString(scheduler);
  process.env.TZ = 'Pacific/Kiritimati';
  const onRecoverableError = vi.fn();
  act(() => {
    hydrateRoot(host, scheduler, { onRecoverableError });
  });
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(screen.getByText('Thursday Jun 11')).toBeInTheDocument();
  host.remove();
});
