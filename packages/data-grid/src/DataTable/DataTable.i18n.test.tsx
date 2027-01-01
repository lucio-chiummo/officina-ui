import { OfficinaProvider } from '@officina/ui/officina-provider';
import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { DataTable } from './DataTable';

// The packages read the provider of @officina/ui: one provider covers them all.
it('reads its text from the OfficinaProvider of @officina/ui', () => {
  render(
    <OfficinaProvider
      messages={{
        common: { pageOf: (page, total) => `Seite ${page} von ${total}` },
        dataTable: { empty: 'Keine Ergebnisse' },
      }}
    >
      <DataTable columns={[{ accessorKey: 'name', header: 'Name' }]} data={[]} />
    </OfficinaProvider>,
  );
  expect(screen.getByText('Keine Ergebnisse')).toBeInTheDocument();
  expect(screen.getByText('Seite 1 von 1')).toBeInTheDocument();
});
