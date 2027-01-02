import { OfficinaProvider } from '@officina/ui/officina-provider';
import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { TableToolbar } from './DataTable/TableToolbar';
import { SearchFilter } from './Filters/SearchFilter';

const field = { value: '', onChange: () => {} };

it.each([
  ['SearchFilter', (props: object) => <SearchFilter {...field} {...props} />],
  ['TableToolbar', (props: object) => <TableToolbar search={{ ...field, ...props }} />],
])('the field of %s has a name', (_, show) => {
  const { rerender } = render(show({}));
  expect(screen.getByRole('textbox')).toHaveAccessibleName('Search');
  rerender(
    <OfficinaProvider messages={{ common: { search: 'Suchen' } }}>{show({})}</OfficinaProvider>,
  );
  expect(screen.getByRole('textbox')).toHaveAccessibleName('Suchen');
  rerender(show({ placeholder: 'Search users…' }));
  expect(screen.getByRole('textbox')).toHaveAccessibleName('Search users…');
  rerender(show({ placeholder: 'Ada…', 'aria-label': 'Find a user' }));
  expect(screen.getByRole('textbox')).toHaveAccessibleName('Find a user');
});
