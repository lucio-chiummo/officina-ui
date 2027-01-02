import type { Editor as TiptapEditor } from '@tiptap/react';

import { act, fireEvent, render, screen } from '@testing-library/react';
import { EditorView } from '@uiw/react-codemirror';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';

import { CodeEditor, Editor } from './index';

/** The Tiptap editor behind the textbox: jsdom cannot type into it. */
const tiptapOf = (textbox: HTMLElement) => (textbox as unknown as { editor: TiptapEditor }).editor;

const undo = (textbox: HTMLElement) =>
  act(
    () => void fireEvent.keyDown(textbox, { key: 'z', code: 'KeyZ', keyCode: 90, ctrlKey: true }),
  );

it('Editor does not undo into a document that the app has replaced', async () => {
  const onChange = vi.fn();
  const { rerender } = render(<Editor value="" onChange={onChange} />);
  const textbox = await screen.findByRole('textbox');
  const editor = tiptapOf(textbox);

  // Loaded later, as from a server.
  rerender(<Editor value="<p>First letter</p>" onChange={onChange} />);
  undo(textbox);
  expect(textbox).toHaveTextContent('First letter');
  expect(onChange).not.toHaveBeenCalled();

  act(() => void editor.commands.clearContent(true));
  undo(textbox);
  expect(textbox).toHaveTextContent('First letter');
  act(() => void editor.commands.clearContent(true));
  rerender(<Editor value="<p>Second letter</p>" onChange={onChange} />);
  undo(textbox);
  expect(textbox).toHaveTextContent(/^Second letter$/);

  // What the user does now can be undone.
  act(() => void editor.commands.insertContentAt(1, 'My '));
  expect(textbox).toHaveTextContent(/^My Second letter$/);
  undo(textbox);
  expect(textbox).toHaveTextContent(/^Second letter$/);
});

it('Editor keeps the cursor when the app stores the same content in other words', async () => {
  function App() {
    const [value, setValue] = useState('<p>see <a href="https://a.example">docs</a></p>');
    // As a sanitizer does.
    return <Editor value={value} onChange={(html) => setValue(html.replace(/ rel="[^"]*"/, ''))} />;
  }
  render(<App />);
  const textbox = await screen.findByRole('textbox');
  const editor = tiptapOf(textbox);
  act(() => void editor.chain().setTextSelection(1).insertContent('Please ').run());
  expect(textbox).toHaveTextContent('Please see docs');
  expect(textbox.textContent).toBe('Please see docs');
  expect(editor.state.selection.from).toBe(8);
});

it('CodeEditor does not undo into a file that the app has replaced', () => {
  const onChange = vi.fn();
  const { rerender } = render(<CodeEditor value="" onChange={onChange} />);
  const textbox = screen.getByRole('textbox');
  const view = EditorView.findFromDOM(textbox);
  if (!view) throw new Error('no view');

  rerender(<CodeEditor value="file A" onChange={onChange} />);
  undo(textbox);
  expect(view.state.doc.toString()).toBe('file A');
  expect(onChange).not.toHaveBeenCalled();

  act(() => view.dispatch({ changes: { from: 6, insert: '!' }, userEvent: 'input' }));
  expect(onChange).toHaveBeenLastCalledWith('file A!', expect.anything());
  undo(textbox);
  expect(view.state.doc.toString()).toBe('file A');
});
