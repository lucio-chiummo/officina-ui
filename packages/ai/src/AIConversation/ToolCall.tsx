import { aiConversationText, cn, useMessages } from '@officina/ui/internal';
import { ChevronRight } from 'lucide-react';

import { formatValue } from './format-value';
import { StatusIcon } from './StatusIcon';

export type ToolCallData = {
  id: string;
  /** What the tool does, for people: "Search orders" rather than `search_orders`. */
  title: string;
  /**
   * `pending` while the call waits for something, such as the user's approval, and `denied` when
   * the user refused it.
   */
  status: 'pending' | 'running' | 'done' | 'error' | 'denied';
  /** What the agent passed to the tool. */
  input?: unknown;
  /** What the tool returned, or why it failed. */
  output?: unknown;
};

export type ToolCallProps = {
  /** The call to show. */
  tool: ToolCallData;
  /** Show the input and result from the start. */
  defaultOpen?: boolean;
  className?: string;
};

function Value({ label, value }: { label: string; value: unknown }) {
  return (
    <div>
      <p className="oui:mb-1 oui:text-xs oui:font-medium oui:text-[var(--color-fg-muted)]">
        {label}
      </p>
      <pre
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable region needs it
        tabIndex={0}
        dir="auto"
        className="oui:max-h-60 oui:overflow-auto oui:rounded-md oui:bg-[var(--color-bg-muted)] oui:p-2 oui:font-mono oui:text-xs oui:whitespace-pre-wrap oui:text-[var(--color-fg-base)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
      >
        {formatValue(value)}
      </pre>
    </div>
  );
}

/** A tool the agent used. Its input and result open on request. */
export function ToolCall({ tool, defaultOpen = false, className }: ToolCallProps) {
  const t = useMessages('aiConversation', aiConversationText);
  const heading = (
    <>
      <StatusIcon status={tool.status} />
      <bdi className="oui:min-w-0 oui:font-medium oui:break-words">{tool.title}</bdi>
      <span className="oui:ms-auto oui:shrink-0 oui:text-xs oui:text-[var(--color-fg-muted)]">
        {t[tool.status]}
      </span>
    </>
  );
  const frame =
    'oui:rounded-md oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:text-sm oui:text-[var(--color-fg-base)]';
  if (tool.input === undefined && tool.output === undefined) {
    return (
      <div
        className={cn(frame, 'oui:flex oui:items-center oui:gap-2 oui:px-3 oui:py-2', className)}
      >
        {heading}
      </div>
    );
  }
  return (
    <details open={defaultOpen || undefined} className={cn(frame, 'oui:group', className)}>
      <summary className="oui:flex oui:cursor-pointer oui:list-none oui:items-center oui:gap-2 oui:rounded-md oui:px-3 oui:py-2 oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none oui:[&::-webkit-details-marker]:hidden">
        {heading}
        <ChevronRight
          className="oui:size-4 oui:shrink-0 oui:text-[var(--color-fg-muted)] oui:transition-transform oui:group-open:rotate-90 oui:rtl:-scale-x-100 oui:rtl:group-open:-rotate-90"
          aria-hidden="true"
        />
      </summary>
      <div className="oui:flex oui:flex-col oui:gap-3 oui:border-t oui:border-[var(--color-border)] oui:p-3">
        {tool.input === undefined ? null : <Value label={t.input} value={tool.input} />}
        {tool.output === undefined ? null : <Value label={t.output} value={tool.output} />}
      </div>
    </details>
  );
}
