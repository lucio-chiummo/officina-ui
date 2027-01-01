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
      <ul className="oui:flex oui:w-max oui:min-w-full oui:list-none oui:justify-center">
        <li>
          <OrgNode node={node} />
        </li>
      </ul>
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
          <div className="oui:h-5 oui:w-px oui:bg-[var(--color-border-strong)]" />
          <ul className="oui:flex oui:list-none">
            {node.children.map((child) => (
              // `before` is the line down to this card, `after` the one that joins it to its siblings.
              <li
                key={child.id}
                className="oui:relative oui:px-2 oui:pt-5 oui:before:absolute oui:before:start-1/2 oui:before:top-0 oui:before:h-5 oui:before:w-px oui:before:bg-[var(--color-border-strong)] oui:after:absolute oui:after:start-0 oui:after:end-0 oui:after:top-0 oui:after:h-px oui:after:bg-[var(--color-border-strong)] oui:first:after:start-1/2 oui:last:after:end-1/2 oui:only:after:hidden"
              >
                <OrgNode node={child} />
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
