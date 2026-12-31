import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { CodeEditor, Editor } from './index';

it('renders Editor with its content and toolbar', async () => {
  render(<Editor value="<p>Hello</p>" onChange={vi.fn()} />);
  expect(await screen.findByText('Hello')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Bold' })).toBeInTheDocument();
});

it('renders CodeEditor with its code', () => {
  const { container } = render(<CodeEditor value="const answer = 42;" />);
  expect(container.querySelector('.cm-content')).toHaveTextContent('const answer = 42;');
});
