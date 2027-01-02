import { useMessages } from '@lib/i18n/context';
import { paginationText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';

export type PaginationProps = {
  /** Current 1-based page number. */
  page: number;
  /** Total number of pages. */
  totalPages: number;
  /** Called with the new page when the user navigates. */
  onPageChange: (page: number) => void;
  /** Page buttons shown either side of the current page. */
  siblingCount?: number;
  className?: string;
};

function range(start: number, end: number) {
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

function buildPages(page: number, total: number, siblings: number): (number | 'ellipsis')[] {
  const totalNums = siblings * 2 + 5;
  if (total <= totalNums) return range(1, total);

  const left = Math.max(2, page - siblings);
  const right = Math.min(total - 1, page + siblings);

  // Dots in place of a single page would hide it without saving any room.
  const showLeft = left > 3;
  const showRight = right < total - 2;

  if (!showLeft && showRight) return [...range(1, 3 + siblings * 2), 'ellipsis', total];
  if (showLeft && !showRight) return [1, 'ellipsis', ...range(total - 2 - siblings * 2, total)];
  return [1, 'ellipsis', ...range(left, right), 'ellipsis', total];
}

const btnBase =
  'oui:inline-flex oui:h-8 oui:min-w-8 oui:items-center oui:justify-center oui:px-0.5 oui:rounded-md oui:border oui:text-xs oui:font-medium oui:transition-colors oui:duration-[var(--duration-fast)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none';
const btnDefault =
  'oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:text-[var(--color-fg-muted)] oui:hover:bg-[var(--color-bg-muted)] oui:hover:text-[var(--color-fg-base)]';
const btnActive =
  'oui:border-[var(--color-fg-base)] oui:bg-[var(--color-fg-base)] oui:text-[var(--color-bg-base)]';
// Not `disabled`: reaching the first or last page would drop the focus from the button.
const btnDisabled = 'oui:opacity-35 oui:pointer-events-none';

export function Pagination({
  page,
  totalPages,
  onPageChange,
  siblingCount = 1,
  className,
}: PaginationProps) {
  const t = useMessages('pagination', paginationText);
  if (totalPages <= 1) return null;
  const pages = buildPages(page, totalPages, siblingCount);

  return (
    <nav
      aria-label={t.label}
      className={cn('oui:flex oui:flex-wrap oui:items-center oui:gap-1', className)}
    >
      <button
        type="button"
        onClick={() => {
          // The list can have become shorter than the page people were on.
          if (!(page <= 1)) onPageChange(Math.min(page - 1, totalPages));
        }}
        aria-disabled={page <= 1}
        aria-label={t.previous}
        className={cn(btnBase, btnDefault, page <= 1 && btnDisabled)}
      >
        <ChevronLeft className="oui:size-3.5 oui:rtl:-scale-x-100" />
      </button>

      {pages.map((p, i) =>
        p === 'ellipsis' ? (
          <span
            key={`ellipsis-${pages.slice(0, i).filter((item) => item === 'ellipsis').length}`}
            className="oui:inline-flex oui:size-8 oui:items-center oui:justify-center oui:text-[var(--color-fg-subtle)]"
          >
            <MoreHorizontal className="oui:size-3.5" />
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            aria-current={p === page ? 'page' : undefined}
            className={cn(btnBase, p === page ? btnActive : btnDefault)}
          >
            {p}
          </button>
        ),
      )}

      <button
        type="button"
        onClick={() => {
          if (!(page >= totalPages)) onPageChange(page + 1);
        }}
        aria-disabled={page >= totalPages}
        aria-label={t.next}
        className={cn(btnBase, btnDefault, page >= totalPages && btnDisabled)}
      >
        <ChevronRight className="oui:size-3.5 oui:rtl:-scale-x-100" />
      </button>
    </nav>
  );
}
