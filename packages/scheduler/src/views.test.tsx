import { render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';

import { Calendar } from './Calendar';
import { Scheduler } from './Scheduler';

it('Scheduler opens on the first view when the default one is not among them', () => {
  const { container } = render(
    <Scheduler events={[]} onEventsChange={vi.fn()} views={['month', 'agenda']} />,
  );
  expect(container.querySelector('.rbc-month-view')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Month' })).toHaveClass('rbc-active');
});

it('Calendar does so too', () => {
  const { container, unmount } = render(<Calendar views={['week', 'day']} />);
  expect(container.querySelector('.rbc-time-view')).toBeInTheDocument();
  unmount();
  const other = render(<Calendar views={{ month: false, agenda: true }} />);
  expect(other.container.querySelector('.rbc-agenda-view')).toBeInTheDocument();
  other.unmount();
  const all = render(<Calendar defaultView="week" />);
  expect(all.container.querySelector('.rbc-time-view')).toBeInTheDocument();
});

it('keeps events below the top of their slot, or a drag to another day changes the time', () => {
  // jsdom has no layout to drag in. In a browser, events at 1, 2, 4, 8 and 16 o'clock lost 30 minutes.
  const css = readFileSync(`${import.meta.dirname}/big-calendar-theme.css`, 'utf8');
  expect(css).toMatch(/\.rbc-day-slot \.rbc-event \{\s*margin-top: 1px;/);
});
