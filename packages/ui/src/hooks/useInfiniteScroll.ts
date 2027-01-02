import { useCallback, useEffect, useRef } from 'react';

interface UseInfiniteScrollOptions {
  /** Called when the end of the list comes into view. */
  onLoadMore: () => void;
  /** Whether there is more to load. */
  hasMore: boolean;
  /**
   * Whether a page is loading. Pass it so that `onLoadMore` waits for the page, and runs again
   * when the page was too short to push the end of the list out of view.
   */
  loading?: boolean;
  /** How much of the last element must be visible, from 0 to 1. */
  threshold?: number;
}

export function useInfiniteScroll<T extends HTMLElement = HTMLElement>({
  onLoadMore,
  hasMore,
  loading = false,
  threshold = 0,
}: UseInfiniteScrollOptions) {
  const observer = useRef<IntersectionObserver | null>(null);
  const node = useRef<T | null>(null);

  const onLoadMoreRef = useRef(onLoadMore);
  onLoadMoreRef.current = onLoadMore;
  const hasMoreRef = useRef(hasMore);
  hasMoreRef.current = hasMore && !loading;

  const attach = useCallback(() => {
    observer.current?.disconnect();
    const el = node.current;
    if (!el || !hasMoreRef.current) return;
    observer.current = new IntersectionObserver(
      (entries) => {
        // A busy page reports several changes at once.
        if (entries.some((entry) => entry.isIntersecting) && hasMoreRef.current)
          onLoadMoreRef.current();
      },
      { threshold },
    );
    observer.current.observe(el);
  }, [threshold]);

  // The ref callback identity must stay stable: React detaches and reattaches a
  // changing ref callback on every render, and each reattach re-observes the
  // sentinel — which fires onLoadMore again while it is still on screen.
  const sentinelRef = useCallback(
    (el: T | null) => {
      node.current = el;
      attach();
    },
    [attach],
  );

  // Reacting to hasMore here rather than inside the ref callback keeps the
  // callback stable while still resuming or stopping observation.
  useEffect(() => {
    attach();
    return () => observer.current?.disconnect();
  }, [attach, hasMore, loading]);

  return sentinelRef;
}
