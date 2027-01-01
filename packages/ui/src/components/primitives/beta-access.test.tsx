import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';

import { AIPrompt } from './AIPrompt';
import { FileItem } from './FileUpload';
import { HoverCard } from './HoverCard';
import { Spotlight } from './Spotlight';
import { TreeList } from './TreeList';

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
