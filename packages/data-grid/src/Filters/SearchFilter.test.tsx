import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { SearchFilter } from './SearchFilter';

it('SearchFilter reports typed values', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();

  render(<SearchFilter value="" onChange={onChange} placeholder="Search records" />);

  await user.type(screen.getByPlaceholderText('Search records'), 'abc');
  expect(onChange).toHaveBeenLastCalledWith('c');
});
