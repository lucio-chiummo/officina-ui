import { cn } from '@lib/utils/cn';
import { type ReactNode } from 'react';

export interface OrgChartNode {
  id: string;
  label: ReactNode;
  description?: ReactNode;
  children?: OrgChartNode[];
}

export interface OrgChartProps {
  node: OrgChartNode;
  className?: string;
}

export function OrgChart({ node, className }: OrgChartProps) {
  return (
    <div
      className={cn(
        'oui:overflow-auto oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-4',
        className,
      )}
    >
      <OrgNode node={node} />
    </div>
  );
}

function OrgNode({ node }: { node: OrgChartNode }) {
  return (
    <div className="oui:flex oui:flex-col oui:items-center">
      <div className="oui:min-w-40 oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-muted)] oui:px-4 oui:py-3 oui:text-center">
        <div className="oui:text-sm oui:font-semibold oui:text-[var(--color-fg-base)]">
          {node.label}
        </div>
        {node.description ? (
          <div className="oui:mt-1 oui:text-xs oui:text-[var(--color-fg-muted)]">
            {node.description}
          </div>
        ) : null}
      </div>
      {node.children?.length ? (
        <>
          <div className="oui:h-5 oui:w-px oui:bg-[var(--color-border)]" />
          <div className="oui:flex oui:gap-4">
            {node.children.map((child) => (
              <OrgNode key={child.id} node={child} />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
