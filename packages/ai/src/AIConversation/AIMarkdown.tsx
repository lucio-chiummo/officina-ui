import { aiConversationText, cn, hostOf, isAllowedUrl, useMessages } from '@officina/ui/internal';
import { Fragment, memo, useId } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { isTooComplex, splitMarkdown } from './markdown-text';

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

type PartProps = Pick<AIMarkdownProps, 'children' | 'linkDomains' | 'imageDomains'>;

const sameList = (a: readonly string[] = [], b: readonly string[] = []) =>
  a.length === b.length && a.every((item, i) => item === b[i]);
const sameProps = (a: PartProps, b: PartProps) =>
  a.children === b.children &&
  sameList(a.linkDomains, b.linkDomains) &&
  sameList(a.imageDomains, b.imageDomains);

/** A part of the text. The parts that are complete are not read again while the last one grows. */
const Part = memo(function Part({ children, linkDomains, imageDomains }: PartProps) {
  const t = useMessages('aiConversation', aiConversationText);
  const id = useId();
  const plain = <p className="oui:whitespace-pre-wrap">{children}</p>;
  if (isTooComplex(children)) return plain;
  try {
    // Called, not rendered: a boundary would catch nothing on the server.
    return Markdown({
      children,
      remarkPlugins: [remarkGfm],
      // Footnotes have ids, and two answers can have the same.
      remarkRehypeOptions: { clobberPrefix: `${id}-` },
      components: {
        // Headings of an answer sit below those of the page.
        h1: 'h3',
        // Without the id that every list of footnotes has.
        h2: ({ children: text }) => <h4>{text}</h4>,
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
      },
    });
  } catch {
    return plain;
  }
}, sameProps);

function AIMarkdownBase({ children, linkDomains, imageDomains, className }: AIMarkdownProps) {
  return (
    <div
      dir="auto"
      className={cn(
        'oui:richtext oui:richtext-sm oui:dark:richtext-invert oui:max-w-none oui:break-words',
        'oui:[&>:first-child]:mt-0 oui:[&>:last-child]:mb-0',
        className,
      )}
    >
      {splitMarkdown(children).map((part, index) => (
        // Parts are only added at the end.
        // eslint-disable-next-line react/no-array-index-key
        <Fragment key={index}>
          {index > 0 && '\n'}
          <Part {...(linkDomains && { linkDomains })} {...(imageDomains && { imageDomains })}>
            {part}
          </Part>
        </Fragment>
      ))}
    </div>
  );
}

/**
 * Markdown from a model, safe to show: no HTML, and links and images only for domains you allow.
 * Reads again only what changed, so a long conversation stays fast while one answer streams. Text
 * that is nested too deep to read safely shows as it is.
 */
export const AIMarkdown = memo(
  AIMarkdownBase,
  (a, b) => a.className === b.className && sameProps(a, b),
);
