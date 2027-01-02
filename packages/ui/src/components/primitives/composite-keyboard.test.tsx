import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { useState, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Button } from './Button';
import { MultiColumnCombobox } from './Combobox';
import { ContextMenu } from './ContextMenu';
import { DropDownTree } from './DropDownTree';
import { RadioGroup } from './RadioGroup';
import { SplitButton } from './SplitButton';
import { SwatchPicker } from './SwatchPicker';
import { Tabs } from './Tabs';
import { Toolbar } from './Toolbar';
import { TreeView } from './TreeView';

const nodes = [
  {
    id: 'eng',
    label: 'Engineering',
    children: [
      { id: 'fe', label: 'Frontend' },
      { id: 'be', label: 'Backend' },
    ],
  },
  { id: 'design', label: 'Design' },
];

const rtl = (children: ReactNode) => render(<div dir="rtl">{children}</div>);
const item = (name: string) => screen.getByRole('treeitem', { name });

describe('right-to-left text', () => {
  const items = ['One', 'Two', 'Three'].map((label) => ({ label, content: `Panel ${label}` }));

  it('Tabs move with the arrow that points to the next tab', async () => {
    rtl(<Tabs items={items} />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Two' })).toHaveFocus();
    expect(screen.getByRole('tab', { name: 'Two', selected: true })).toBeInTheDocument();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'One', selected: true })).toHaveFocus();
  });

  it('left-to-right Tabs stay as they were', async () => {
    render(<Tabs items={items} />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Two', selected: true })).toHaveFocus();
  });

  it('RadioGroup does too, and up and down keep their meaning', async () => {
    const onChange = vi.fn();
    const options = ['a', 'b', 'c'].map((value) => ({ value, label: value }));
    rtl(<RadioGroup options={options} value="a" onChange={onChange} />);
    screen.getByRole('radio', { name: 'a' }).focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(onChange).toHaveBeenLastCalledWith('b');
    screen.getByRole('radio', { name: 'a' }).focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(onChange).toHaveBeenLastCalledWith('b');
    screen.getByRole('radio', { name: 'a' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenLastCalledWith('c');
  });

  it('TreeView opens branches with the left arrow', async () => {
    rtl(<TreeView nodes={nodes} />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowLeft}');
    expect(item('Engineering')).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{ArrowRight}');
    expect(item('Engineering')).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('TreeView', () => {
  it('opens, closes and moves with the arrow keys', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const { container } = render(<TreeView aria-label="Teams" nodes={nodes} onSelect={onSelect} />);
    await user.tab();
    expect(item('Engineering')).toHaveFocus();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(item('Frontend')).toHaveFocus();
    expect(item('Frontend')).toHaveAttribute('aria-level', '2');
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(item('Design')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(item('Design')).toHaveFocus();
    await user.keyboard('b');
    expect(item('Backend')).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(item('Engineering')).toHaveFocus();
    expect(onSelect).not.toHaveBeenCalled();
    await user.keyboard('{End}{Enter}');
    expect(onSelect).toHaveBeenCalledWith('design');
    expect(await axe(container)).toHaveNoViolations();
  });

  it('is one tab stop, also when the focused node disappears', async () => {
    const user = userEvent.setup();
    render(<TreeView nodes={nodes} defaultExpandedIds={['eng']} />);
    const stops = () => screen.getAllByRole('treeitem').filter((node) => node.tabIndex === 0);
    await user.tab();
    await user.keyboard('{ArrowDown}');
    expect(stops()).toEqual([item('Frontend')]);
    fireEvent.click(item('Engineering'));
    expect(stops()).toEqual([item('Engineering')]);
    await user.tab();
    await user.tab();
  });
});

describe('DropDownTree', () => {
  it('picks with the keyboard, and opens a branch that cannot be picked', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <DropDownTree label="Team" nodes={nodes} value={undefined} onChange={onChange} leafOnly />,
    );
    await user.click(screen.getByRole('button', { name: 'Team Select…' }));
    (await screen.findByRole('treeitem', { name: 'Engineering' })).focus();
    await user.keyboard('{Enter}');
    expect(onChange).not.toHaveBeenCalled();
    expect(await axe(screen.getByRole('tree'))).toHaveNoViolations();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenCalledWith('fe');
  });

  it('starts on the picked node', async () => {
    render(
      <DropDownTree
        label="Team"
        nodes={nodes}
        value="be"
        onChange={vi.fn()}
        defaultExpandedIds={['eng']}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Team Backend' }));
    const picked = await screen.findByRole('treeitem', { name: 'Backend', selected: true });
    expect(picked).toHaveAttribute('tabindex', '0');
  });
});

describe('ContextMenu', () => {
  const setup = () => {
    const onRename = vi.fn();
    render(
      <ContextMenu
        aria-label="Actions"
        items={[
          { label: 'Rename', onClick: onRename },
          { label: 'Move', disabled: true },
          { label: 'Delete' },
        ]}
      >
        <button type="button">File</button>
      </ContextMenu>,
    );
    const file = screen.getByRole('button', { name: 'File' });
    file.focus();
    fireEvent.contextMenu(file);
    return { file, onRename };
  };
  const entry = (name: string) => screen.getByRole('menuitem', { name });

  it('moves between items, skips disabled ones, and goes around', async () => {
    setup();
    expect(screen.getByRole('menu', { name: 'Actions' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(entry('Rename')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(entry('Delete')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(entry('Rename')).toHaveFocus();
    await userEvent.keyboard('{End}');
    expect(entry('Delete')).toHaveFocus();
    await userEvent.keyboard('r');
    expect(entry('Rename')).toHaveFocus();
    expect(await axe(screen.getByRole('menu'))).toHaveNoViolations();
  });

  it.each(['{Escape}', '{Tab}'])('closes with %s and gives focus back', async (key) => {
    const { file } = setup();
    await userEvent.keyboard(`{ArrowDown}${key}`);
    expect(screen.queryByRole('menu')).toBeNull();
    expect(file).toHaveFocus();
  });

  it('runs an action, then gives focus back', async () => {
    const { file, onRename } = setup();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onRename).toHaveBeenCalledOnce();
    expect(file).toHaveFocus();
  });
});

it('SplitButton runs the picked action, and not a disabled one', async () => {
  // jsdom lays nothing out, and Headless UI closes a menu whose button has no size.
  const layout = vi
    .spyOn(Element.prototype, 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(0, 0, 100, 100));
  const user = userEvent.setup();
  const onSave = vi.fn();
  const onSelect = vi.fn();
  const onDisabled = vi.fn();
  render(
    <SplitButton
      label="Save"
      onClick={onSave}
      actions={[
        { label: 'Print', onSelect: onDisabled, disabled: true },
        { label: 'Save as draft', onSelect },
      ]}
    />,
  );
  const more = screen.getByRole('button', { name: 'More actions' });
  await user.click(more);
  await user.click(await screen.findByRole('menuitem', { name: 'Print' }));
  expect(onDisabled).not.toHaveBeenCalled();
  await user.click(screen.getByRole('menuitem', { name: 'Save as draft' }));
  expect(onSelect).toHaveBeenCalledOnce();
  expect(onSave).not.toHaveBeenCalled();
  layout.mockRestore();
});

it('SwatchPicker is one tab stop, and the arrow keys pick', async () => {
  function Example() {
    const [value, setValue] = useState('#00f');
    return <SwatchPicker swatches={['#f00', '#0f0', '#00f']} value={value} onChange={setValue} />;
  }
  render(<Example />);
  await userEvent.tab();
  expect(screen.getByRole('radio', { name: '#00f' })).toHaveFocus();
  await userEvent.keyboard('{ArrowRight}');
  expect(screen.getByRole('radio', { name: '#f00', checked: true })).toHaveFocus();
  await userEvent.tab();
  expect(document.body).toHaveFocus();
});

it('Toolbar moves between its buttons, and leaves fields alone', async () => {
  render(
    <Toolbar
      aria-label="Format"
      groups={[
        [<Button key="b">Bold</Button>, <Button key="i">Italic</Button>],
        [<input key="s" aria-label="Size" />],
      ]}
      overflow={[{ items: [{ label: 'Clear' }] }]}
    />,
  );
  await userEvent.tab();
  await userEvent.keyboard('{ArrowRight}');
  expect(screen.getByRole('button', { name: 'Italic' })).toHaveFocus();
  await userEvent.keyboard('{ArrowRight}');
  expect(screen.getByRole('button', { name: 'More actions' })).toHaveFocus();
  screen.getByRole('textbox').focus();
  await userEvent.keyboard('{ArrowRight}');
  expect(screen.getByRole('textbox')).toHaveFocus();
});

it('MultiColumnCombobox points at the active row', async () => {
  const { container } = render(
    <MultiColumnCombobox
      label="Product"
      items={[
        { id: '1', sku: 'A-100' },
        { id: '2', sku: 'B-200' },
      ]}
      columns={[{ key: 'sku', header: 'SKU' }]}
      value={null}
      onChange={vi.fn()}
    />,
  );
  await userEvent.click(screen.getByRole('combobox'));
  await userEvent.keyboard('{ArrowDown}{ArrowDown}');
  const active = screen.getByRole('combobox').getAttribute('aria-activedescendant') ?? '';
  expect(document.getElementById(active)).toBe(screen.getByRole('row', { name: 'B-200' }));
  expect(await axe(container)).toHaveNoViolations();
});
