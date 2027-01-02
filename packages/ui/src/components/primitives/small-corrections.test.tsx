import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Accordion } from './Accordion';
import { CodeBlock } from './CodeBlock';
import { Dropdown } from './Dropdown';
import { FileUpload } from './FileUpload';
import { Gauge } from './Gauge';
import { NotificationCenter } from './NotificationCenter';
import { SwatchPicker } from './SwatchPicker';

it('Accordion can start with every panel closed when only one can be open', () => {
  const items = [
    { id: 'a', title: 'First', content: 'One' },
    { id: 'b', title: 'Second', content: 'Two' },
  ];
  const { unmount } = render(<Accordion items={items} allowMultiple={false} defaultOpenIds={[]} />);
  expect(screen.queryByText('One')).not.toBeInTheDocument();
  unmount();
  render(<Accordion items={items} allowMultiple={false} />);
  expect(screen.getByText('One')).toBeInTheDocument();
});

it('Gauge takes thresholds in any order', () => {
  const thresholds = [
    { value: 80, color: 'red' },
    { value: 0, color: 'green' },
    { value: 50, color: 'orange' },
  ];
  const { container } = render(<Gauge value={90} thresholds={thresholds} />);
  expect(container.querySelector('path[stroke="red"]')).toBeInTheDocument();
});

it('Dropdown takes two items with the same label', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const items = [{ label: 'Alex' }, { label: 'Alex' }];
  render(
    <Dropdown
      trigger={<button type="button">People</button>}
      sections={[
        { heading: 'Team', items },
        { heading: 'Team', items },
      ]}
    />,
  );
  await userEvent.click(screen.getByRole('button', { name: 'People' }));
  expect(await screen.findAllByRole('menuitem', { name: 'Alex' })).toHaveLength(4);
  expect(error.mock.calls.flat().join(' ')).not.toContain('same key');
  error.mockRestore();
});

it('CodeBlock copies what it shows', async () => {
  const user = userEvent.setup();
  const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
  render(<CodeBlock code={'\n\n  const a = 1;\n\n'} />);
  await user.click(screen.getByRole('button'));
  expect(writeText).toHaveBeenCalledWith('  const a = 1;');
});

it('SwatchPicker shows a short color in the field for other colors', () => {
  render(<SwatchPicker swatches={['#fff']} value="#a1c" onChange={() => {}} allowCustom />);
  expect(screen.getByLabelText('Custom color')).toHaveValue('#aa11cc');
});

it('NotificationCenter puts dates it cannot read last, without a time', async () => {
  const at = (hours: number) => new Date(Date.now() - hours * 3_600_000 - 1000);
  render(
    <NotificationCenter
      notifications={[
        { id: 'a', title: 'Old', timestamp: at(5) },
        { id: 'b', title: 'Broken', timestamp: 'soon' },
        { id: 'c', title: 'New', timestamp: at(1) },
      ]}
    />,
  );
  await userEvent.click(screen.getByRole('button'));
  const items = screen.getAllByRole('listitem').map((item) => item.textContent);
  expect(items.map((text) => text.match(/^(Old|Broken|New)/)?.[0])).toEqual([
    'New',
    'Old',
    'Broken',
  ]);
  expect(items[2]).toBe('Broken');
});

it('FileUpload gives a form the files that are dropped, and none that are rejected', async () => {
  // jsdom has no DataTransfer.
  class FakeTransfer {
    files: File[] = [];
    items = { add: (file: File) => this.files.push(file) };
  }
  vi.stubGlobal('DataTransfer', FakeTransfer);
  const onFiles = vi.fn();
  const { container } = render(
    <FileUpload name="photo" accept={{ 'image/png': ['.png'] }} onFiles={onFiles} />,
  );
  const input = container.querySelector('input');
  if (!input) throw new Error('no input');
  const photo = new File(['a'], 'a.png', { type: 'image/png' });
  const note = new File(['b'], 'b.txt', { type: 'text/plain' });
  Object.defineProperty(input, 'files', { value: [], writable: true });
  const drop = (file: File) =>
    fireEvent.drop(screen.getByRole('button'), {
      dataTransfer: { files: [file], items: undefined, types: ['Files'] },
    });

  drop(photo);
  await waitFor(() => expect(input.files).toEqual([photo]));
  drop(note);
  await waitFor(() => expect(onFiles).toHaveBeenCalledOnce());
  expect(input.files).toEqual([photo]);

  Object.defineProperty(input, 'files', { value: [note], writable: true });
  fireEvent.change(input);
  await waitFor(() => expect(input.files).toEqual([]));
  vi.unstubAllGlobals();
});
