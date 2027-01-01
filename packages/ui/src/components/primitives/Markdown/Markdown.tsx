import { cn } from '@lib/utils/cn';
import ReactMarkdown from 'react-markdown';
import rehypeSanitize from 'rehype-sanitize';
import remarkGfm from 'remark-gfm';

type MarkdownProps = { children: string; className?: string };

export function Markdown({ children, className }: MarkdownProps) {
  return (
    <div
      className={cn(
        'oui:richtext oui:richtext-sm oui:dark:richtext-invert oui:max-w-none',
        className,
      )}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
