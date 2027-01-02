import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { CodeEditor, Editor } from './index';

it('renders Editor with its content and toolbar', async () => {
  render(<Editor value="<p>Hello</p>" onChange={vi.fn()} />);
  expect(await screen.findByText('Hello')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Bold' })).toBeInTheDocument();
});

it('shows the placeholder while the Editor is empty', async () => {
  const shown = () =>
    document.querySelector('[data-placeholder]')?.getAttribute('data-placeholder');
  const { rerender } = render(<Editor value="" onChange={vi.fn()} placeholder="Write a note" />);
  await waitFor(() => expect(shown()).toBe('Write a note'));
  expect(screen.getByRole('textbox')).toHaveAttribute('aria-placeholder', 'Write a note');

  rerender(<Editor value="" onChange={vi.fn()} placeholder="Write a reply" />);
  await waitFor(() => expect(shown()).toBe('Write a reply'));

  rerender(<Editor value="<p>Hello</p>" onChange={vi.fn()} placeholder="Write a reply" />);
  await screen.findByText('Hello');
  expect(shown()).toBeUndefined();
});

it('renders CodeEditor with its code', () => {
  const { container } = render(<CodeEditor value="const answer = 42;" />);
  expect(container.querySelector('.cm-content')).toHaveTextContent('const answer = 42;');
});

it('tells screen readers which formats are on where the cursor is', async () => {
  render(<Editor value="<p><strong>Hello</strong></p>" onChange={vi.fn()} />);
  const bold = await screen.findByRole('button', { name: 'Bold' });
  const italic = screen.getByRole('button', { name: 'Italic' });
  expect(bold).toHaveAttribute('aria-pressed', 'true');
  expect(italic).toHaveAttribute('aria-pressed', 'false');
  // Nothing is typed or changed here: only the format for what comes next.
  act(() => italic.click());
  expect(italic).toHaveAttribute('aria-pressed', 'true');
});

it('says how to leave CodeEditor, because Tab indents', async () => {
  const { container, rerender } = render(<CodeEditor value="const answer = 42;" />);
  const textbox = container.querySelector<HTMLElement>('.cm-content');
  expect(textbox).toHaveAccessibleDescription('Press Escape, then Tab, to leave the editor.');
  const hint = screen.getByText(/^Press Escape/);
  expect(hint).toHaveClass('oui:sr-only');
  await userEvent.tab();
  expect(textbox).toHaveFocus();
  expect(hint).not.toHaveClass('oui:sr-only');
  rerender(<CodeEditor value="const answer = 42;" readOnly />);
  expect(screen.queryByText(/^Press Escape/)).not.toBeInTheDocument();
});

it.each([
  ['example.com/a', 'https://example.com/a'],
  ['example.com:8080', 'https://example.com:8080'],
  ['ada@example.com', 'mailto:ada@example.com'],
  ['http://example.com', 'http://example.com'],
  ['/docs', '/docs'],
  ['#top', '#top'],
])('Editor adds the link %s where the cursor is', async (typed, href) => {
  vi.spyOn(window, 'prompt').mockReturnValue(typed);
  const onChange = vi.fn<(html: string) => void>();
  render(<Editor value="" onChange={onChange} />);
  await userEvent.click(await screen.findByRole('button', { name: 'Link' }));
  const link = await screen.findByText(typed);
  expect(link).toHaveAttribute('href', href);
  expect(screen.getByRole('button', { name: 'Link' })).toHaveAttribute('aria-pressed', 'false');
  vi.restoreAllMocks();
});

it('Editor adds nothing for an address that runs code', async () => {
  vi.spyOn(window, 'prompt').mockReturnValue('javascript:alert(1)');
  const onChange = vi.fn();
  render(<Editor value="" onChange={onChange} />);
  await userEvent.click(await screen.findByRole('button', { name: 'Link' }));
  expect(onChange).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});
