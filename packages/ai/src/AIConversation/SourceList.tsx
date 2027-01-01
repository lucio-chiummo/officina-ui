import { aiConversationText, cn, useMessages } from '@officina/ui/internal';

import { hostOf, isAllowedUrl } from './safe-url';

export type AISource = {
  id: string;
  title: string;
  url?: string;
};

export type SourceListProps = {
  /** What an answer is based on. */
  sources: AISource[];
  /**
   * Domains that sources may link to, with their subdomains. Other sources show as text.
   * `'self'` allows relative links. Default: none.
   */
  linkDomains?: readonly string[];
  className?: string;
};

/** Numbered sources of an answer. */
export function SourceList({ sources, linkDomains, className }: SourceListProps) {
  const t = useMessages('aiConversation', aiConversationText);
  return (
    <div className={cn('oui:text-sm', className)}>
      <p className="oui:mb-1 oui:font-medium oui:text-[var(--color-fg-base)]">{t.sources}</p>
      <ol aria-label={t.sources} className="oui:flex oui:flex-col oui:gap-1">
        {sources.map((source, index) => {
          const host = source.url ? hostOf(source.url) : undefined;
          return (
            <li key={source.id} className="oui:flex oui:gap-2 oui:text-[var(--color-fg-muted)]">
              <span aria-hidden="true">{index + 1}.</span>
              <span className="oui:min-w-0 oui:break-words">
                {isAllowedUrl(source.url, linkDomains) ? (
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="oui:rounded-sm oui:text-[var(--color-accent-fg)] oui:underline oui:underline-offset-2 oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
                  >
                    {source.title}
                  </a>
                ) : (
                  <bdi>{source.title}</bdi>
                )}
                {host ? <bdi> ({host})</bdi> : null}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
