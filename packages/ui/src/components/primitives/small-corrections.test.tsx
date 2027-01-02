import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Accordion } from './Accordion';
import { CodeBlock } from './CodeBlock';
import { Dropdown } from './Dropdown';
import { Gauge } from './Gauge';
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
