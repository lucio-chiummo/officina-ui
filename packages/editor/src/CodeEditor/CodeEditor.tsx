import { css } from '@codemirror/lang-css';
import { html } from '@codemirror/lang-html';
import { javascript } from '@codemirror/lang-javascript';
import { json } from '@codemirror/lang-json';
import { markdown } from '@codemirror/lang-markdown';
import { python } from '@codemirror/lang-python';
import { oneDark } from '@codemirror/theme-one-dark';
import { cn, useMessages, useOfficina, codeEditorText } from '@officina/ui/internal';
import ReactCodeMirror, { EditorView, type Extension } from '@uiw/react-codemirror';
import { useMemo } from 'react';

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

const LANG_MAP: Record<CodeEditorLanguage, () => Extension> = {
  javascript: () => javascript(),
  typescript: () => javascript({ typescript: true }),
  python,
  css,
  html,
  json,
  markdown,
};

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
  const langExtension = useMemo(() => LANG_MAP[language](), [language]);
  // CodeMirror inserts <style> tags: a strict content security policy needs their nonce.
  const extensions = useMemo(
    () => (nonce ? [langExtension, EditorView.cspNonce.of(nonce)] : [langExtension]),
    [langExtension, nonce],
  );

  const resolvedTheme =
    theme === 'auto'
      ? typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
        ? oneDark
        : 'light'
      : theme === 'dark'
        ? oneDark
        : 'light';

  return (
    <div
      className={cn(
        'oui:overflow-hidden oui:rounded-[var(--radius-md)] oui:border oui:border-[var(--color-border)] oui:text-sm',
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
        basicSetup={{ lineNumbers, foldGutter: true, autocompletion: true }}
        {...(onChange !== undefined ? { onChange } : {})}
        aria-label={t.label}
      />
    </div>
  );
}
