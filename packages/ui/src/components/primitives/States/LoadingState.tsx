import { useMessages } from '@lib/i18n/context';
import { commonText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';

type LoadingStateProps = { label?: string; className?: string };

export function LoadingState({ label: labelProp, className }: LoadingStateProps) {
  const t = useMessages('common', commonText);
  const label = labelProp ?? t.loading;
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn('oui:flex oui:items-center oui:gap-3 oui:p-4', className)}
    >
      <span
        aria-hidden="true"
        className="oui:size-4 oui:shrink-0 oui:animate-spin oui:rounded-full oui:border-2 oui:border-[var(--color-border-strong)] oui:border-t-[var(--color-accent)]"
      />
      <span className="oui:min-w-0 oui:text-sm oui:text-[var(--color-fg-muted)]">{label}</span>
    </div>
  );
}

type SkeletonRowProps = { rows?: number; className?: string };

export function SkeletonRow({ rows = 3, className }: SkeletonRowProps) {
  const t = useMessages('common', commonText);
  return (
    <div
      role="status"
      aria-label={t.loading}
      className={cn('oui:flex oui:flex-col oui:gap-2', className)}
      aria-live="polite"
    >
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={`row-${String(i)}`}
          className="oui:h-4 oui:animate-pulse oui:rounded oui:bg-[var(--color-bg-muted)] oui:motion-reduce:animate-none"
          style={{ width: `${String(60 + ((i * 17) % 35))}%` }}
        />
      ))}
    </div>
  );
}
