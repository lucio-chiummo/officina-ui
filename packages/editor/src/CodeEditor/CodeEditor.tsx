import { css } from '@codemirror/lang-css';
import { html } from '@codemirror/lang-html';
import { javascript } from '@codemirror/lang-javascript';
import { json } from '@codemirror/lang-json';
import { markdown } from '@codemirror/lang-markdown';
import { python } from '@codemirror/lang-python';
import { oneDark } from '@codemirror/theme-one-dark';
import { cn, useMessages, useOfficina, codeEditorText } from '@officina/ui/internal';
import ReactCodeMirror, {
  Compartment,
  EditorView,
  ExternalChange,
  minimalSetup,
  type Extension,
} from '@uiw/react-codemirror';
import { useId, useMemo, useState } from 'react';

import { tokenTheme } from './tokenTheme';

export type CodeEditorLanguage =
  | 'javascript'
  | 'typescript'
  | 'python'
  | 'css'
  | 'html'
  | 'json'
  | 'markdown';

export type CodeEditorProps = {
  /** Current editor contents. */
  value: string;
  /** Called with the new contents on edit. */
  onChange?: (value: string) => void;
  /** Language for syntax highlighting. */
  language?: CodeEditorLanguage;
  /** Render read-only (no editing). */
  readOnly?: boolean;
  /** Fixed height (CSS length). */
  height?: string;
  /** Minimum height when auto-growing. */
  minHeight?: string;
  /** Colour theme; `auto` follows the app theme. */
  theme?: 'light' | 'dark' | 'auto';
  /** Show the line-number gutter. */
  lineNumbers?: boolean;
  /** Placeholder shown when empty. */
  placeholder?: string;
  className?: string;
};

/** Not every language an app asks for at runtime is in here: others are plain text. */
const LANG_MAP: Partial<Record<CodeEditorLanguage, () => Extension>> = {
  javascript: () => javascript(),
  typescript: () => javascript({ typescript: true }),
  python,
  css,
  html,
  json,
  markdown,
};

/** Undo that starts again when the app sets another value: it must not bring back the last file. */
function undoHistory(): Extension {
  const slot = new Compartment();
  // The only way to the history that needs no other package.
  const history = minimalSetup({
    defaultKeymap: false,
    drawSelection: false,
    highlightSpecialChars: false,
    syntaxHighlighting: false,
  });
  return [
    slot.of(history),
    EditorView.updateListener.of(({ transactions, view }) => {
      if (!transactions.some((one) => one.annotation(ExternalChange))) return;
      view.dispatch({ effects: slot.reconfigure([]) });
      view.dispatch({ effects: slot.reconfigure(history) });
    }),
  ];
}

export function CodeEditor({
  value,
  onChange,
  language = 'javascript',
  readOnly = false,
  height = '300px',
  minHeight,
  theme = 'auto',
  lineNumbers = true,
  placeholder,
  className,
}: CodeEditorProps) {
  const t = useMessages('codeEditor', codeEditorText);
  const { nonce } = useOfficina();
  const hintId = useId();
  const [showHint, setShowHint] = useState(false);
  const [history] = useState(undoHistory);
  const langExtension = useMemo(() => LANG_MAP[language]?.() ?? [], [language]);
  // CodeMirror inserts <style> tags: a strict content security policy needs their nonce.
  const extensions = useMemo(
    () => [
      langExtension,
      history,
      // The editable area is the textbox assistive technology lands on: name it.
      EditorView.contentAttributes.of({
        'aria-label': t.label,
        ...(readOnly ? {} : { 'aria-describedby': hintId }),
      }),
      ...(nonce ? [EditorView.cspNonce.of(nonce)] : []),
    ],
    [hintId, history, langExtension, nonce, readOnly, t.label],
  );

  // auto follows the Officina theme of the page or container, through the tokens.
  const resolvedTheme = theme === 'auto' ? tokenTheme : theme === 'dark' ? oneDark : 'light';

  return (
    <div
      role="presentation"
      // For people who came here with Tab: it indents, so they need another way out.
      onKeyUp={(event) => {
        if (event.key === 'Tab') setShowHint(true);
      }}
      onBlur={() => setShowHint(false)}
      className={cn(
        'oui:relative oui:overflow-hidden oui:rounded-[var(--radius-md)] oui:border oui:border-[var(--color-border)] oui:text-sm',
        'oui:focus-within:border-[var(--color-accent)] oui:focus-within:ring-3 oui:focus-within:ring-[var(--color-accent)]/15 oui:forced-colors:focus-within:outline-2 oui:forced-colors:focus-within:outline-[Highlight]',
        className,
      )}
    >
      <ReactCodeMirror
        value={value}
        height={height}
        {...(minHeight !== undefined ? { minHeight } : {})}
        theme={resolvedTheme}
        extensions={extensions}
        readOnly={readOnly}
        {...(placeholder !== undefined ? { placeholder } : {})}
        basicSetup={{ lineNumbers, foldGutter: true, autocompletion: true, history: false }}
        {...(onChange !== undefined ? { onChange } : {})}
        aria-label={t.label}
      />
      {readOnly ? null : (
        <p
          id={hintId}
          className={
            showHint
              ? 'oui:pointer-events-none oui:absolute oui:end-2 oui:bottom-2 oui:z-10 oui:rounded-[var(--radius-sm)] oui:border oui:border-[var(--color-border-strong)] oui:bg-[var(--color-bg-base)] oui:px-2 oui:py-1 oui:text-xs oui:text-[var(--color-fg-base)]'
              : 'oui:sr-only'
          }
        >
          {t.leaveHint}
        </p>
      )}
    </div>
  );
}
