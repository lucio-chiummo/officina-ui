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

function renderValue(value: unknown, name?: string, defaultExpanded = true): ReactNode {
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
        <span className="oui:text-[var(--color-accent)]">{JSON.stringify(value)}</span>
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
          <div key={key}>{renderValue(item, key, false)}</div>
        ))}
      </div>
    </details>
  );
}

function Key({ name }: { name?: string | undefined }) {
  return name ? (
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
