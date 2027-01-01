import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
