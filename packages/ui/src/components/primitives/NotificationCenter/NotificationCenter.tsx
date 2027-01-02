import {
  FloatingFocusManager,
  FloatingPortal,
  autoUpdate,
  flip,
  offset,
  shift,
  useClick,
  useDismiss,
  useFloating,
  useInteractions,
  useRole,
} from '@floating-ui/react';
import { useMessages } from '@lib/i18n/context';
import { commonText, notificationCenterText } from '@lib/i18n/messages';
import { useEscape } from '@lib/useEscape';
import { cn } from '@lib/utils/cn';
import { Bell, Check } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';

import { fitWindow, portalRoot } from '../_internal/floating';

export type Notification = {
  id: string;
  title: string;
  description?: string;
  icon?: ReactNode;
  meta?: ReactNode;
  unread?: boolean;
  timestamp?: Date | string;
  onClick?: () => void;
};

export type NotificationCenterProps = {
  /** Notifications to display, newest first. */
  notifications: Notification[];
  /** Called when "mark all as read" is pressed. */
  onMarkAllRead?: () => void;
  /** Called with an id when a single item is marked read. */
  onMarkRead?: (id: string) => void;
  /** Called when the clear-all action is pressed. */
  onClear?: () => void;
  /** Called when the "see all" footer link is pressed. Without it, the link shows the rest here. */
  onSeeAll?: () => void;
  /** Number of items shown before "see all" is pressed. */
  maxVisible?: number;
  /** Content rendered when there are no notifications. */
  emptyState?: ReactNode;
  /** Accessible label for the panel/trigger. */
  label?: string;
  className?: string;
};

/** Milliseconds since 1970, or undefined without a date that can be read. */
function timeOf({ timestamp }: Notification): number | undefined {
  const time = timestamp ? new Date(timestamp).getTime() : NaN;
  return Number.isNaN(time) ? undefined : time;
}

function relativeTime(time: number, t: typeof notificationCenterText): string {
  const diff = Math.floor((Date.now() - time) / 1000);
  if (diff < 60) return t.justNow;
  if (diff < 3600) return t.minutesAgo(Math.floor(diff / 60));
  if (diff < 86400) return t.hoursAgo(Math.floor(diff / 3600));
  return t.daysAgo(Math.floor(diff / 86400));
}

function sortByTimestamp(notifications: Notification[]): Notification[] {
  return [...notifications].sort((a, b) => {
    const [first, second] = [timeOf(a), timeOf(b)];
    if (first === undefined) return second === undefined ? 0 : 1;
    return second === undefined ? -1 : second - first;
  });
}

export function NotificationCenter({
  notifications,
  onMarkAllRead,
  onMarkRead,
  onClear,
  onSeeAll,
  maxVisible = 8,
  emptyState,
  label: labelProp,
  className,
}: NotificationCenterProps) {
  const t = useMessages('notificationCenter', notificationCenterText);
  const common = useMessages('common', commonText);
  const label = labelProp ?? t.title;
  const id = useId();
  const [open, setOpenState] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const setOpen = (next: boolean) => {
    setOpenState(next);
    if (!next) setShowAll(false);
  };
  const unreadCount = notifications.filter((n) => n.unread).length;
  const sorted = sortByTimestamp(notifications);
  const visible = showAll ? sorted : sorted.slice(0, maxVisible);
  const hasMore = sorted.length > visible.length;

  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: setOpen,
    middleware: [offset(8), flip(), shift({ padding: 8 }), fitWindow],
    whileElementsMounted: autoUpdate,
    placement: 'bottom-end',
  });

  const click = useClick(context);
  const dismiss = useDismiss(context, { escapeKey: false });
  useEscape(open, () => setOpen(false));
  const role = useRole(context);
  const { getReferenceProps, getFloatingProps } = useInteractions([click, dismiss, role]);

  /** Some buttons go away when they are pressed, and focus would go with them. */
  const act = (action: () => void) => {
    refs.floating.current?.focus();
    action();
  };

  return (
    <div className={cn('oui:relative oui:inline-block', className)}>
      <button
        ref={refs.setReference}
        type="button"
        aria-label={`${label}${unreadCount > 0 ? `, ${t.unread(unreadCount)}` : ''}`}
        className="oui:relative oui:flex oui:size-9 oui:items-center oui:justify-center oui:rounded-[var(--radius-md)] oui:text-[var(--color-fg-muted)] oui:transition-colors oui:hover:bg-[var(--color-bg-muted)] oui:hover:text-[var(--color-fg-base)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
        {...getReferenceProps()}
      >
        <Bell className="oui:size-5" />
        {unreadCount > 0 && (
          <span className="oui:absolute oui:end-1 oui:top-1 oui:flex oui:size-4 oui:items-center oui:justify-center oui:rounded-full oui:bg-[var(--color-accent)] oui:text-[0.625rem] oui:leading-none oui:font-bold oui:text-[var(--color-accent-contrast)]">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <FloatingPortal {...portalRoot(refs.domReference.current)}>
          <FloatingFocusManager context={context} modal={false}>
            <div
              ref={refs.setFloating}
              style={floatingStyles}
              className="oui:z-50 oui:w-[min(20rem,calc(100vw-1rem))] oui:overflow-hidden oui:rounded-[var(--radius-lg)] oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:shadow-[var(--shadow-lg)] oui:outline-none"
              {...getFloatingProps({ 'aria-labelledby': id })}
            >
              {/* Header */}
              <div className="oui:flex oui:items-center oui:justify-between oui:border-b oui:border-[var(--color-border)] oui:px-4 oui:py-3">
                <div className="oui:flex oui:items-center oui:gap-2">
                  <h2
                    id={id}
                    className="oui:text-sm oui:font-semibold oui:text-[var(--color-fg-base)]"
                  >
                    {label}
                  </h2>
                  {unreadCount > 0 && (
                    <span className="oui:flex oui:h-5 oui:items-center oui:rounded-full oui:bg-[var(--color-accent)] oui:px-1.5 oui:text-[0.625rem] oui:font-bold oui:text-[var(--color-accent-contrast)]">
                      {unreadCount}
                    </span>
                  )}
                </div>
                <div className="oui:flex oui:items-center oui:gap-2">
                  {onMarkAllRead && unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => act(onMarkAllRead)}
                      className="oui:flex oui:items-center oui:gap-1 oui:text-xs oui:text-[var(--color-accent)] oui:hover:underline oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
                    >
                      <Check className="oui:size-3" />
                      {t.markAllRead}
                    </button>
                  )}
                  {onClear && notifications.length > 0 && (
                    <button
                      type="button"
                      onClick={() => act(onClear)}
                      className="oui:text-xs oui:text-[var(--color-fg-muted)] oui:hover:text-[var(--color-fg-base)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
                    >
                      {common.clear}
                    </button>
                  )}
                </div>
              </div>

              {/* List */}
              <div className="oui:max-h-[420px] oui:overflow-y-auto">
                {visible.length === 0 ? (
                  <div className="oui:flex oui:flex-col oui:items-center oui:justify-center oui:gap-2 oui:py-10 oui:text-center">
                    {emptyState ?? (
                      <>
                        <Bell className="oui:size-8 oui:text-[var(--color-fg-subtle)]" />
                        <p className="oui:text-sm oui:text-[var(--color-fg-muted)]">{t.empty}</p>
                      </>
                    )}
                  </div>
                ) : (
                  <ul>
                    {visible
                      .map((n) => ({ n, time: timeOf(n) }))
                      .map(({ n, time }) => (
                        <li
                          key={n.id}
                          className="oui:border-b oui:border-[var(--color-border)] oui:last:border-0"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onMarkRead?.(n.id);
                              n.onClick?.();
                            }}
                            className={cn(
                              'oui:flex oui:w-full oui:gap-3 oui:px-4 oui:py-3 oui:text-start oui:-outline-offset-2 oui:outline-[var(--color-accent)] oui:transition-colors oui:hover:bg-[var(--color-bg-muted)] oui:focus-visible:outline-2',
                              n.unread && 'oui:bg-[var(--color-accent-muted)]/20',
                            )}
                          >
                            <div className="oui:relative oui:mt-0.5 oui:flex oui:size-8 oui:shrink-0 oui:items-center oui:justify-center oui:rounded-full oui:bg-[var(--color-bg-muted)] oui:text-[var(--color-fg-muted)]">
                              {n.icon ?? <Bell className="oui:size-4" />}
                              {n.unread && (
                                <span className="oui:absolute oui:-end-0.5 oui:-top-0.5 oui:size-2 oui:rounded-full oui:bg-[var(--color-accent)] oui:ring-2 oui:ring-[var(--color-bg-base)]" />
                              )}
                            </div>
                            <div className="oui:min-w-0 oui:flex-1">
                              <div className="oui:flex oui:items-start oui:justify-between oui:gap-2">
                                <p className="oui:min-w-0 oui:text-sm oui:leading-snug oui:font-medium oui:text-[var(--color-fg-base)]">
                                  {n.title}
                                  {n.unread && <span className="oui:sr-only"> {t.isUnread}</span>}
                                </p>
                                {time !== undefined && (
                                  <span className="oui:shrink-0 oui:text-[0.625rem] oui:text-[var(--color-fg-subtle)]">
                                    {relativeTime(time, t)}
                                  </span>
                                )}
                              </div>
                              {n.description && (
                                <p className="oui:mt-0.5 oui:line-clamp-2 oui:text-xs oui:text-[var(--color-fg-muted)]">
                                  {n.description}
                                </p>
                              )}
                              {n.meta && (
                                <div className="oui:mt-1 oui:text-[0.625rem] oui:text-[var(--color-fg-subtle)]">
                                  {n.meta}
                                </div>
                              )}
                            </div>
                          </button>
                        </li>
                      ))}
                  </ul>
                )}
              </div>

              {/* Footer */}
              {(hasMore || onSeeAll) && notifications.length > 0 && (
                <div className="oui:border-t oui:border-[var(--color-border)] oui:px-4 oui:py-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (!onSeeAll) {
                        act(() => setShowAll(true));
                        return;
                      }
                      onSeeAll();
                      setOpen(false);
                    }}
                    className="oui:w-full oui:text-center oui:text-xs oui:font-medium oui:text-[var(--color-accent)] oui:-outline-offset-2 oui:outline-[var(--color-accent)] oui:hover:underline oui:focus-visible:outline-2"
                  >
                    {hasMore ? t.seeAllCount(notifications.length) : t.seeAll}
                  </button>
                </div>
              )}
            </div>
          </FloatingFocusManager>
        </FloatingPortal>
      )}
    </div>
  );
}
