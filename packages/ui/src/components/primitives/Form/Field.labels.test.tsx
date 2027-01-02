import { act, fireEvent, render, screen } from '@testing-library/react';
import { cloneElement, type ReactElement } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { expect, it, vi } from 'vitest';

import { Chat } from '../Chat';
import { Checkbox } from '../Checkbox';
import { ColorPicker } from '../ColorPicker';
import { Combobox } from '../Combobox';
import { DatePicker } from '../DatePicker';
import { DropDownTree } from '../DropDownTree';
import { FileUpload } from '../FileUpload';
import { MaskedInput } from '../MaskedInput';
import { MentionInput } from '../MentionInput';
import { MultiSelect } from '../MultiSelect';
import { NumberInput } from '../NumberInput';
import { PhoneInput } from '../PhoneInput';
import { PinInput } from '../PinInput';
import { RadioGroup } from '../RadioGroup';
import { Rating } from '../Rating';
import { RangeSlider, Slider } from '../Slider';
import { SwatchPicker } from '../SwatchPicker';
import { Switch } from '../Switch';
import { TagInput } from '../TagInput';
import { DateTimePicker, TimePicker } from '../TimePicker';
import { ToggleGroup } from '../ToggleGroup';
import { Field } from './Field';
import { FormControl, FormLabel } from './FormControl';
import { Input } from './Input';

const noop = vi.fn();
const day = new Date(2026, 5, 10);
const options = [
  { value: 'a', label: 'Apple' },
  { value: 'b', label: 'Banana' },
];

const controls: [string, () => ReactElement, role: string, name: string][] = [
  ['Input', () => <Input />, 'textbox', 'Size'],
  ['Slider', () => <Slider value={[3]} onValueChange={noop} />, 'slider', 'Size'],
  [
    'RangeSlider',
    () => <RangeSlider value={[3, 5]} onValueChange={noop} />,
    'slider',
    'Size Range maximum',
  ],
  ['Rating', () => <Rating value={2} onChange={noop} />, 'slider', 'Size'],
  ['PinInput', () => <PinInput value="1" onChange={noop} />, 'textbox', 'Size'],
  ['FileUpload', () => <FileUpload onFiles={noop} />, 'button', 'Size'],
  [
    'ColorPicker',
    () => <ColorPicker value="#ff0000" onChange={noop} />,
    'button',
    'Size Color: #ff0000',
  ],
  ['Checkbox', () => <Checkbox checked onChange={noop} />, 'checkbox', 'Size'],
  ['Switch', () => <Switch checked onChange={noop} />, 'switch', 'Size'],
  [
    'RadioGroup',
    () => <RadioGroup options={options} value="a" onChange={noop} />,
    'radiogroup',
    'Size',
  ],
  [
    'ToggleGroup',
    () => <ToggleGroup type="single" options={options} value="a" onChange={noop} />,
    'radiogroup',
    'Size',
  ],
  [
    'SwatchPicker',
    () => <SwatchPicker swatches={['#ff0000']} value="#ff0000" onChange={noop} />,
    'radiogroup',
    'Size',
  ],
  [
    'TimePicker',
    () => <TimePicker value={{ hours: 9, minutes: 5 }} onChange={noop} />,
    'button',
    'Size 09:05',
  ],
  ['DatePicker', () => <DatePicker value={day} onChange={noop} />, 'button', 'Size Jun 10, 2026'],
  [
    'DateTimePicker',
    () => <DateTimePicker value={day} onChange={noop} />,
    'button',
    'Size Jun 10, 2026',
  ],
  [
    'MultiSelect',
    () => <MultiSelect options={options} value={['a']} onChange={noop} />,
    'button',
    'Size Apple',
  ],
  [
    'DropDownTree',
    () => <DropDownTree nodes={[{ id: 'a', label: 'Apple' }]} value="a" onChange={noop} />,
    'button',
    'Size Apple',
  ],
];

it.each(controls)('Field and FormControl name a %s', (_, control, role, name) => {
  const inField = render(
    <Field label="Size" error="Too big">
      {control()}
    </Field>,
  );
  expect(screen.getByRole(role, { name })).toHaveAccessibleDescription(/Too big/);
  inField.unmount();

  render(
    <FormControl>
      {(field) => (
        <>
          <FormLabel>Size</FormLabel>
          {cloneElement(control(), field)}
        </>
      )}
    </FormControl>,
  );
  expect(screen.getByRole(role, { name })).toBeInTheDocument();
});

it('a control keeps its own label in a Field', () => {
  render(
    <Field label="Terms">
      <Checkbox label="I agree" />
    </Field>,
  );
  expect(screen.getByRole('checkbox', { name: 'I agree' })).toBeInTheDocument();
});

it('a click on the label of a Field moves the focus to a slider', () => {
  render(
    <Field label="Volume">
      <Slider value={[3]} onValueChange={noop} />
    </Field>,
  );
  fireEvent.click(screen.getByText('Volume'));
  expect(screen.getByRole('slider')).toHaveFocus();
});

it.each<[string, () => ReactElement, string]>([
  ['Combobox', () => <Combobox options={options} value="a" onChange={noop} />, 'combobox'],
  ['TagInput', () => <TagInput value={[]} onChange={noop} />, 'textbox'],
  ['NumberInput', () => <NumberInput value={1} onChange={noop} />, 'spinbutton'],
  ['MaskedInput', () => <MaskedInput mask="999" value="1" onChange={noop} />, 'textbox'],
  ['PinInput', () => <PinInput value="1" onChange={noop} />, 'textbox'],
  ['PhoneInput', () => <PhoneInput value="" onChange={noop} />, 'textbox'],
  ['MentionInput', () => <MentionInput value="" onChange={noop} options={[]} />, 'textbox'],
  ['Checkbox', () => <Checkbox checked onChange={noop} />, 'checkbox'],
  ['Switch', () => <Switch checked onChange={noop} />, 'switch'],
  ['RadioGroup', () => <RadioGroup options={options} value="a" onChange={noop} />, 'radiogroup'],
])('a required Field marks a %s, without blocking the form', (_, control, role) => {
  render(
    <form aria-label="form">
      <Field label="Size" required>
        {control()}
      </Field>
    </form>,
  );
  expect(screen.getByRole(role)).toHaveAttribute('aria-required', 'true');
  expect(screen.getByRole<HTMLFormElement>('form').checkValidity()).toBe(true);
});

it('Chat hydrates when the server is in another time zone', () => {
  const chat = (
    <Chat
      onSend={noop}
      messages={[
        { id: '1', content: 'Hi', sender: 'other', timestamp: new Date(2026, 0, 1, 9, 5) },
        { id: '2', content: 'Lost', sender: 'user', status: 'error' },
        { id: '3', content: 'Odd', sender: 'user', timestamp: 'soon' },
      ]}
    />
  );
  const host = document.createElement('div');
  document.body.append(host);
  host.innerHTML = renderToString(chat);
  expect(host).not.toHaveTextContent('05');
  const onRecoverableError = vi.fn();
  let root: ReturnType<typeof hydrateRoot> | undefined;
  act(() => {
    root = hydrateRoot(host, chat, { onRecoverableError });
  });
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(host).toHaveTextContent('05');
  expect(host).toHaveTextContent('Not sent');
  expect(host).not.toHaveTextContent('Invalid');
  act(() => root?.unmount());
  host.remove();
});

it('the aria-label of a native field wins against the label of a FormControl', () => {
  render(
    <FormControl>
      {(field) => (
        <>
          <FormLabel>Name</FormLabel>
          <Input {...field} aria-label="Name of the company" />
        </>
      )}
    </FormControl>,
  );
  expect(screen.getByRole('textbox', { name: 'Name of the company' })).toBeInTheDocument();
});
