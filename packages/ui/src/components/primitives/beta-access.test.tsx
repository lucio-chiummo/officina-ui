import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';

import { AIPrompt } from './AIPrompt';
import { FileItem } from './FileUpload';
import { HoverCard } from './HoverCard';
import { NotificationCenter } from './NotificationCenter';
import { PhoneInput } from './PhoneInput';
import { Spotlight } from './Spotlight';
import { TagInput } from './TagInput';
import { TreeList } from './TreeList';
import { Wizard } from './Wizard';

it('Spotlight keeps focus, has a name, and gives focus back', async () => {
  function Example() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open
        </button>
        <Spotlight open={open} onOpenChange={setOpen} value="" onChange={vi.fn()}>
          <a href="/result">Result</a>
        </Spotlight>
      </>
    );
  }
  render(<Example />);
  await userEvent.click(screen.getByRole('button', { name: 'Open' }));
  const dialog = screen.getByRole('dialog', { name: 'Search' });
  expect(within(dialog).getByPlaceholderText('Search')).toHaveFocus();
  for (let i = 0; i < 4; i++) {
    await userEvent.tab();
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
  }
  await userEvent.keyboard('{Escape}');
  expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus();
});

it('TreeList is one tab stop that the arrow keys move in', async () => {
  const onRowClick = vi.fn();
  const rows = [
    { id: 'src', name: 'src', children: [{ id: 'app', name: 'app.tsx' }] },
    { id: 'readme', name: 'README' },
  ];
  render(
    <TreeList
      rows={rows}
      columns={[
        { key: 'name', header: 'Name' },
        { key: 'note', header: 'Note', render: (row) => <input aria-label={`Note ${row.id}`} /> },
      ]}
      onRowClick={onRowClick}
    />,
  );
  const row = (name: RegExp) => screen.getByRole('row', { name });
  await userEvent.tab();
  expect(screen.getAllByRole('row')[1]).toHaveFocus();
  await userEvent.keyboard('{ArrowRight}{ArrowRight}');
  expect(row(/app\.tsx/)).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  expect(onRowClick).toHaveBeenCalledWith(rows[0]?.children?.[0]);
  await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
  expect(screen.queryByText('app.tsx')).not.toBeInTheDocument();
  await userEvent.keyboard('{End}');
  expect(row(/README/)).toHaveFocus();

  onRowClick.mockClear();
  await userEvent.type(screen.getByLabelText('Note readme'), 'a b{Enter}{ArrowUp}');
  expect(screen.getByLabelText('Note readme')).toHaveFocus();
  expect(screen.getByLabelText('Note readme')).toHaveValue('a b');
});

it('HoverCard opens on focus, and its links can be reached', async () => {
  render(
    <>
      <HoverCard trigger={<button type="button">Ada</button>}>
        <a href="/ada">Profile</a>
      </HoverCard>
      <button type="button">After</button>
    </>,
  );
  await userEvent.tab();
  const card = await screen.findByRole('dialog', { name: 'Ada' });
  expect(screen.getByRole('button', { name: 'Ada' })).toHaveFocus();
  await userEvent.tab();
  await waitFor(() => expect(within(card).getByRole('link')).toHaveFocus());
  await userEvent.keyboard('{Escape}');
  expect(screen.getByRole('button', { name: 'Ada' })).toHaveFocus();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('AIPrompt says when it works on an answer, and when that is ready', () => {
  const { rerender } = render(<AIPrompt onSubmit={vi.fn()} output="Earlier answer" />);
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
  rerender(<AIPrompt onSubmit={vi.fn()} busy />);
  expect(screen.getByRole('status')).toHaveTextContent('Generating…');
  rerender(<AIPrompt onSubmit={vi.fn()} output="Hello" />);
  expect(screen.getByRole('status')).toHaveTextContent('The answer is ready.');
});

it('FileItem says its progress, and removing one moves focus to the next', async () => {
  function Files() {
    const [files, setFiles] = useState(['a.pdf', 'b.pdf']);
    return files.map((name) => (
      <FileItem
        key={name}
        name={name}
        status="uploading"
        progress={61.6}
        onRemove={() => setFiles(files.filter((file) => file !== name))}
      />
    ));
  }
  render(<Files />);
  expect(screen.getByRole('progressbar', { name: 'a.pdf' })).toHaveAttribute('aria-valuenow', '62');
  await userEvent.click(screen.getByRole('button', { name: 'Remove a.pdf' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Remove b.pdf' })).toHaveFocus());
});

it('Wizard keeps focus while a step is checked, then moves it to the next step', async () => {
  let finish: (ok: boolean) => void = () => undefined;
  const onNext = vi.fn(() => new Promise<boolean>((resolve) => (finish = resolve)));
  const steps = [
    { id: 'a', label: 'Account', content: 'One', onNext },
    { id: 'b', label: 'Team', content: 'Two' },
  ];
  render(<Wizard steps={steps} />);
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  const waiting = screen.getByRole('button', { name: 'Please wait…' });
  expect(waiting).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  expect(onNext).toHaveBeenCalledOnce();
  finish(true);
  await waitFor(() =>
    expect(screen.getByRole('group', { name: 'Step 2 of 2: Team' })).toHaveFocus(),
  );
  await userEvent.click(screen.getByRole('button', { name: 'Back' }));
  expect(screen.getByRole('group', { name: 'Step 1 of 2: Account' })).toHaveFocus();
  expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();
});

it('NotificationCenter says what is unread, and keeps focus when its buttons go away', async () => {
  function Example() {
    const [unread, setUnread] = useState(true);
    return (
      <NotificationCenter
        notifications={[{ id: '1', title: 'Build failed', unread }]}
        onMarkAllRead={() => setUnread(false)}
      />
    );
  }
  render(<Example />);
  await userEvent.click(screen.getByRole('button', { name: 'Notifications, 1 unread' }));
  const panel = await screen.findByRole('dialog', { name: 'Notifications' });
  expect(within(panel).getByRole('button', { name: /Build failed Unread/ })).toBeInTheDocument();
  await userEvent.click(within(panel).getByRole('button', { name: 'Mark all read' }));
  expect(panel).toHaveFocus();
  expect(within(panel).queryByText(/Unread/)).not.toBeInTheDocument();
});

it('TagInput keeps focus in the field, and its suggestions work with the arrow keys', async () => {
  function Example() {
    const [tags, setTags] = useState(['old']);
    return (
      <TagInput
        aria-label="Tags"
        value={tags}
        onChange={setTags}
        suggestions={['react', 'redux', 'vue']}
        validate={(tag) => (tag === 'bad' ? 'Not allowed' : null)}
      />
    );
  }
  render(<Example />);
  const field = screen.getByRole('combobox', { name: 'Tags' });
  await userEvent.click(screen.getByRole('button', { name: 'Remove old' }));
  expect(field).toHaveFocus();

  await userEvent.keyboard('re');
  expect(screen.getAllByRole('option')).toHaveLength(2);
  await userEvent.keyboard('{ArrowDown}{ArrowDown}');
  expect(field).toHaveAttribute('aria-activedescendant', screen.getByText('redux').id);
  await userEvent.keyboard('{Enter}');
  expect(screen.getByRole('button', { name: 'Remove redux' })).toBeInTheDocument();
  expect(field).toHaveFocus();

  await userEvent.keyboard('re{Escape}');
  expect(screen.queryByRole('option')).not.toBeInTheDocument();
  await userEvent.clear(field);
  await userEvent.keyboard('bad{Enter}');
  expect(field).toBeInvalid();
  expect(field).toHaveAccessibleDescription('Not allowed');
});

it('PhoneInput gives focus back from its list of countries', async () => {
  const onEscape = vi.fn();
  document.addEventListener('keydown', onEscape);
  render(<PhoneInput aria-label="Phone" defaultCountry="it" />);
  const country = screen.getByRole('combobox', { name: 'Country' });
  await userEvent.click(country);
  onEscape.mockClear();
  await userEvent.keyboard('{Escape}');
  expect(country).toHaveAttribute('aria-expanded', 'false');
  expect(country).toHaveFocus();
  // A dialog around it would close too.
  expect(onEscape).not.toHaveBeenCalled();
  document.removeEventListener('keydown', onEscape);
});
