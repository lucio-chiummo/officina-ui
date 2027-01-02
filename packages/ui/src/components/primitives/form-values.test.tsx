import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactElement } from 'react';
import { expect, it, vi } from 'vitest';

import { Combobox } from './Combobox';
import { DatePicker } from './DatePicker';
import { DropDownTree } from './DropDownTree';
import { MultiSelect } from './MultiSelect';
import { Rating } from './Rating';
import { TagInput } from './TagInput';
import { DateTimePicker, TimePicker } from './TimePicker';

const options = [
  { value: 'a', label: 'Apple' },
  { value: 'b', label: 'Banana' },
];
const noop = vi.fn();
const day = new Date(2026, 0, 31, 9, 5);

function formWith(control: ReactElement) {
  const { container } = render(<form>{control}</form>);
  const form = container.querySelector('form');
  if (!form) throw new Error('no form');
  return form;
}

it.each<[string, () => ReactElement, string[]]>([
  ['Combobox', () => <Combobox name="n" options={options} value="b" onChange={noop} />, ['b']],
  [
    'empty Combobox',
    () => <Combobox name="n" options={options} value={null} onChange={noop} />,
    [''],
  ],
  [
    'MultiSelect',
    () => <MultiSelect name="n" options={options} value={['a', 'b']} onChange={noop} />,
    ['a', 'b'],
  ],
  [
    'TagInput',
    () => <TagInput name="n" value={['red', 'blue']} onChange={noop} />,
    ['red', 'blue'],
  ],
  ['DatePicker', () => <DatePicker name="n" value={day} onChange={noop} />, ['2026-01-31']],
  ['empty DatePicker', () => <DatePicker name="n" value={undefined} onChange={noop} />, ['']],
  [
    'DatePicker range',
    () => <DatePicker name="n" mode="range" value={{ from: day, to: undefined }} onChange={noop} />,
    ['2026-01-31', ''],
  ],
  [
    'DateTimePicker',
    () => <DateTimePicker name="n" value={day} onChange={noop} />,
    ['2026-01-31T09:05'],
  ],
  ['Rating', () => <Rating name="n" value={3.5} onChange={noop} />, ['3.5']],
  [
    'TimePicker',
    () => <TimePicker name="n" value={{ hours: 9, minutes: 5 }} onChange={noop} />,
    ['09:05'],
  ],
  [
    'TimePicker on a 12-hour clock',
    () => (
      <TimePicker name="n" hour12 showSeconds value={{ hours: 21, minutes: 5 }} onChange={noop} />
    ),
    ['21:05:00'],
  ],
  [
    'DropDownTree',
    () => <DropDownTree name="n" nodes={[{ id: 'a', label: 'Apple' }]} value="a" onChange={noop} />,
    ['a'],
  ],
  ['disabled DatePicker', () => <DatePicker name="n" value={day} onChange={noop} disabled />, []],
])('a form gets the value of %s', (_, control, expected) => {
  expect(new FormData(formWith(control())).getAll('n')).toEqual(expected);
});

it('a required TagInput with tags lets the form be sent', () => {
  expect(formWith(<TagInput required value={['red']} onChange={noop} />).checkValidity()).toBe(
    true,
  );
  expect(formWith(<TagInput required value={[]} onChange={noop} />).checkValidity()).toBe(false);
});

it('a required Combobox with a value lets the form be sent while its list is open', async () => {
  const form = formWith(<Combobox required options={options} value="b" onChange={noop} />);
  await userEvent.click(screen.getByRole('combobox'));
  expect(screen.getByRole('listbox')).toBeInTheDocument();
  expect(form.checkValidity()).toBe(true);
});
