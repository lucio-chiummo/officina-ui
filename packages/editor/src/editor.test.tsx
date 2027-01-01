import { render, screen, waitFor } from '@testing-library/react';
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
