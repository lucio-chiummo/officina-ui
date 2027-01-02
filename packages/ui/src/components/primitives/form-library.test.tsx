import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactElement, type Ref } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { describe, expect, it, vi } from 'vitest';

import { ColorPicker } from './ColorPicker';
import { Combobox, MultiColumnCombobox } from './Combobox';
import { CurrencyInput } from './CurrencyInput';
import { DateRangePicker } from './DatePicker';
import { DropDownTree } from './DropDownTree';
import { FileUpload } from './FileUpload';
import {
  CheckboxGroup,
  Field,
  Form,
  FormControl,
  Input,
  RadioCardGroup,
  SwitchGroup,
  type FormControlField,
} from './Form';
import { InputGroup } from './InputGroup';
import { MaskedInput } from './MaskedInput';
import { MentionInput } from './MentionInput';
import { MultiSelect } from './MultiSelect';
import { NumberInput } from './NumberInput';
import { PasswordInput } from './PasswordInput';
import { PhoneInput } from './PhoneInput';
import { RadioGroup } from './RadioGroup';
import { Rating } from './Rating';
import { SearchInput } from './SearchInput';
import { RangeSlider, Slider } from './Slider';
import { SwatchPicker } from './SwatchPicker';
import { TagInput } from './TagInput';
import { TextareaAutosize } from './TextareaAutosize';
import { DateTimeRangePicker, TimePicker } from './TimePicker';
import { ToggleGroup } from './ToggleGroup';
import { TransferList } from './TransferList';

const noop = vi.fn();
const options = [
  { value: 'a', label: 'Apple' },
  { value: 'b', label: 'Banana' },
];
const columns = [{ key: 'name', header: 'Name' }];
const items = [
  { id: 'a', name: 'Apple' },
  { id: 'b', name: 'Banana' },
];
const day = new Date(2026, 5, 10);
/** What a form library has for a field without a default value, whatever the types say. */
const nothing = (value: unknown) => value as never;

type FieldProps = Partial<FormControlField> & { ref?: Ref<never>; onBlur?: () => void };

/** Each with the role of what gets the focus. */
const controls: [string, (props: FieldProps) => ReactElement, role: string][] = [
  [
    'TimePicker',
    (p) => <TimePicker value={{ hours: 9, minutes: 5 }} onChange={noop} {...p} />,
    'button',
  ],
  [
    'DropDownTree',
    (p) => <DropDownTree nodes={[{ id: 'a', label: 'Apple' }]} value="a" onChange={noop} {...p} />,
    'button',
  ],
  [
    'DateRangePicker',
    (p) => <DateRangePicker value={{ from: day, to: day }} onChange={noop} {...p} />,
    'button',
  ],
  [
    'DateTimeRangePicker',
    (p) => <DateTimeRangePicker value={{ from: day, to: day }} onChange={noop} {...p} />,
    'button',
  ],
  [
    'MultiColumnCombobox',
    (p) => <MultiColumnCombobox items={items} columns={columns} value="a" onChange={noop} {...p} />,
    'combobox',
  ],
  ['FileUpload', (p) => <FileUpload onFiles={noop} {...p} />, 'button'],
  ['MentionInput', (p) => <MentionInput value="" options={[]} onChange={noop} {...p} />, 'textbox'],
  [
    'ToggleGroup',
    (p) => <ToggleGroup type="single" options={options} value="b" onChange={noop} {...p} />,
    'radio',
  ],
  [
    'multiple ToggleGroup',
    (p) => <ToggleGroup type="multiple" options={options} value={['b']} onChange={noop} {...p} />,
    'button',
  ],
  [
    'SwatchPicker',
    (p) => (
      <SwatchPicker swatches={['#ff0000', '#00ff00']} value="#00ff00" onChange={noop} {...p} />
    ),
    'radio',
  ],
  ['RadioGroup', (p) => <RadioGroup options={options} value="b" onChange={noop} {...p} />, 'radio'],
  [
    'CheckboxGroup',
    (p) => <CheckboxGroup options={options} value={['b']} onChange={noop} {...p} />,
    'checkbox',
  ],
  [
    'SwitchGroup',
    (p) => <SwitchGroup options={options} value={['b']} onChange={noop} {...p} />,
    'switch',
  ],
  [
    'RadioCardGroup',
    (p) => <RadioCardGroup options={options} value="b" onChange={noop} {...p} />,
    'radio',
  ],
  ['Slider', (p) => <Slider value={[3]} onValueChange={noop} {...p} />, 'slider'],
  ['RangeSlider', (p) => <RangeSlider value={[3, 5]} onValueChange={noop} {...p} />, 'slider'],
];

describe.each(controls)('%s in a Controller', (_, control, role) => {
  function Demo() {
    const form = useForm<{ field: unknown }>();
    const isTouched = Boolean(form.formState.touchedFields.field);
    return (
      <form onSubmit={(event) => void form.handleSubmit(noop)(event)}>
        <Controller
          control={form.control}
          name="field"
          rules={{ validate: () => 'Wrong' }}
          render={({ field: { ref, onBlur } }) => control({ ref, onBlur })}
        />
        <input type="submit" />
        <output>{isTouched ? 'touched' : 'untouched'}</output>
      </form>
    );
  }

  it('gets the focus when its value is wrong, and is touched once it loses it', async () => {
    const { container } = render(<Demo />);
    fireEvent.click(container.querySelector('input[type=submit]') as HTMLElement);
    await waitFor(() => expect(document.body).not.toHaveFocus());
    const focused = document.activeElement as HTMLElement;
    expect(screen.getAllByRole(role)).toContain(focused);
    // Of a radio group, the chosen option.
    if (role === 'radio') expect(focused).toBeChecked();
    expect(screen.getByText('untouched')).toBeInTheDocument();
    act(() => focused.blur());
    expect(await screen.findByText('touched')).toBeInTheDocument();
  });
});

it('a click on the label of a Field focuses the chosen radio', () => {
  render(
    <Field label="Fruit">
      <RadioGroup options={options} value="b" onChange={noop} />
    </Field>,
  );
  fireEvent.click(screen.getByText('Fruit'));
  expect(screen.getByRole('radio', { name: 'Banana' })).toHaveFocus();
});

it('FileUpload with a ref still opens the file dialog with Enter and Space', () => {
  const ref = { current: null as HTMLDivElement | null };
  const { container } = render(<FileUpload ref={ref} onFiles={noop} useFsAccessApi={false} />);
  const open = vi.spyOn(container.querySelector('input') as HTMLInputElement, 'click');
  act(() => ref.current?.focus());
  fireEvent.keyDown(ref.current as HTMLElement, { key: 'Enter' });
  fireEvent.keyDown(ref.current as HTMLElement, { key: ' ' });
  expect(open).toHaveBeenCalledTimes(2);
});

it.each<[string, (value: never) => ReactElement]>([
  ['CheckboxGroup', (v) => <CheckboxGroup options={options} value={v} onChange={noop} />],
  ['SwitchGroup', (v) => <SwitchGroup options={options} value={v} onChange={noop} />],
  ['MultiSelect', (v) => <MultiSelect options={options} value={v} onChange={noop} />],
  ['DateRangePicker', (v) => <DateRangePicker value={v} onChange={noop} />],
  ['DateTimeRangePicker', (v) => <DateTimeRangePicker value={v} onChange={noop} />],
  ['MentionInput', (v) => <MentionInput value={v} options={[]} onChange={noop} />],
  ['SwatchPicker', (v) => <SwatchPicker swatches={['#ff0000']} value={v} onChange={noop} />],
  ['ColorPicker', (v) => <ColorPicker value={v} onChange={noop} />],
  ['PhoneInput', (v) => <PhoneInput value={v} />],
  ['Slider', (v) => <Slider value={v} onValueChange={noop} />],
  ['RangeSlider', (v) => <RangeSlider value={v} formatValue={String} onValueChange={noop} />],
  ['TagInput', (v) => <TagInput value={v} onChange={noop} />],
  [
    'multiple ToggleGroup',
    (v) => <ToggleGroup type="multiple" options={options} value={v} onChange={noop} />,
  ],
])('%s shows as empty without a value', async (_, control) => {
  const { rerender } = render(control(nothing(undefined)));
  rerender(control(nothing(null)));
  for (const button of screen.queryAllByRole('button')) await userEvent.click(button);
  expect(document.body).not.toBeEmptyDOMElement();
});

it('TimePicker shows and sends no time without a value, and takes midnight', () => {
  const onChange = vi.fn();
  const { container } = render(
    <TimePicker name="at" value={nothing(undefined)} onChange={onChange} />,
  );
  expect(screen.getByRole('button')).toHaveTextContent('--:--');
  expect(container.querySelector('input[name=at]')).toHaveValue('');
  fireEvent.click(screen.getByRole('button'));
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Hours' }), { target: { value: '0' } });
  expect(onChange).toHaveBeenLastCalledWith({ hours: 0, minutes: 0 });
});

it('Rating counts from zero when a form library gives NaN', async () => {
  const onChange = vi.fn();
  render(<Rating value={Number.NaN} onChange={onChange} />);
  act(() => screen.getByRole('slider').focus());
  await userEvent.keyboard('{ArrowRight}');
  expect(onChange).toHaveBeenCalledWith(1);
});

it.each<[string, (value: never) => ReactElement]>([
  ['MaskedInput', (v) => <MaskedInput mask="999" value={v} onChange={noop} />],
  ['SearchInput', (v) => <SearchInput aria-label="Search" value={v} onChange={noop} />],
])('%s is empty after its value goes away', (_, control) => {
  const { rerender } = render(control(nothing('123')));
  const field = document.querySelector('input') as HTMLInputElement;
  expect(field).toHaveValue('123');
  rerender(control(nothing(undefined)));
  expect(field).toHaveValue('');
});

describe('states', () => {
  const inForm = (state: { disabled?: boolean; invalid?: boolean }, control: ReactElement) => (
    <FormControl {...state}>
      {(field) => <control.type {...control.props} {...field} />}
    </FormControl>
  );
  const [disabled, invalid] = [{ disabled: true }, { invalid: true }];

  it.each<[string, () => ReactElement, string]>([
    ['RadioGroup', () => <RadioGroup options={options} value="a" onChange={noop} />, 'radio'],
    [
      'ToggleGroup',
      () => <ToggleGroup type="single" options={options} value="a" onChange={noop} />,
      'radio',
    ],
    [
      'SwatchPicker',
      () => <SwatchPicker swatches={['#ff0000']} value="" onChange={noop} />,
      'radio',
    ],
    ['MentionInput', () => <MentionInput value="" options={[]} onChange={noop} />, 'textbox'],
    ['DateRangePicker', () => <DateRangePicker value={{ from: day }} onChange={noop} />, 'button'],
    [
      'DateTimeRangePicker',
      () => <DateTimeRangePicker value={{ from: day, to: day }} onChange={noop} />,
      'button',
    ],
    ['Rating', () => <Rating value={1} onChange={noop} />, 'slider'],
  ])('a disabled FormControl disables a %s', (_, control, role) => {
    render(inForm(disabled, control()));
    for (const element of screen.getAllByRole(role)) {
      if (element instanceof HTMLButtonElement || element instanceof HTMLTextAreaElement) {
        expect(element).toBeDisabled();
      } else expect(element).toHaveAttribute('aria-disabled', 'true');
    }
  });

  // jsdom has no styles: these classes are what makes the state visible.
  it('disabled controls look disabled', () => {
    render(
      <>
        <Combobox disabled options={options} value="a" onChange={noop} />
        <SearchInput disabled value="find" onChange={noop} />
        <PasswordInput disabled defaultValue="word" />
        <PhoneInput disabled value="+4930" />
        {inForm(disabled, <Rating value={1} onChange={noop} />)}
        {inForm(disabled, <CheckboxGroup options={options} value={[]} onChange={noop} />)}
        {inForm(disabled, <RadioGroup options={options} value="a" onChange={noop} />)}
      </>,
    );
    for (const value of ['Apple', 'find', 'word']) {
      expect(screen.getByDisplayValue(value)).toHaveClass('oui:disabled:opacity-50');
    }
    expect(screen.getByDisplayValue(/49/).parentElement).toHaveClass('oui:opacity-50');
    expect(screen.getByRole('slider')).toHaveClass('oui:opacity-50');
    // No native fields, so `disabled:` never matches them.
    expect(screen.getAllByRole('checkbox')[0]).toHaveClass('oui:data-[disabled]:opacity-50');
    expect(screen.getAllByRole('checkbox')[0]).toHaveAttribute('data-disabled');
    expect(screen.getAllByRole('radio')[0]).toHaveClass('oui:data-[disabled]:opacity-45');
    expect(screen.getAllByRole('radio')[0]).toHaveAttribute('data-disabled');
  });

  it('invalid groups and fields look invalid', () => {
    const danger = 'oui:border-[var(--color-danger)]';
    render(
      <>
        {inForm(invalid, <CheckboxGroup options={options} value={[]} onChange={noop} />)}
        {inForm(invalid, <RadioGroup variant="card" options={options} value="a" onChange={noop} />)}
        {inForm(
          invalid,
          <ToggleGroup type="multiple" options={options} value={[]} onChange={noop} />,
        )}
        {inForm(invalid, <MentionInput value="" options={[]} onChange={noop} />)}
        {inForm(
          invalid,
          <MultiColumnCombobox items={items} columns={columns} value="a" onChange={noop} />,
        )}
      </>,
    );
    for (const box of screen.getAllByRole('checkbox')) expect(box).toBeInvalid();
    expect(screen.getByRole('radio', { name: 'Banana' })).toHaveClass(danger);
    expect(screen.getByRole('button', { name: 'Apple' }).parentElement).toHaveClass(danger);
    expect(screen.getByRole('textbox')).toHaveClass(
      'oui:aria-[invalid=true]:border-[var(--color-danger)]',
    );
    expect(screen.getByRole('combobox')).toBeInvalid();
  });
});

it.each<[string, () => ReactElement, string, string]>([
  [
    'CheckboxGroup',
    () => <CheckboxGroup options={options} value={[]} onChange={noop} />,
    'group',
    'Size',
  ],
  [
    'SwitchGroup',
    () => <SwitchGroup options={options} value={[]} onChange={noop} />,
    'group',
    'Size',
  ],
  [
    'MultiColumnCombobox',
    () => <MultiColumnCombobox items={items} columns={columns} value="a" onChange={noop} />,
    'combobox',
    'Size',
  ],
  [
    'DateRangePicker',
    () => <DateRangePicker value={{ from: day }} onChange={noop} />,
    'button',
    'Size Jun 10, 2026',
  ],
])('Field names a %s and describes its error', (_, control, role, name) => {
  render(
    <Field label="Size" error="Too big">
      {control()}
    </Field>,
  );
  expect(screen.getByRole(role, { name })).toHaveAccessibleDescription('Too big');
});

it('MultiColumnCombobox opens again on a click after an item was picked', async () => {
  render(<MultiColumnCombobox items={items} columns={columns} value="a" onChange={noop} />);
  const field = screen.getByRole('combobox');
  await userEvent.click(field);
  await userEvent.click(screen.getByText('Banana'));
  expect(screen.queryByRole('grid')).not.toBeInTheDocument();
  await userEvent.click(field);
  expect(screen.getByRole('grid')).toBeInTheDocument();
});

it('MultiColumnCombobox, MentionInput and DateRangePicker send their value with a form', () => {
  const { container } = render(
    <form>
      <MultiColumnCombobox name="item" items={items} columns={columns} value="b" onChange={noop} />
      <MentionInput name="text" value="Hi" options={[]} onChange={noop} />
      <DateRangePicker name="days" value={{ from: day, to: undefined }} onChange={noop} />
    </form>,
  );
  const data = new FormData(container.querySelector('form') as HTMLFormElement);
  expect(data.get('item')).toBe('b');
  expect(data.get('text')).toBe('Hi');
  expect(data.getAll('days')).toEqual(['2026-06-10', '']);
});

describe('pasted numbers', () => {
  const paste = (text: string) =>
    fireEvent.paste(screen.getByRole('spinbutton'), { clipboardData: { getData: () => text } });

  it.each([
    ['1.234,56', 1234.56],
    ['€ 1.234.567,80', 1234567.8],
    ['1 234,5 kr', 1234.5],
    ['-12,50', -12.5],
    ['0,125', 0.13],
    ['1.234.567', 1234567],
  ])('CurrencyInput reads %s', (text, value) => {
    const onChange = vi.fn();
    render(<CurrencyInput currency="USD" value={null} onChange={onChange} />);
    // The browser does not paste as well.
    expect(paste(text)).toBe(false);
    expect(onChange).toHaveBeenCalledWith(value);
  });

  it.each(['1,234', '1.234', '1,234.56', '12', 'abc'])('leaves %s to the browser', (text) => {
    const onChange = vi.fn();
    render(<NumberInput value={null} onChange={onChange} />);
    expect(paste(text)).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
  });
});

it('an InputGroup shows that its input is invalid, and a TransferList that an item is disabled', () => {
  render(
    <>
      <InputGroup data-testid="group">
        <Input aria-invalid />
      </InputGroup>
      <TransferList
        items={[{ value: 'a', label: 'Apple', disabled: true }]}
        value={[]}
        onChange={noop}
      />
    </>,
  );
  // The input in the group has no border that could turn red.
  expect(screen.getByTestId('group')).toHaveClass(
    'oui:has-aria-[invalid=true]:border-[var(--color-danger)]',
  );
  expect(screen.getByText('Apple').closest('label')).toHaveClass('oui:has-disabled:opacity-50');
});

it('a reset button outside the Form resets the values that are sent', async () => {
  const onSubmit = vi.fn();
  function Demo() {
    const form = useForm({ defaultValues: { name: 'Ann' } });
    return (
      <>
        <Form id="person" form={form} onSubmit={onSubmit}>
          <Input aria-label="Name" {...form.register('name')} />
          <button type="submit">Save</button>
        </Form>
        <button type="reset" form="person">
          <span>Reset</span>
        </button>
      </>
    );
  }
  render(<Demo />);
  await userEvent.type(screen.getByRole('textbox'), 'ika');
  await userEvent.click(screen.getByText('Reset'));
  expect(screen.getByRole('textbox')).toHaveValue('Ann');
  await userEvent.click(screen.getByText('Save'));
  expect(onSubmit).toHaveBeenCalledWith({ name: 'Ann' }, expect.anything());
});

it('TextareaAutosize shrinks when its form is reset', async () => {
  render(
    <form>
      <TextareaAutosize defaultValue="one" maxRows={20} />
      <button type="reset">Reset</button>
    </form>,
  );
  const field = screen.getByRole<HTMLTextAreaElement>('textbox');
  Object.defineProperty(field, 'scrollHeight', {
    get: () => field.value.split('\n').length * 20,
  });
  fireEvent.input(field, { target: { value: '1\n2\n3\n4\n5' } });
  const tall = Number.parseFloat(field.style.height);
  fireEvent.click(screen.getByText('Reset'));
  await waitFor(() => expect(Number.parseFloat(field.style.height)).toBe(tall - 80));
});
