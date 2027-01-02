import { Highlight, type PrismTheme } from 'prism-react-renderer';

import { CopyButton } from '../CopyButton';

/**
 * Colours from the design tokens, so the code follows the light, dark and
 * more-contrast themes, and every colour is a pair check:contrast verifies.
 */
const tokenTheme: PrismTheme = {
  plain: { color: 'var(--color-fg-base)', backgroundColor: 'var(--color-bg-base)' },
  styles: [
    {
      types: ['comment', 'prolog', 'doctype', 'cdata'],
      style: { color: 'var(--color-fg-subtle)', fontStyle: 'italic' },
    },
    {
      types: ['keyword', 'operator', 'important', 'atrule'],
      style: { color: 'var(--color-accent-fg)' },
    },
    {
      types: ['string', 'char', 'attr-value', 'regex', 'inserted'],
      style: { color: 'var(--color-success-fg)' },
    },
    {
      types: ['number', 'boolean', 'constant', 'symbol'],
      style: { color: 'var(--color-warning-fg)' },
    },
    { types: ['function', 'attr-name', 'selector'], style: { color: 'var(--color-info-fg)' } },
    {
      types: ['tag', 'class-name', 'builtin', 'deleted'],
      style: { color: 'var(--color-danger-fg)' },
    },
    { types: ['punctuation', 'property', 'variable'], style: { color: 'var(--color-fg-muted)' } },
  ],
};

export type CodeBlockProps = {
  /** Source code to render. */
  code: string;
  /** Language for syntax highlighting (e.g. "ts", "bash"). */
  language?: string;
  /** Show a line-number gutter. */
  showLineNumbers?: boolean;
  /** Show a copy-to-clipboard button. */
  showCopy?: boolean;
  /** Max height in pixels before the block scrolls. */
  maxHeight?: number;
};

/** Drops empty lines around the code. The first line keeps its indentation, unlike with `trim`. */
function trimLines(code: string) {
  return code.replace(/^(?:[ \t]*\r?\n)+/, '').trimEnd();
}

export function CodeBlock({
  code,
  language = 'tsx',
  showLineNumbers,
  showCopy = true,
  maxHeight,
}: CodeBlockProps) {
  const shown = trimLines(code);
  return (
    <div className="oui:overflow-hidden oui:rounded-[var(--radius-lg)] oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)]">
      {showCopy ? (
        <div className="oui:flex oui:justify-end oui:border-b oui:border-[var(--color-border)] oui:p-2">
          <CopyButton value={shown} />
        </div>
      ) : null}
      <Highlight theme={tokenTheme} code={shown} language={language}>
        {({ className, style, tokens, getLineProps, getTokenProps }) => (
          <pre
            // Focusable, so keyboard users can scroll it with the arrow keys (WCAG 2.1.1).
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable region needs it
            tabIndex={0}
            className={`${className} oui:overflow-auto oui:p-4 oui:text-xs oui:outline-none oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:ring-inset oui:print:!max-h-none oui:print:overflow-visible oui:print:whitespace-pre-wrap`}
            style={{ ...style, maxHeight }}
          >
            {tokens.map((line, i) => (
              // eslint-disable-next-line react/no-array-index-key -- Prism returns positional token arrays.
              <div key={i} {...getLineProps({ line })}>
                {showLineNumbers ? (
                  <span
                    aria-hidden="true"
                    className="oui:me-4 oui:inline-block oui:text-end oui:text-[var(--color-fg-subtle)] oui:select-none"
                    style={{ minWidth: `${String(tokens.length).length}ch` }}
                  >
                    {i + 1}
                  </span>
                ) : null}
                {line.map((token, key) => (
                  // eslint-disable-next-line react/no-array-index-key -- Prism tokens have no stable ids.
                  <span key={key} {...getTokenProps({ token })} />
                ))}
              </div>
            ))}
          </pre>
        )}
      </Highlight>
    </div>
  );
}
