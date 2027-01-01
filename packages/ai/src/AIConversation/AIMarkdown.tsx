import { aiConversationText, cn, useMessages } from '@officina/ui/internal';
import { memo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { hostOf, isAllowedUrl } from './safe-url';

export type AIMarkdownProps = {
  /** Markdown written by the model. HTML in it is shown as text. */
  children: string;
  /**
   * Domains that links may lead to, with their subdomains. Other links show as text with their
   * domain. `'self'` allows relative links. Default: none.
   */
  linkDomains?: readonly string[];
  /**
   * Domains that images may load from, with their subdomains. Loading an image sends a request, so
   * an agent could use one to leak data. Default: none.
   */
  imageDomains?: readonly string[];
  className?: string;
};

function AIMarkdownBase({ children, linkDomains, imageDomains, className }: AIMarkdownProps) {
  const t = useMessages('aiConversation', aiConversationText);
  return (
    <div
      dir="auto"
      className={cn(
        'oui:richtext oui:richtext-sm oui:dark:richtext-invert oui:max-w-none oui:break-words',
        'oui:[&>:first-child]:mt-0 oui:[&>:last-child]:mb-0',
        className,
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // Headings of an answer sit below those of the page.
          h1: 'h3',
          h2: 'h4',
          h3: 'h5',
          h4: 'h6',
          h5: 'h6',
          a({ href, children: text }) {
            if (isAllowedUrl(href, linkDomains)) {
              return (
                <a href={href} target="_blank" rel="noopener noreferrer nofollow">
                  {text}
                </a>
              );
            }
            const host = href ? hostOf(href) : undefined;
            return (
              <span>
                {text}
                {host ? <bdi> ({host})</bdi> : null}
              </span>
            );
          },
          img({ src, alt }) {
            if (typeof src === 'string' && isAllowedUrl(src, imageDomains)) {
              return <img src={src} alt={alt ?? ''} referrerPolicy="no-referrer" loading="lazy" />;
            }
            return <span>{t.imageBlocked(alt ?? '')}</span>;
          },
          // Both can scroll sideways, so the keyboard has to reach them.
          pre({ children: code }) {
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- see above
            return <pre tabIndex={0}>{code}</pre>;
          },
          table({ children: rows }) {
            return (
              // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- see above
              <div tabIndex={0} role="group" aria-label={t.table} className="oui:overflow-x-auto">
                <table>{rows}</table>
              </div>
            );
          },
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}

const sameList = (a: readonly string[] = [], b: readonly string[] = []) =>
  a.length === b.length && a.every((item, i) => item === b[i]);

/**
 * Markdown from a model, safe to show: no HTML, and links and images only for domains you allow.
 * Renders again only when its text changes, so a long conversation stays fast while one answer
 * streams.
 */
export const AIMarkdown = memo(
  AIMarkdownBase,
  (a, b) =>
    a.children === b.children &&
    a.className === b.className &&
    sameList(a.linkDomains, b.linkDomains) &&
    sameList(a.imageDomains, b.imageDomains),
);
