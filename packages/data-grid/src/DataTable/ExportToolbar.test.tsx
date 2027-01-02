import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { ExportToolbar } from './ExportToolbar';

vi.mock('../export/xlsx', () => ({
  exportXlsx: () => {
    throw new Error('offline');
  },
}));

it('says when a file could not be made', async () => {
  render(
    <ExportToolbar
      data={[{ id: 1 }]}
      filename="orders"
      formats={['xlsx']}
      columns={[{ key: 'id', header: 'ID' }]}
    />,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Export' }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Excel' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not export');
});
