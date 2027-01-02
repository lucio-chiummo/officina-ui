import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it } from 'vitest';

import { de } from '../../../lib/i18n/locales/de';
import { OfficinaProvider } from '../OfficinaProvider';
import { AsyncSelect } from './AsyncSelect';

it('says in the language of the provider how much to type', async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <OfficinaProvider messages={de}>
        <AsyncSelect
          value={null}
          onChange={() => {}}
          queryKey={(query) => ['people', query]}
          queryFn={() => Promise.resolve([])}
          minChars={3}
        />
      </OfficinaProvider>
    </QueryClientProvider>,
  );
  await userEvent.type(screen.getByRole('combobox'), 'a');
  expect(screen.getByText('Mindestens 3 Zeichen eingeben')).toBeInTheDocument();
});

const people = [
  { value: '1', label: 'Ada Lovelace' },
  { value: '2', label: 'Grace Hopper' },
];

function People({ initial = null }: { initial?: string | null }) {
  const [client] = useState(() => new QueryClient());
  const [value, setValue] = useState(initial);
  return (
    <QueryClientProvider client={client}>
      <AsyncSelect
        aria-label="Person"
        value={value}
        onChange={setValue}
        selectedOption={people[0]!}
        queryKey={(query) => ['people', query]}
        // As a server that also searches fields the option does not have, such as the email.
        queryFn={(query) =>
          Promise.resolve(query === 'navy' ? [people[1]!] : query === 'none' ? [] : people)
        }
      />
    </QueryClientProvider>
  );
}

it('shows every answer, and keeps the label of the chosen one after another search', async () => {
  const user = userEvent.setup();
  render(<People />);
  const field = screen.getByRole('combobox');
  await user.type(field, 'navy');
  await user.click(await screen.findByRole('option', { name: 'Grace Hopper' }));
  expect(field).toHaveValue('Grace Hopper');
  await user.click(field);
  await user.type(field, 'none');
  await user.keyboard('{Escape}');
  expect(field).toHaveValue('Grace Hopper');
});

it('shows the label of a value that is set from the start', () => {
  render(<People initial="1" />);
  expect(screen.getByRole('combobox')).toHaveValue('Ada Lovelace');
});
