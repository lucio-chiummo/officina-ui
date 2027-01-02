import { act, createEvent, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { expect, it, vi } from 'vitest';

import { AnimatedNumber } from './AnimatedNumber';
import { Avatar } from './Avatar';
import { Carousel } from './Carousel';
import { Chat } from './Chat';
import { Chip } from './Chip';
import { Combobox } from './Combobox';
import { CheckboxGroup, Field, Form, Input, SwitchGroup } from './Form';
import { MentionInput } from './MentionInput';
import { Meter } from './Meter';
import { MultiSelect } from './MultiSelect';
import { PasswordInput } from './PasswordInput';
import { Rating } from './Rating';
import { TagInput } from './TagInput';
import { Window } from './Window';

/** The Enter that accepts a word of an input method, in most browsers and in Safari. */
const composingEnters = [
  { key: 'Enter', isComposing: true },
  { key: 'Enter', keyCode: 229 },
];

it('Chat and TagInput leave the Enter of an input method alone', () => {
  const onSend = vi.fn();
  const onTags = vi.fn();
  render(
    <>
      <Chat messages={[]} onSend={onSend} />
      <TagInput value={[]} onChange={onTags} aria-label="Tags" />
    </>,
  );
  const chat = screen.getByRole('textbox', { name: 'Message input' });
  const tags = screen.getByRole('textbox', { name: 'Tags' });
  fireEvent.change(chat, { target: { value: '日本' } });
  fireEvent.change(tags, { target: { value: '日本' } });
  for (const key of composingEnters) {
    fireEvent.keyDown(chat, key);
    fireEvent.keyDown(tags, key);
  }
  expect(onSend).not.toHaveBeenCalled();
  expect(onTags).not.toHaveBeenCalled();
  fireEvent.keyDown(chat, { key: 'Enter' });
  fireEvent.keyDown(tags, { key: 'Enter' });
  expect(onSend).toHaveBeenCalledTimes(1);
  expect(onTags).toHaveBeenCalledWith(['日本']);
});

function Mentions({ start = '', onValue }: { start?: string; onValue?: (value: string) => void }) {
  const [value, setValue] = useState(start);
  return (
    <MentionInput
      aria-label="Comment"
      value={value}
      onChange={(next) => {
        setValue(next);
        onValue?.(next);
      }}
      options={[
        { id: '1', label: 'Jörg' },
        { id: '2', label: 'Ada' },
      ]}
    />
  );
}

it('MentionInput adds a mention before other text, and leaves the caret after it', async () => {
  const user = userEvent.setup();
  const onValue = vi.fn();
  render(<Mentions start="Ask  about it" onValue={onValue} />);
  const field = screen.getByRole<HTMLTextAreaElement>('textbox');
  await user.type(field, '@jö', { initialSelectionStart: 4, initialSelectionEnd: 4 });
  expect(screen.getAllByRole('option')).toHaveLength(1);
  await user.keyboard('{Enter}');
  expect(onValue).toHaveBeenLastCalledWith('Ask @[Jörg](1)  about it');
  expect(field.selectionStart).toBe('Ask @[Jörg](1) '.length);
});

it('MentionInput offers nothing in an email address, or after leaving', async () => {
  const user = userEvent.setup();
  render(<Mentions />);
  await user.type(screen.getByRole('textbox'), 'bob@a');
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  await user.type(screen.getByRole('textbox'), ' @a');
  expect(screen.getByRole('listbox')).toBeInTheDocument();
  await user.tab();
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
});

it('MultiSelect selects all but the disabled options, and keeps other values', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  const options = [
    { value: 'a', label: 'A' },
    { value: 'b', label: 'B', disabled: true },
    { value: 'c', label: 'C' },
  ];
  const { rerender } = render(
    <MultiSelect options={options} value={['x']} onChange={onChange} showSelectAll />,
  );
  await user.click(screen.getByRole('button'));
  await user.click(screen.getByRole('button', { name: 'Select all' }));
  expect(onChange).toHaveBeenLastCalledWith(['x', 'a', 'c']);
  rerender(
    <MultiSelect options={options} value={['x', 'a', 'c']} onChange={onChange} showSelectAll />,
  );
  await user.click(screen.getByRole('button', { name: 'Clear all' }));
  expect(onChange).toHaveBeenLastCalledWith(['x']);
});

it('Combobox takes objects as values', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const options = ['A', 'B'].map((label) => ({ value: { label }, label }));
  render(<Combobox options={options} value={null} onChange={() => {}} />);
  await userEvent.click(screen.getByRole('combobox'));
  expect(screen.getAllByRole('option')).toHaveLength(2);
  expect(error).not.toHaveBeenCalled();
  error.mockRestore();
});

function Address() {
  const form = useForm({ defaultValues: { address: { city: '' } } });
  return (
    <Form form={form} onSubmit={() => {}}>
      <Field name="address.city" label="City" required hint="Where you live">
        <Input {...form.register('address.city', { required: 'Enter a city' })} />
      </Field>
      <button type="submit">Send</button>
    </Form>
  );
}

it('Field shows the error of a nested field, and says that it is required', async () => {
  render(<Address />);
  const city = screen.getByLabelText(/City/);
  expect(city).toBeRequired();
  expect(city).toHaveAccessibleDescription('Where you live');
  await userEvent.click(screen.getByRole('button'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Enter a city');
  expect(city).toHaveAccessibleDescription('Enter a city');
  // No id of the hint, which is gone.
  expect(city.getAttribute('aria-describedby')).toBe(screen.getByRole('alert').id);
});

it('Field marks the components in it as invalid', () => {
  render(
    <>
      <Field label="Country" error="Choose one">
        <Combobox options={[]} value={null} onChange={() => {}} />
      </Field>
      <Field label="Tags" error="Add one">
        <TagInput value={[]} onChange={() => {}} />
      </Field>
      <Field label="Secret">
        <PasswordInput invalid />
      </Field>
    </>,
  );
  expect(screen.getByLabelText('Country')).toBeInvalid();
  expect(screen.getByLabelText('Tags')).toBeInvalid();
  expect(screen.getByLabelText('Secret')).toBeInvalid();
});

it('CheckboxGroup submits the checked options', () => {
  const { container } = render(
    <form>
      <CheckboxGroup
        name="topics"
        value={['b', 'c']}
        onChange={() => {}}
        options={['a', 'b', 'c'].map((value) => ({ value, label: value }))}
      />
    </form>,
  );
  expect(new FormData(container.querySelector('form')!).getAll('topics')).toEqual(['b', 'c']);
});

it('two SwitchGroups with the same options have no id in common', () => {
  const options = [{ value: 'email', label: 'Email' }];
  render(
    <>
      <SwitchGroup options={options} value={[]} onChange={() => {}} />
      <SwitchGroup options={options} value={[]} onChange={() => {}} />
    </>,
  );
  const [first, second] = screen.getAllByRole('switch');
  expect(first!.id).not.toBe(second!.id);
});

it('Chip puts its two buttons side by side', async () => {
  const onClick = vi.fn();
  const onRemove = vi.fn();
  render(
    <Chip interactive onClick={onClick} onRemove={onRemove}>
      Design
    </Chip>,
  );
  expect(document.querySelector('button button')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Remove' }));
  expect(onRemove).toHaveBeenCalledTimes(1);
  expect(onClick).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Design' }));
  expect(onClick).toHaveBeenCalledTimes(1);
});

it('Rating keeps the page from scrolling with its keys, and leaves the others alone', () => {
  const onChange = vi.fn();
  render(<Rating value={2} onChange={onChange} />);
  const slider = screen.getByRole('slider');
  const press = (key: string) => {
    const event = createEvent.keyDown(slider, { key });
    fireEvent(slider, event);
    return event.defaultPrevented;
  };
  expect(press('ArrowDown')).toBe(true);
  expect(press('End')).toBe(true);
  expect(press('Tab')).toBe(false);
  expect(onChange.mock.calls).toEqual([[1], [5]]);
});

it('Meter reads out fractions, its caption, and nothing past its ends', () => {
  const { rerender } = render(
    <Meter value={0.4} max={1} aria-label="Load" valueLabel="40% of a core" />,
  );
  const meter = screen.getByRole('meter');
  expect(meter).toHaveAttribute('aria-valuenow', '0.4');
  expect(meter).toHaveAttribute('aria-valuetext', '40% of a core');
  rerender(<Meter value={130} aria-label="Load" />);
  expect(meter).toHaveAttribute('aria-valuenow', '100');
  rerender(<Meter value={-5} aria-label="Load" />);
  expect(meter).toHaveAttribute('aria-valuenow', '0');
});

it('Avatar does not cut an emoji or a rare letter in half', () => {
  render(<Avatar name="🦊 𠮷田" />);
  expect(screen.getByRole('img', { name: '🦊 𠮷田' })).toHaveTextContent('🦊𠮷');
});

it('Carousel has no slide for a child that is not there', () => {
  render(<Carousel>{[<p key="a">A</p>, false, <p key="b">B</p>]}</Carousel>);
  const { parentElement } = screen.getByText('A').parentElement!;
  expect(parentElement!.children).toHaveLength(2);
});

it('AnimatedNumber announces the value only, and goes on from the number it shows', async () => {
  const format = (value: number) => value.toFixed(0);
  const shown = () => Number(screen.getByRole('status').firstElementChild!.textContent);
  const { rerender } = render(<AnimatedNumber value={0} format={format} duration={5} />);
  rerender(<AnimatedNumber value={1000} format={format} duration={5} />);
  await waitFor(() => expect(shown()).toBeGreaterThan(0));
  expect(screen.getByText('1000')).not.toHaveAttribute('aria-hidden');
  expect(screen.getByRole('status').firstElementChild).toHaveAttribute('aria-hidden', 'true');
  rerender(<AnimatedNumber value={2000} format={format} duration={5} />);
  await act(() => new Promise((resolve) => setTimeout(resolve, 60)));
  // The first animation has barely begun, so this is far from 1000.
  expect(shown()).toBeLessThan(900);
});

it('Window stays in reach, and stops moving when the touch is cancelled', () => {
  render(
    <Window open onClose={() => {}} title="Tools">
      Body
    </Window>,
  );
  // jsdom has no pointer events, so these are mouse events under their names.
  const pointer = (target: Node, type: string, at = 0) =>
    fireEvent(target, new MouseEvent(type, { bubbles: true, clientX: at, clientY: at }));
  const dialog = screen.getByRole('dialog');
  const bar = screen.getByText('Tools').parentElement!;
  pointer(bar, 'pointerdown');
  pointer(document, 'pointermove', 9000);
  expect(dialog.style.left).toBe(`${window.innerWidth - 80}px`);
  expect(dialog.style.top).toBe(`${window.innerHeight - 40}px`);
  pointer(document, 'pointercancel');
  pointer(document, 'pointermove', 10);
  expect(dialog.style.left).toBe(`${window.innerWidth - 80}px`);
});

it('two quick clicks on the maximize button of a Window leave it as it was', async () => {
  render(
    <Window open onClose={() => {}} title="Tools">
      Body
    </Window>,
  );
  await userEvent.dblClick(screen.getByRole('button', { name: 'Maximize window' }));
  expect(screen.getByRole('button', { name: 'Maximize window' })).toBeInTheDocument();
});
