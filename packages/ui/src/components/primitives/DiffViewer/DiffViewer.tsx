import { useMessages } from '@lib/i18n/context';
import { diffViewerText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { useMemo } from 'react';

import { diffLines } from './diffLines';

export type DiffViewerProps = {
  /** The text before the change. */
  oldValue: string;
  /** The text after the change. */
  newValue: string;
};

type LineProps = {
  line: string | undefined;
  /** Set on a line that the other side does not have. */
  mark?: { sign: string; label: string; className: string } | undefined;
};

function Line({ line, mark }: LineProps) {
  if (line === undefined) return <td className="oui:bg-[var(--color-bg-subtle)]" />;
  return (
    <td className={cn('oui:px-3 oui:py-1 oui:align-top', mark?.className)}>
      <div className="oui:flex oui:gap-2">
        <span aria-hidden="true" className="oui:w-2 oui:shrink-0 oui:select-none">
          {mark?.sign}
        </span>
        {mark ? <span className="oui:sr-only">{mark.label}</span> : null}
        <pre className="oui:min-w-0 oui:font-mono oui:break-words oui:whitespace-pre-wrap">
          {line || ' '}
        </pre>
      </div>
    </td>
  );
}

export function DiffViewer({ oldValue, newValue }: DiffViewerProps) {
  const t = useMessages('diffViewer', diffViewerText);
  const rows = useMemo(() => diffLines(oldValue, newValue), [oldValue, newValue]);
  const removed = { sign: '−', label: t.removed, className: 'oui:bg-[var(--color-danger-muted)]' };
  const added = { sign: '+', label: t.added, className: 'oui:bg-[var(--color-success-muted)]' };
  return (
    <div className="oui:overflow-hidden oui:rounded-[var(--radius-lg)] oui:border oui:border-[var(--color-border)] oui:font-mono oui:text-xs">
      <table className="oui:w-full oui:table-fixed oui:border-collapse">
        <thead className="oui:border-b oui:border-[var(--color-border)] oui:bg-[var(--color-bg-muted)] oui:text-[0.625rem] oui:tracking-wide oui:text-[var(--color-fg-subtle)] oui:uppercase">
          <tr>
            <th scope="col" className="oui:px-3 oui:py-1 oui:text-start oui:font-semibold">
              {t.before}
            </th>
            <th scope="col" className="oui:px-3 oui:py-1 oui:text-start oui:font-semibold">
              {t.after}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            // eslint-disable-next-line react/no-array-index-key -- lines have no ids
            <tr key={index}>
              <Line line={row.before} mark={row.changed ? removed : undefined} />
              <Line line={row.after} mark={row.changed ? added : undefined} />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
