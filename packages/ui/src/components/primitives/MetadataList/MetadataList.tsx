import { useCopyToClipboard } from '@hooks/useCopyToClipboard';
import { useMessages } from '@lib/i18n/context';
import { commonText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { Check, Copy } from 'lucide-react';
import { type ReactNode } from 'react';

export type MetadataItem = {
  label: ReactNode;
  value: ReactNode;
  icon?: ReactNode;
  /** When set, renders an inline copy button that copies this string. */
  copyValue?: string;
};

const columnClass = {
  1: 'oui:grid-cols-1',
  2: 'oui:grid-cols-1 oui:sm:grid-cols-2',
  3: 'oui:grid-cols-1 oui:sm:grid-cols-2 oui:lg:grid-cols-3',
} as const;

export type MetadataListProps = {
  /** Key/value entries to render. */
  items: MetadataItem[];
  /** Number of grid columns. */
  columns?: keyof typeof columnClass;
  className?: string;
};

/**
 * Compact key/value metadata grid with muted labels, optional leading icons,
 * and per-item copy actions. Domain-neutral.
 */
export function MetadataList({ items, columns = 1, className }: MetadataListProps) {
  return (
    <dl className={cn('oui:grid oui:gap-x-6 oui:gap-y-3', columnClass[columns], className)}>
      {items.map((item, index) => (
        // eslint-disable-next-line react/no-array-index-key -- metadata rows are positional and stable
        <div key={index} className="oui:min-w-0">
          <dt className="oui:flex oui:items-center oui:gap-1.5 oui:text-xs oui:font-medium oui:text-[var(--color-fg-muted)]">
            {item.icon ? (
              <span
                aria-hidden="true"
                className="oui:inline-flex oui:size-4 oui:shrink-0 oui:items-center oui:text-[var(--color-fg-subtle)] oui:[&>svg]:size-4"
              >
                {item.icon}
              </span>
            ) : null}
            {item.label}
          </dt>
          <dd className="oui:mt-0.5 oui:flex oui:items-center oui:gap-1.5 oui:text-sm oui:text-[var(--color-fg-base)]">
            <span className="oui:min-w-0 oui:truncate">{item.value}</span>
            {item.copyValue ? <CopyInline value={item.copyValue} /> : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function CopyInline({ value }: { value: string }) {
  const t = useMessages('common', commonText);
  const { copied, copy } = useCopyToClipboard(1500);
  return (
    <button
      type="button"
      aria-label={copied ? t.copied : t.copy}
      onClick={() => void copy(value)}
      className="oui:inline-flex oui:size-5 oui:shrink-0 oui:items-center oui:justify-center oui:rounded oui:text-[var(--color-fg-subtle)] oui:transition-colors oui:hover:bg-[var(--color-bg-muted)] oui:hover:text-[var(--color-fg-base)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
    >
      {copied ? (
        <Check className="oui:size-3 oui:text-[var(--color-success-fg)]" />
      ) : (
        <Copy className="oui:size-3" />
      )}
    </button>
  );
}
