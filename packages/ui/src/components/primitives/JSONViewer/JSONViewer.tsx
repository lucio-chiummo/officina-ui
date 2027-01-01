import { useMessages } from '@lib/i18n/context';
import { jsonViewerText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { type ReactNode } from 'react';

export interface JSONViewerProps {
  /** The value to render as an interactive JSON tree. */
  value: unknown;
  /** Expand the top level on first render. Nested levels start closed. */
  defaultExpanded?: boolean;
  /** Extra classes for the viewer container. */
  className?: string;
}

/** What `JSON.stringify` would write for an object with `toJSON`, such as a date. */
function toPlain(value: unknown): unknown {
  if (typeof value !== 'object' || value === null) return value;
  if (!('toJSON' in value) || typeof value.toJSON !== 'function') return value;
  return (value as { toJSON: () => unknown }).toJSON();
}

function renderValue(
  raw: unknown,
  name?: string,
  defaultExpanded = true,
  parents: unknown[] = [],
): ReactNode {
  const value = toPlain(raw);
  if (value === null)
    return (
      <span>
        <Key name={name} />
        <span className="oui:text-[var(--color-fg-subtle)]">null</span>
      </span>
    );
  if (typeof value !== 'object')
    return (
      <span>
        <Key name={name} />
        <span className="oui:text-[var(--color-accent)]">
          {/* eslint-disable-next-line @typescript-eslint/no-base-to-string -- objects are handled below */}
          {typeof value === 'string' ? JSON.stringify(value) : String(value)}
        </span>
      </span>
    );

  // An object that contains itself has no end.
  if (parents.includes(value))
    return (
      <span>
        <Key name={name} />
        <Circular />
      </span>
    );

  const entries = Array.isArray(value)
    ? value.map((item, index) => [String(index), item] as const)
    : Object.entries(value as Record<string, unknown>);
  return (
    <details open={defaultExpanded} className="oui:ps-3">
      <summary className="oui:cursor-pointer oui:text-[var(--color-fg-muted)] oui:select-none">
        <Key name={name} />
        {Array.isArray(value) ? `Array(${entries.length})` : `Object(${entries.length})`}
      </summary>
      <div className="oui:border-s oui:border-[var(--color-border)] oui:ps-3">
        {entries.map(([key, item]) => (
          <div key={key}>{renderValue(item, key, false, [...parents, value])}</div>
        ))}
      </div>
    </details>
  );
}

function Circular() {
  const t = useMessages('jsonViewer', jsonViewerText);
  return <span className="oui:text-[var(--color-fg-subtle)]">{t.circular}</span>;
}

function Key({ name }: { name?: string | undefined }) {
  return name !== undefined ? (
    <span className="oui:me-2 oui:text-[var(--color-fg-base)]">{JSON.stringify(name)}:</span>
  ) : null;
}

export function JSONViewer({ value, defaultExpanded = true, className }: JSONViewerProps) {
  return (
    <div
      className={cn(
        'oui:overflow-auto oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-3 oui:font-mono oui:text-xs',
        className,
      )}
    >
      {renderValue(value, undefined, defaultExpanded)}
    </div>
  );
}
