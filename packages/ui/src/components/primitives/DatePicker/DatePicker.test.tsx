import { render, screen } from '@testing-library/react';
import { de } from 'date-fns/locale/de';
import { describe, expect, it } from 'vitest';

import { DatePicker } from './DatePicker';

describe('DatePicker', () => {
  // Shortly after local midnight, the UTC date can still be the day before.
  const newYear = new Date(2026, 0, 1, 0, 30);

  it('shows the local date', () => {
    render(<DatePicker value={newYear} onChange={() => {}} />);
    expect(screen.getByRole('button')).toHaveTextContent('Jan 1, 2026');
  });

  it('shows dates in the locale it is given', () => {
    render(<DatePicker value={newYear} onChange={() => {}} locale={de} />);
    expect(screen.getByRole('button')).toHaveTextContent('1. Jan. 2026');
  });

  it('reads its name and the date', () => {
    render(
      <>
        <label htmlFor="due">Due</label>
        <DatePicker id="due" aria-label="Due date" value={newYear} onChange={() => {}} />
      </>,
    );
    expect(screen.getByRole('button', { name: 'Due date Jan 1, 2026' })).toBeInTheDocument();
  });

  it('shows ranges', () => {
    render(
      <DatePicker
        mode="range"
        value={{ from: newYear, to: new Date(2026, 0, 3) }}
        onChange={() => {}}
      />,
    );
    expect(screen.getByRole('button')).toHaveTextContent('Jan 1, 2026 → Jan 3, 2026');
  });
});

describe('MultiViewCalendar', () => {
  it('names months in the locale it is given', async () => {
    const { MultiViewCalendar } = await import('./MultiViewCalendar');
    render(
      <MultiViewCalendar
        value={new Date(2026, 4, 10)}
        onChange={() => {}}
        months={1}
        locale={de}
      />,
    );
    // It opens on the month of the value.
    expect(screen.getByText('Mai 2026')).toBeInTheDocument();
  });
});
