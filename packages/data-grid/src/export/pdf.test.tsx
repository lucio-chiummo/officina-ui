import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import autoTable from 'jspdf-autotable';
import { beforeEach, expect, it, vi } from 'vitest';

import { ExportToolbar } from '../DataTable';
import { exportPdf } from './pdf';

const save = vi.hoisted(() => vi.fn());
vi.mock('jspdf', () => ({
  default: class {
    save = save;
  },
}));
vi.mock('jspdf-autotable', () => ({ default: vi.fn() }));
beforeEach(() => vi.clearAllMocks());

it.each(['Łódź', 'Αθήνα', 'مرحبا', '日本', '😀'])(
  'makes no PDF with wrong letters for %s',
  (name) => {
    expect(() => exportPdf([{ name }], 'x', [{ key: 'name' }])).toThrow(/letters/);
    expect(() => exportPdf([{ name: 'Ada' }], 'x', [{ key: 'name', header: name }])).toThrow();
    expect(save).not.toHaveBeenCalled();
  },
);

it('writes what the fonts have, and replaces spaces and signs that look alike', () => {
  const names = ['Müller – „ok“ 5 €', '1\u202F234', '\u22125', '\u200Fa\u200B', 'e\u0301'];
  exportPdf(
    names.map((name) => ({ name })),
    'x',
    [{ key: 'name' }],
  );
  expect(vi.mocked(autoTable).mock.calls[0]?.[1].body).toEqual(
    ['Müller – „ok“ 5 €', '1\u00A0234', '-5', 'a', 'é'].map((text) => [text]),
  );
  expect(save).toHaveBeenCalledWith('x.pdf');
});

it('says in the toolbar that another format is needed', async () => {
  // Headless UI closes a menu whose button has no size.
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(10, 10, 100, 30),
  );
  render(
    <ExportToolbar
      data={[{ name: 'Łódź' }]}
      filename="x"
      formats={['pdf']}
      columns={[{ key: 'name' }]}
    />,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Export' }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'PDF' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Choose another format');
  vi.restoreAllMocks();
});
