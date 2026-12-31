import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { Scheduler, type SchedulerEvent } from './Scheduler';

describe('Scheduler', () => {
  const events: SchedulerEvent[] = [
    {
      id: 'e1',
      title: 'Design review',
      start: new Date(2026, 5, 10, 10, 0),
      end: new Date(2026, 5, 10, 11, 0),
    },
  ];

  it('renders the calendar with the event', () => {
    render(
      <Scheduler
        events={events}
        onEventsChange={vi.fn()}
        defaultView="week"
        defaultDate={new Date(2026, 5, 10)}
      />,
    );
    expect(screen.getByText('Design review')).toBeInTheDocument();
  });

  it('renders month view toolbar buttons', () => {
    render(
      <Scheduler
        events={[]}
        onEventsChange={vi.fn()}
        defaultView="month"
        defaultDate={new Date(2026, 5, 10)}
      />,
    );
    expect(screen.getByRole('button', { name: /today/i })).toBeInTheDocument();
  });
});
