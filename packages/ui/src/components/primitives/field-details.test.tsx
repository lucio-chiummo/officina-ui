import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Checkbox } from './Checkbox';
import { DescriptionList } from './DescriptionList';
import { NumberInput, type NumberInputProps } from './NumberInput';
import { RadioGroup } from './RadioGroup';
import { Switch } from './Switch';
import { Tabs } from './Tabs';

describe('NumberInput', () => {
  const show = (props: Partial<NumberInputProps> = {}) => {
    const onChange = vi.fn();
    function Example() {
      const [value, setValue] = useState<number | null>(null);
      return (
        <NumberInput
          value={value}
          onChange={(next) => {
            onChange(next);
            setValue(next);
          }}
          min={10}
          max={99}
          {...props}
        />
      );
    }
    render(<Example />);
    return { onChange, input: screen.getByRole('spinbutton') };
  };

  it('lets the user type a number whose first digit is too small', async () => {
    const { onChange, input } = show();
    await userEvent.type(input, '25');
    expect(input).toHaveValue(25);
    expect(onChange.mock.calls).toEqual([[25]]);
  });

  it('corrects the number when the user leaves the field, and never reports a wrong one', async () => {
    const onBlur = vi.fn();
    const { onChange, input } = show({ onBlur });
    await userEvent.type(input, '5');
    expect(input).toHaveValue(5);
    await userEvent.tab();
    expect(input).toHaveValue(10);
    await userEvent.type(input, '0{Enter}');
    expect(input).toHaveValue(99);
    expect(onChange.mock.calls).toEqual([[10], [99]]);
    expect(onBlur).toHaveBeenCalledOnce();
  });

  it('steps from the number in the field, and can be cleared', async () => {
    const { onChange, input } = show();
    await userEvent.type(input, '150{ArrowUp}');
    expect(input).toHaveValue(99);
    await userEvent.clear(input);
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(input).toHaveValue(null);
  });
});

it('adds names and descriptions to those of the label', () => {
  render(
    <>
      <p id="name">Shipping</p>
      <p id="error">Choose one</p>
      <RadioGroup
        options={[{ value: 'a', label: 'A' }]}
        value="a"
        onChange={vi.fn()}
        aria-labelledby="name"
        aria-describedby="error"
      />
      <Checkbox label="Terms" description="Read them" aria-describedby="error" />
      <Switch label="News" aria-describedby="error" />
    </>,
  );
  expect(screen.getByRole('radiogroup', { name: 'Shipping' })).toHaveAccessibleDescription(
    'Choose one',
  );
  expect(screen.getByRole('checkbox', { name: 'Terms' })).toHaveAccessibleDescription(
    'Read them Choose one',
  );
  expect(screen.getByRole('switch', { name: 'News' })).toHaveAccessibleDescription('Choose one');
});

it('keeps the content of a tab with an id when its label changes', () => {
  const show = (label: string) => <Tabs items={[{ id: 'a', label, content: <input /> }]} />;
  const { rerender } = render(show('Inbox'));
  const input = screen.getByRole('textbox');
  rerender(show('Inbox (1)'));
  expect(screen.getByRole('textbox')).toBe(input);
});

it('shows lists in which a name is there twice', () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const items = (...details: string[]) => details.map((detail) => ({ term: 'Item', detail }));
  const { rerender } = render(<DescriptionList items={items('1', '2')} />);
  rerender(<DescriptionList items={items('3')} />);
  expect(screen.getAllByRole('definition')).toHaveLength(1);
  expect(error).not.toHaveBeenCalled();
  error.mockRestore();
});

it('Checkbox tells screen readers that it is partly checked', () => {
  render(<Checkbox indeterminate label="All rows" />);
  expect(screen.getByRole('checkbox', { name: 'All rows' })).toBePartiallyChecked();
});
