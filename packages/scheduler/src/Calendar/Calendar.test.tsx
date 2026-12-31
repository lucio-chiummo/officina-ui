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
