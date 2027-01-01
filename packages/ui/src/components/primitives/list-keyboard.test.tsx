import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Combobox, MultiColumnCombobox } from './Combobox';
import { MentionInput } from './MentionInput';
import { Modal } from './Modal';
import { MultiSelect } from './MultiSelect';

const options = [
  { value: 'a', label: 'Apple' },
  { value: 'b', label: 'Banana', disabled: true },
  { value: 'c', label: 'Cherry' },
];

/** The option that screen readers hear. */
const active = () => {
  const id = document.activeElement?.getAttribute('aria-activedescendant');
  return id ? document.getElementById(id)?.textContent : null;
};

describe('Combobox', () => {
  function Example({ onChange = vi.fn() }: { onChange?: (value: string | null) => void }) {
    const [value, setValue] = useState<string | null>(null);
    return (
      <>
        <Combobox
          aria-label="Fruit"
          options={options}
          value={value}
          onChange={(next) => {
            setValue(next);
            onChange(next);
          }}
        />
        <button type="button">After</button>
      </>
    );
  }

  it('announces the active option without an id, and skips disabled ones', async () => {
    const onChange = vi.fn();
    const { container } = render(<Example onChange={onChange} />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    expect(active()).toBe('Apple');
    await userEvent.keyboard('{ArrowDown}');
    expect(active()).toBe('Cherry');
    await userEvent.keyboard('{ArrowDown}');
    expect(active()).toBe('Cherry');
    expect(await axe(container)).toHaveNoViolations();
    await userEvent.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith('c');
  });

  it('closes when focus leaves, in one Tab', async () => {
    render(<Example />);
    await userEvent.tab();
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('does not pick an option that typing has moved', async () => {
    const onChange = vi.fn();
    render(<Example onChange={onChange} />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}ch{Enter}');
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenCalledWith('c');
  });

  it('stays open when the list itself is pressed', async () => {
    render(<Example />);
    await userEvent.tab();
    await userEvent.click(screen.getByRole('listbox'));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await userEvent.keyboard('zzz');
    await userEvent.click(screen.getByText('No results'));
    expect(screen.getByRole('combobox')).toHaveFocus();
  });

  it('opens and closes with its arrow button', async () => {
    render(<Example />);
    const toggle = screen.getByRole('button', { name: 'Toggle' });
    await userEvent.click(toggle);
    expect(screen.getByRole('combobox')).toHaveFocus();
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await userEvent.click(toggle);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('Escape closes the list first, and then the modal around it', async () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="Edit">
        <Example />
      </Modal>,
    );
    await userEvent.click(screen.getByRole('combobox'));
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });
});

describe('MultiSelect', () => {
  function Example({ onBlur }: { onBlur?: () => void }) {
    const [value, setValue] = useState<string[]>([]);
    return (
      <>
        <MultiSelect
          id="fruit"
          options={options}
          value={value}
          onChange={setValue}
          placeholder="Fruit"
          {...(onBlur ? { onBlur } : {})}
        />
        <output>{value.join()}</output>
        <button type="button">After</button>
      </>
    );
  }
  const button = () => document.getElementById('fruit');

  it('picks several with the keyboard, and announces each', async () => {
    const { container } = render(<Example />);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('combobox', { name: 'Fruit' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(active()).toBe('Apple');
    await userEvent.keyboard('{Enter}{ArrowDown}{Enter}');
    expect(screen.getByRole('status')).toHaveTextContent('a,c');
    expect(await axe(container)).toHaveNoViolations();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(button()).toHaveFocus();
  });

  it('searches, and Enter picks the first match', async () => {
    render(<Example />);
    await userEvent.click(button() as HTMLElement);
    await userEvent.keyboard('che{Enter}');
    expect(screen.getByText('c')).toBeInTheDocument();
  });

  it('calls onBlur when focus leaves the whole field, not when the list opens', async () => {
    const onBlur = vi.fn();
    render(<Example onBlur={onBlur} />);
    await userEvent.click(button() as HTMLElement);
    await userEvent.click(screen.getByRole('option', { name: 'Apple' }));
    expect(onBlur).not.toHaveBeenCalled();
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    expect(onBlur).toHaveBeenCalledOnce();
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('stays open when the list itself is pressed', async () => {
    render(<Example />);
    await userEvent.click(button() as HTMLElement);
    await userEvent.click(screen.getByRole('listbox'));
    expect(screen.getByRole('combobox')).toHaveFocus();
  });

  it('closes with a second click on the button', async () => {
    render(<Example />);
    await userEvent.click(button() as HTMLElement);
    await userEvent.click(button() as HTMLElement);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(button()).toHaveFocus();
  });
});

it('MultiColumnCombobox closes when focus leaves', async () => {
  render(
    <MultiColumnCombobox
      label="Product"
      items={[{ id: '1', sku: 'A-100' }]}
      columns={[{ key: 'sku', header: 'SKU' }]}
      value={null}
      onChange={vi.fn()}
    />,
  );
  await userEvent.tab();
  expect(screen.getByRole('grid')).toBeInTheDocument();
  await userEvent.tab();
  expect(screen.queryByRole('grid')).toBeNull();
});

it('MentionInput announces suggestions, and Escape hides them until the next letter', async () => {
  function Example() {
    const [value, setValue] = useState('');
    return (
      <MentionInput
        aria-label="Comment"
        value={value}
        onChange={setValue}
        options={[
          { id: '1', label: 'Ada' },
          { id: '2', label: 'Grace' },
        ]}
      />
    );
  }
  const { container } = render(<Example />);
  const field = screen.getByRole('textbox', { name: 'Comment' });
  await userEvent.type(field, 'Hi @');
  expect(active()).toBe('@Ada');
  await userEvent.keyboard('{ArrowDown}');
  expect(active()).toBe('@Grace');
  expect(await axe(container)).toHaveNoViolations();
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('listbox')).toBeNull();
  await userEvent.keyboard('g');
  expect(active()).toBe('@Grace');
  await userEvent.keyboard('{Enter}');
  expect(field).toHaveValue('Hi @[Grace](2) ');
});

it('scrolls to the active option for the keyboard, not for the mouse', async () => {
  const scroll = vi.fn();
  Element.prototype.scrollIntoView = scroll;
  render(<Combobox aria-label="Fruit" options={options} value={null} onChange={vi.fn()} />);
  await userEvent.tab();
  fireEvent.mouseEnter(screen.getByRole('option', { name: 'Cherry' }));
  expect(scroll).not.toHaveBeenCalled();
  await userEvent.keyboard('{ArrowUp}');
  expect(scroll).toHaveBeenCalledOnce();
});
