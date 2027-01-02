import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AsyncSelect } from './AsyncSelect';
import { Checkbox } from './Checkbox';
import { Combobox, MultiColumnCombobox } from './Combobox';
import { FileUpload } from './FileUpload';
import { Field, Form, Input } from './Form';
import { MaskedInput } from './MaskedInput';
import { MultiSelect } from './MultiSelect';
import { NumberInput } from './NumberInput';
import { PasswordInput } from './PasswordInput';
import { PinInput } from './PinInput';
import { RadioGroup } from './RadioGroup';
import { Rating } from './Rating';
import { RangeSlider, Slider } from './Slider';
import { TagInput } from './TagInput';
import { TimePicker, type TimeValue } from './TimePicker';

const options = [
  { value: 'a', label: 'Apple' },
  { value: 'b', label: 'Banana' },
];

describe('in a disabled fieldset', () => {
  const controls: [string, string, string, (onChange: () => void) => ReactNode][] = [
    ['Slider', 'slider', 'ArrowRight', (c) => <Slider value={[5]} onValueChange={c} />],
    [
      'RangeSlider',
      'slider',
      'ArrowRight',
      (c) => <RangeSlider value={[5, 9]} onValueChange={c} />,
    ],
    ['Rating', 'slider', 'ArrowRight', (c) => <Rating value={2} onChange={c} />],
    ['Checkbox', 'checkbox', ' ', (c) => <Checkbox checked={false} onChange={c} />],
    [
      'RadioGroup',
      'radio',
      'ArrowDown',
      (c) => <RadioGroup options={options} value="a" onChange={c} />,
    ],
  ];

  it.each(controls)('%s does not change with the keyboard', async (_, role, key, renderControl) => {
    const onChange = vi.fn();
    const view = (disabled: boolean) => (
      <fieldset disabled={disabled}>{renderControl(onChange)}</fieldset>
    );
    const { rerender } = render(view(true));
    // Not userEvent, which sends no keys to what is in a disabled fieldset. Browsers do.
    const press = () => {
      const control = screen.getAllByRole(role)[0];
      if (!control) throw new Error('no control');
      act(() => control.focus());
      fireEvent.keyDown(control, { key });
      fireEvent.keyUp(control, { key });
    };
    press();
    expect(onChange).not.toHaveBeenCalled();

    rerender(view(false));
    // The change of the fieldset is noticed after the render.
    await act(() => Promise.resolve());
    press();
    expect(onChange).toHaveBeenCalledOnce();
  });

  it('FileUpload takes no dropped files', async () => {
    const onFiles = vi.fn();
    render(
      <fieldset disabled>
        <FileUpload onFiles={onFiles} />
      </fieldset>,
    );
    const zone = screen.getByRole('button');
    expect(zone).toHaveAttribute('aria-disabled', 'true');
    await act(async () => {
      fireEvent.drop(zone, {
        dataTransfer: { files: [new File(['x'], 'a.txt')], types: ['Files'] },
      });
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(onFiles).not.toHaveBeenCalled();
  });

  it('what is in the legend stays enabled, as for native fields', () => {
    render(
      <fieldset disabled>
        <legend>
          <Checkbox aria-label="On" checked={false} onChange={vi.fn()} />
        </legend>
        <Checkbox aria-label="Off" checked={false} onChange={vi.fn()} />
      </fieldset>,
    );
    expect(screen.getByRole('checkbox', { name: 'On' })).not.toHaveAttribute('aria-disabled');
    expect(screen.getByRole('checkbox', { name: 'Off' })).toHaveAttribute('aria-disabled', 'true');
  });
});

it('a disabled, required FileUpload does not block the form', () => {
  const { container } = render(
    <form>
      <FileUpload required disabled onFiles={vi.fn()} />
    </form>,
  );
  expect(container.querySelector('form')?.checkValidity()).toBe(true);
});

describe('Combobox', () => {
  it('has no clear button when it is disabled or has no value', () => {
    const props = { options, onChange: vi.fn() };
    const { rerender } = render(<Combobox {...props} value="a" disabled />);
    expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument();
    // What a form library gives for a field without a default value.
    rerender(<Combobox {...props} value={undefined as unknown as null} />);
    expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument();
    rerender(<Combobox {...props} value="a" />);
    expect(screen.getByRole('button', { name: 'Clear' })).toBeInTheDocument();
  });

  it.each([
    [
      'Combobox',
      (value: string | null, onChange: (value: string | null) => void) => (
        <Combobox options={options} value={value} onChange={onChange} />
      ),
    ],
    [
      'MultiColumnCombobox',
      (value: string | null, onChange: (value: string | null) => void) => (
        <MultiColumnCombobox
          items={[{ id: 'a', name: 'Apple' }]}
          columns={[{ key: 'name', header: 'Name' }]}
          value={value}
          onChange={onChange}
        />
      ),
    ],
  ])('%s keeps the focus when it is cleared with the keyboard', async (_, control) => {
    function Example() {
      const [value, setValue] = useState<string | null>('a');
      return control(value, setValue);
    }
    render(<Example />);
    await userEvent.tab();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: /^Clear/ })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(screen.queryByRole('button', { name: /^Clear/ })).not.toBeInTheDocument();
    expect(screen.getByRole('combobox')).toHaveFocus();
  });
});

it('AsyncSelect does not show the answers to the old text when it opens again', async () => {
  function Example() {
    const [value, setValue] = useState<string | null>(null);
    return (
      <AsyncSelect
        debounceMs={0}
        queryKey={(query) => ['fruit', query]}
        queryFn={() => Promise.resolve(options)}
        value={value}
        onChange={setValue}
      />
    );
  }
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Example />
    </QueryClientProvider>,
  );
  const field = screen.getByRole('combobox');
  await userEvent.type(field, 'ban');
  await userEvent.click(await screen.findByRole('option', { name: 'Banana' }));
  expect(field).toHaveValue('Banana');
  await userEvent.click(field);
  expect(field).toHaveValue('');
  expect(screen.queryByRole('option')).not.toBeInTheDocument();
});

it.each(['Combobox', 'AsyncSelect'])(
  'react-hook-form moves the focus to a %s with an error',
  async (name) => {
    function Example() {
      const { control, handleSubmit } = useForm<{ fruit: string | null }>({
        defaultValues: { fruit: null },
      });
      return (
        <form onSubmit={(event) => void handleSubmit(() => undefined)(event)}>
          <Controller
            control={control}
            name="fruit"
            rules={{ required: true }}
            render={({ field }) =>
              name === 'Combobox' ? (
                <Combobox options={options} {...field} />
              ) : (
                <AsyncSelect
                  queryKey={(query) => [query]}
                  queryFn={() => Promise.resolve(options)}
                  {...field}
                />
              )
            }
          />
          <button type="submit">Send</button>
        </form>
      );
    }
    render(
      <QueryClientProvider client={new QueryClient()}>
        <Example />
      </QueryClientProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(screen.getByRole('combobox')).toHaveFocus());
  },
);

it('Enter in the search field of a MultiSelect does not send the form', async () => {
  const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
  render(
    <form onSubmit={onSubmit}>
      <MultiSelect options={options} value={[]} onChange={vi.fn()} />
      <button type="submit">Send</button>
    </form>,
  );
  await userEvent.click(screen.getAllByRole('button')[0] as HTMLElement);
  await userEvent.type(screen.getByRole('combobox'), 'xyz{Enter}');
  expect(onSubmit).not.toHaveBeenCalled();
});

describe('TimePicker', () => {
  it.each([
    ['a 12-hour clock', true, 17],
    ['a 24-hour clock', false, 5],
  ])('the hour can be emptied and typed again on %s', async (_, hour12, expected) => {
    const onChange = vi.fn();
    function Example() {
      const [value, setValue] = useState<TimeValue>({ hours: 15, minutes: 20 });
      return (
        <TimePicker
          hour12={hour12}
          value={value}
          onChange={(next) => {
            onChange(next);
            setValue(next);
          }}
        />
      );
    }
    render(<Example />);
    await userEvent.click(screen.getByRole('button'));
    const hours = screen.getByRole('spinbutton', { name: /hour/i });
    await userEvent.clear(hours);
    expect(hours).toHaveValue(null);
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.type(hours, '5');
    expect(hours).toHaveValue(5);
    expect(onChange).toHaveBeenLastCalledWith({ hours: expected, minutes: 20 });
    // Left empty, it shows the time that is still set.
    await userEvent.clear(hours);
    await userEvent.tab();
    expect(hours).toHaveValue(5);
  });
});

describe('Form', () => {
  function Example({ onSubmit }: { onSubmit: (values: { name: string }) => void }) {
    const form = useForm({ defaultValues: { name: 'Ada' } });
    return (
      <Form form={form} onSubmit={(values) => onSubmit(values)}>
        <Input aria-label="Name" {...form.register('name')} />
        <button type="reset">Reset</button>
        <button type="submit">Send</button>
        <button
          type="button"
          onClick={() => form.reset(undefined, { keepErrors: true, keepDirty: true })}
        >
          Reset values
        </button>
        <output>{form.formState.isDirty ? 'changed' : 'same'}</output>
      </Form>
    );
  }

  it('a reset button resets the values that are sent, not only what the fields show', async () => {
    const onSubmit = vi.fn();
    render(<Example onSubmit={onSubmit} />);
    const field = screen.getByLabelText('Name');
    await userEvent.type(field, ' Lovelace');
    expect(screen.getByRole('status')).toHaveTextContent('changed');
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(field).toHaveValue('Ada');
    expect(screen.getByRole('status')).toHaveTextContent('same');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ name: 'Ada' }));
  });

  it('calls onReset once, and resets fields that are not registered', async () => {
    const onReset = vi.fn();
    function WithOwnField() {
      const form = useForm({ defaultValues: { name: 'Ada' } });
      return (
        <Form form={form} onSubmit={vi.fn()} onReset={onReset}>
          <Input aria-label="Name" {...form.register('name')} />
          <input aria-label="Own" defaultValue="old" />
          <button type="reset">Reset</button>
        </Form>
      );
    }
    render(<WithOwnField />);
    await userEvent.type(screen.getByLabelText('Own'), 'er');
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByLabelText('Own')).toHaveValue('old');
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it('leaves the options of form.reset() alone', async () => {
    render(<Example onSubmit={vi.fn()} />);
    await userEvent.type(screen.getByLabelText('Name'), '!');
    await userEvent.click(screen.getByRole('button', { name: 'Reset values' }));
    expect(screen.getByLabelText('Name')).toHaveValue('Ada');
    expect(screen.getByRole('status')).toHaveTextContent('changed');
  });
});

describe('Field', () => {
  it('keeps the id and the invalid state of its control', () => {
    render(
      <Field label="City">
        <Input id="city" aria-invalid />
      </Field>,
    );
    const field = screen.getByLabelText('City');
    expect(field).toHaveAttribute('id', 'city');
    expect(field).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('paste', () => {
  // The library of PinInput looks for the icons of password managers, which needs a layout.
  beforeEach(() => {
    document.elementFromPoint = () => null;
  });

  it('PinInput takes a code that is written in groups', async () => {
    const onChange = vi.fn();
    render(<PinInput value="" onChange={onChange} />);
    await userEvent.click(screen.getByRole('textbox'));
    await userEvent.paste('123 456');
    expect(onChange).toHaveBeenLastCalledWith('123456');
    await userEvent.paste('123–456');
    expect(onChange).toHaveBeenLastCalledWith('123456');
  });

  it('MaskedInput does not cut a text before it takes out what does not belong in it', async () => {
    function Example() {
      const [value, setValue] = useState('99');
      return <MaskedInput aria-label="Code" mask="999999" value={value} onChange={setValue} />;
    }
    render(<Example />);
    const field = screen.getByRole<HTMLInputElement>('textbox');
    await userEvent.tripleClick(field);
    await userEvent.paste('123 456');
    expect(field).toHaveValue('123456');
    expect(field.selectionStart).toBe(6);
  });
});

it('PasswordInput measures a password that react-hook-form registers', async () => {
  function Example() {
    const { register } = useForm({ defaultValues: { password: 'abcdefgh' } });
    return (
      <form>
        <PasswordInput aria-label="Password" showStrength {...register('password')} />
        <button type="reset">Reset</button>
      </form>
    );
  }
  render(<Example />);
  const strength = screen.getByRole('progressbar');
  expect(strength).toHaveAttribute('aria-valuenow', '25');
  await userEvent.type(screen.getByLabelText('Password'), 'X1!');
  expect(strength).toHaveAttribute('aria-valuenow', '100');
  await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
  await waitFor(() => expect(strength).not.toHaveAttribute('aria-valuenow', '100'));
});

it('a NumberInput with decimals and a minimum does not block the form', () => {
  const { container } = render(
    <form>
      <NumberInput min={0} precision={2} value={1.25} onChange={vi.fn()} />
    </form>,
  );
  expect(container.querySelector('form')?.checkValidity()).toBe(true);
});

it('TagInput drops its error when the text changes', async () => {
  render(<TagInput value={[]} onChange={vi.fn()} validate={() => 'Not an email address'} />);
  const field = screen.getByRole('textbox');
  await userEvent.type(field, 'x{Enter}');
  expect(screen.getByRole('alert')).toBeInTheDocument();
  await userEvent.clear(field);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(field).not.toHaveAttribute('aria-invalid');
});

it('FileUpload opens the file dialog with Enter', async () => {
  const open = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {});
  render(<FileUpload onFiles={vi.fn()} />);
  screen.getByRole('button').focus();
  await userEvent.keyboard('{Enter}');
  await waitFor(() => expect(open).toHaveBeenCalledTimes(1));
  open.mockRestore();
});
