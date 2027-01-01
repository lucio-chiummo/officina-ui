import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { CommandPalette, registerCommands, useCommandStore } from './CommandPalette';
import { DatePicker, MultiViewCalendar } from './DatePicker';
import { ConfirmDialog } from './Dialog';
import { FileUpload } from './FileUpload';
import { SearchInput } from './SearchInput';
import { RangeSlider, Slider } from './Slider';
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
          { value: 'year', label: 'Year' },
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
    await user.keyboard('{ArrowDown}{ArrowDown}');
    // And goes around.
    expect(screen.getByRole('radio', { name: 'Day' })).toBeChecked();
    await user.tab();
    expect(document.body).toHaveFocus();
  });

  it('follows the reading direction', async () => {
    const user = userEvent.setup();
    render(
      <div dir="rtl">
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
  await userEvent.click(screen.getByRole('button', { name: 'Due date May 12, 2026' }));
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

it('sliders run the other way in right-to-left text', async () => {
  const onSlider = vi.fn();
  const onRange = vi.fn();
  render(
    <div dir="rtl">
      <Slider label="Volume" value={[50]} onValueChange={onSlider} />
      <RangeSlider label="Price" value={[20, 80]} onValueChange={onRange} />
    </div>,
  );
  const [volume, price] = screen.getAllByRole('slider');
  volume?.focus();
  await userEvent.keyboard('{ArrowLeft}');
  expect(onSlider).toHaveBeenCalledWith([51]);
  price?.focus();
  await userEvent.keyboard('{ArrowLeft}');
  expect(onRange).toHaveBeenCalledWith([21, 80]);
});

it('DatePicker follows the reading direction', async () => {
  render(
    <div dir="rtl">
      <MultiViewCalendar value={new Date(2026, 4, 12)} onChange={() => {}} months={1} />
    </div>,
  );
  const day = () => document.activeElement?.closest('[role="gridcell"]')?.getAttribute('data-day');
  const grid = screen.getByRole('grid');
  grid.querySelector<HTMLElement>('button[tabindex="0"]')?.focus();
  const before = day() ?? '';
  await userEvent.keyboard('{ArrowLeft}');
  expect(new Date(day() ?? '').getTime() - new Date(before).getTime()).toBe(86_400_000);
});

it('CommandPalette names its sections, runs a command and says when nothing matches', async () => {
  // jsdom lays nothing out: it has no scrollIntoView, and Headless UI closes a dialog without a size.
  Element.prototype.scrollIntoView = vi.fn();
  const layout = vi
    .spyOn(Element.prototype, 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(0, 0, 100, 100));
  const perform = vi.fn();
  render(<CommandPalette />);
  let unregister = () => {};
  act(() => {
    unregister = registerCommands([
      { id: 'invoices', label: 'Go to invoices', section: 'navigation', perform },
    ]);
    useCommandStore.getState().setOpen(true);
  });
  expect(await screen.findByText('Navigation')).toBeInTheDocument();
  const input = screen.getByRole('combobox');
  await waitFor(() => expect(input).toHaveFocus());
  await userEvent.type(input, 'zzz');
  expect(screen.getByText('No matching commands')).toBeInTheDocument();
  await userEvent.clear(input);
  await userEvent.type(input, 'inv{Enter}');
  expect(perform).toHaveBeenCalledOnce();
  act(() => unregister());
  layout.mockRestore();
});
