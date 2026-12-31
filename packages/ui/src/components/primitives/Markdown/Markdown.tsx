import { cn } from '@lib/utils/cn';
import ReactMarkdown from 'react-markdown';
import rehypeSanitize from 'rehype-sanitize';
import remarkGfm from 'remark-gfm';

type MarkdownProps = { children: string; className?: string };

export function Markdown({ children, className }: MarkdownProps) {
  return (
    <div className={cn('oui:prose oui:prose-sm oui:dark:prose-invert oui:max-w-none', className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
