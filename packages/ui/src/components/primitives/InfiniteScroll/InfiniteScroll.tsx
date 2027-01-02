import { useMessages } from '@lib/i18n/context';
import { commonText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { Children, useEffect, useRef, type ReactNode } from 'react';

export interface InfiniteScrollProps {
  /**
   * Whether more items remain to load. Pass `false` after a failed load: otherwise it tries again at
   * once, and again.
   */
  hasMore: boolean;
  /** True while a load is in flight — suppresses duplicate `onLoadMore` calls. */
  isLoading?: boolean;
  /** Called when the sentinel scrolls into view and more items are available. */
  onLoadMore: () => void;
  /** The already-loaded content. */
  children: ReactNode;
  /** Node shown while loading the next page. */
  loader?: ReactNode;
  /** Node shown once all items are loaded. */
  end?: ReactNode;
  /** Extra classes for the scroll container. */
  className?: string;
}

export function InfiniteScroll({
  hasMore,
  isLoading,
  onLoadMore,
  children,
  loader: loaderProp,
  end,
  className,
}: InfiniteScrollProps) {
  const t = useMessages('common', commonText);
  // An explicit null shows nothing.
  const loader = loaderProp === undefined ? t.loading : loaderProp;
  const sentinelRef = useRef<HTMLDivElement>(null);
  // Most apps write the callback inline. Observing again reports the end of the list again, so
  // doing that for each new callback would load a page on every render.
  const onLoadMoreRef = useRef(onLoadMore);
  onLoadMoreRef.current = onLoadMore;
  // More items that leave the end in view must load the next page, also without `isLoading`.
  const count = Children.count(children);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && hasMore && !isLoading) onLoadMoreRef.current();
      },
      { rootMargin: '240px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, isLoading, count]);

  return (
    <div className={cn('oui:space-y-3', className)}>
      {children}
      <div ref={sentinelRef} />
      {isLoading ? (
        <div className="oui:py-3 oui:text-center oui:text-sm oui:text-[var(--color-fg-muted)]">
          {loader}
        </div>
      ) : null}
      {!hasMore && end ? (
        <div className="oui:py-3 oui:text-center oui:text-sm oui:text-[var(--color-fg-subtle)]">
          {end}
        </div>
      ) : null}
    </div>
  );
}
