import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { CodeEditor, type CodeEditorLanguage } from './CodeEditor';

it('shows plain text for a language it does not know', () => {
  render(<CodeEditor value="puts 1" language={'ruby' as CodeEditorLanguage} />);
  expect(screen.getByRole('textbox')).toHaveTextContent('puts 1');
});
