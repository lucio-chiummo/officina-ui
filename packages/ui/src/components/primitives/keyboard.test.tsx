import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { DatePicker } from './DatePicker';
import { ConfirmDialog } from './Dialog';
import { FileUpload } from './FileUpload';
import { SearchInput } from './SearchInput';
import { ToggleGroup } from './ToggleGroup';

describe('ToggleGroup', () => {
  function Example({ initial = 'day' }: { initial?: string }) {
    const [value, setValue] = useState(initial);
    return (
      <ToggleGroup
        type="single"
        ariaLabel="View"
        value={value}
        onChange={setValue}
        options={[
          { value: 'day', label: 'Day' },
          { value: 'week', label: 'Week', disabled: true },
          { value: 'month', label: 'Month' },
        ]}
      />
    );
  }

  it('is one tab stop, and the arrow keys select', async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.tab();
    expect(screen.getByRole('radio', { name: 'Day' })).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    // Skips the disabled option.
    expect(screen.getByRole('radio', { name: 'Month' })).toHaveFocus();
    expect(screen.getByRole('radio', { name: 'Month' })).toBeChecked();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('radio', { name: 'Day' })).toBeChecked();
    await user.tab();
    expect(document.body).toHaveFocus();
  });

  it('follows the reading direction', async () => {
    const user = userEvent.setup();
    render(
      <div style={{ direction: 'rtl' }}>
        <Example />
      </div>,
    );
    await user.tab();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('radio', { name: 'Month' })).toBeChecked();
  });

  it('can be reached when nothing is selected', async () => {
    render(<Example initial="none" />);
    await userEvent.tab();
    expect(screen.getByRole('radio', { name: 'Day' })).toHaveFocus();
  });
});

it('SearchInput gives focus to the field when it is cleared', async () => {
  function Example() {
    const [value, setValue] = useState('invoices');
    return <SearchInput value={value} onChange={setValue} aria-label="Search" />;
  }
  render(<Example />);
  await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
  expect(screen.getByRole('textbox', { name: 'Search' })).toHaveFocus();
});

it('FileUpload is announced once', () => {
  render(<FileUpload onFiles={() => {}} ariaLabel="Invoices" />);
  expect(screen.getAllByRole('button')).toHaveLength(1);
  expect(screen.queryByLabelText('Invoices', { selector: 'input' })).not.toBeInTheDocument();
});

it('DatePicker opens on the selected day and closes when one is picked', async () => {
  const onChange = vi.fn();
  render(<DatePicker label="Due date" value={new Date(2026, 4, 12)} onChange={onChange} />);
  await userEvent.click(screen.getByRole('button', { name: 'Due date' }));
  expect(screen.getByRole('dialog', { name: 'Due date' })).toBeInTheDocument();
  expect(document.activeElement?.closest('[role="gridcell"]')).toHaveAttribute(
    'data-day',
    '2026-05-12',
  );
  await userEvent.keyboard('{ArrowRight}{Enter}');
  expect(onChange).toHaveBeenCalledWith(new Date(2026, 4, 13));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

describe('ConfirmDialog', () => {
  const props = {
    open: true,
    onClose: () => {},
    onConfirm: () => {},
    title: 'Delete project?',
    description: 'This cannot be undone.',
    destructive: true,
  };

  it('reads out the consequence, and starts on Cancel', async () => {
    render(<ConfirmDialog {...props} />);
    expect(
      screen.getByRole('alertdialog', { name: 'Delete project?' }),
    ).toHaveAccessibleDescription('This cannot be undone.');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus());
  });

  it('starts on the field when something must be typed', async () => {
    render(<ConfirmDialog {...props} typeToConfirm="acme" />);
    await waitFor(() => expect(screen.getByRole('textbox')).toHaveFocus());
  });
});
