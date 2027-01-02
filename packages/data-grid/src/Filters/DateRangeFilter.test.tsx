import { OfficinaProvider } from '@officina/ui/officina-provider';
import { render, screen } from '@testing-library/react';
import { de } from 'react-day-picker/locale';
import { expect, it } from 'vitest';

import { DateRangeFilter } from './DateRangeFilter';

const empty = { from: undefined, to: undefined };
const march = { from: new Date(2026, 2, 2), to: new Date(2026, 2, 4) };

it('shows the placeholder when no range is set, and the label without one', () => {
  const { rerender } = render(
    <DateRangeFilter label="Created" value={empty} onChange={() => {}} placeholder="Any date" />,
  );
  expect(screen.getByRole('button', { name: 'Any date' })).toBeInTheDocument();
  rerender(<DateRangeFilter label="Created" value={empty} onChange={() => {}} />);
  expect(screen.getByRole('button', { name: 'Created' })).toBeInTheDocument();
});

it.each([{ locale: 'de-DE' }, { dateLocale: de }])(
  'writes the dates in the language of the provider: %o',
  (settings) => {
    render(
      <OfficinaProvider {...settings}>
        <DateRangeFilter label="Created" value={march} onChange={() => {}} />
      </OfficinaProvider>,
    );
    expect(screen.getByRole('button', { name: /2\. März - 4\. März/ })).toBeInTheDocument();
  },
);

it('shows the calendar in the language of the provider', async () => {
  render(
    <OfficinaProvider dateLocale={de}>
      <DateRangeFilter inline label="Created" value={march} onChange={() => {}} />
    </OfficinaProvider>,
  );
  // It opens on the month of the value.
  expect(await screen.findByText('März 2026')).toBeInTheDocument();
});

it('takes an invalid date for no date', () => {
  const invalid = new Date('');
  render(
    <DateRangeFilter label="Created" value={{ from: invalid, to: invalid }} onChange={() => {}} />,
  );
  expect(screen.getByRole('button', { name: /Created/ })).toBeInTheDocument();
});
