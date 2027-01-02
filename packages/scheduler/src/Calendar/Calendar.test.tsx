import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { Calendar } from './Calendar';

it('renders Calendar events', () => {
  render(
    <Calendar
      defaultDate={new Date(2026, 4, 10)}
      events={[
        {
          title: 'Launch review',
          start: new Date(2026, 4, 10, 9),
          end: new Date(2026, 4, 10, 10),
        },
      ]}
    />,
  );

  expect(screen.getByText('Launch review')).toBeInTheDocument();
});

it('formats dates in the locale it is given', async () => {
  const { de } = await import('date-fns/locale/de');
  render(
    <Calendar defaultDate={new Date(2026, 4, 10)} defaultView="month" locale={de} events={[]} />,
  );
  expect(screen.getByText('Mai 2026')).toBeInTheDocument();
});

it('opens on today when its date is invalid', () => {
  render(<Calendar defaultDate={new Date('')} defaultView="month" events={[]} />);
  expect(screen.getByText(String(new Date().getFullYear()), { exact: false })).toBeInTheDocument();
});
