import { useMessages } from '@lib/i18n/context';
import { diffViewerText } from '@lib/i18n/messages';

export type DiffViewerProps = {
  oldValue: string;
  newValue: string;
};

export function DiffViewer({ oldValue, newValue }: DiffViewerProps) {
  const t = useMessages('diffViewer', diffViewerText);
  const oldLines = oldValue.split('\n');
  const newLines = newValue.split('\n');
  const max = Math.max(oldLines.length, newLines.length);
  return (
    <div className="oui:overflow-hidden oui:rounded-[var(--radius-lg)] oui:border oui:border-[var(--color-border)] oui:font-mono oui:text-xs">
      <div className="oui:grid oui:grid-cols-2 oui:border-b oui:border-[var(--color-border)] oui:bg-[var(--color-bg-muted)] oui:px-3 oui:py-1 oui:text-[10px] oui:font-semibold oui:tracking-wide oui:text-[var(--color-fg-subtle)] oui:uppercase">
        <span>{t.before}</span>
        <span>{t.after}</span>
      </div>
      {Array.from({ length: max }).map((_, index) => {
        const oldLine = oldLines[index] ?? '';
        const newLine = newLines[index] ?? '';
        const changed = oldLine !== newLine;
        return (
          <div key={`diff-${String(index + 1)}`} className="oui:grid oui:grid-cols-2">
            <pre
              className={
                changed
                  ? 'oui:bg-[var(--color-danger-muted)] oui:px-3 oui:py-1'
                  : 'oui:px-3 oui:py-1'
              }
            >
              {oldLine || ' '}
            </pre>
            <pre
              className={
                changed
                  ? 'oui:bg-[var(--color-success-muted)] oui:px-3 oui:py-1'
                  : 'oui:px-3 oui:py-1'
              }
            >
              {newLine || ' '}
            </pre>
          </div>
        );
      })}
    </div>
  );
}
