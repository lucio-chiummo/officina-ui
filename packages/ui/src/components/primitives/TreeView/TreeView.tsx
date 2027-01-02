import type { ReactNode } from 'react';

import { useTree, type Tree } from '@lib/useTree';
import { cn } from '@lib/utils/cn';
import { ChevronDown, ChevronRight } from 'lucide-react';

export type TreeNode = {
  id: string;
  label: ReactNode;
  icon?: ReactNode;
  children?: TreeNode[];
};

type TreeViewProps = {
  /** Hierarchical nodes to render. */
  nodes: TreeNode[];
  /** Ids of branches expanded on first render. */
  defaultExpandedIds?: string[];
  /** Called with the node id when a node is selected. */
  onSelect?: (id: string) => void;
  /** Extra classes for the tree container. */
  className?: string;
  /** Name of the tree for screen readers, such as "Folders". */
  'aria-label'?: string;
};

export function TreeView({
  nodes,
  defaultExpandedIds = [],
  onSelect,
  className,
  'aria-label': ariaLabel,
}: TreeViewProps) {
  const tree = useTree(nodes, defaultExpandedIds);

  return (
    <ul
      {...tree.treeProps}
      aria-label={ariaLabel}
      className={cn('oui:list-none oui:text-sm', className)}
    >
      {nodes.map((node) => (
        <TreeItem
          key={node.id}
          node={node}
          depth={0}
          tree={tree}
          {...(onSelect ? { onSelect } : {})}
        />
      ))}
    </ul>
  );
}

function TreeItem({
  node,
  depth,
  tree,
  onSelect,
}: {
  node: TreeNode;
  depth: number;
  tree: Tree;
  onSelect?: (id: string) => void;
}) {
  const hasChildren = (node.children?.length ?? 0) > 0;
  const isOpen = tree.expanded.has(node.id);

  return (
    <li role="none">
      <button
        {...tree.itemProps(node, depth)}
        type="button"
        onClick={() => {
          if (hasChildren) tree.toggle(node.id);
          onSelect?.(node.id);
        }}
        style={{ paddingInlineStart: `${String(depth * 16 + 8)}px` }}
        className="oui:flex oui:w-full oui:items-center oui:gap-2 oui:rounded-md oui:px-2 oui:py-1 oui:text-start oui:hover:bg-[var(--color-bg-muted)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
      >
        {hasChildren ? (
          <span aria-hidden="true" className="oui:shrink-0 oui:text-[var(--color-fg-muted)]">
            {isOpen ? (
              <ChevronDown className="oui:size-3.5" />
            ) : (
              <ChevronRight className="oui:size-3.5 oui:rtl:-scale-x-100" />
            )}
          </span>
        ) : (
          <span aria-hidden="true" className="oui:size-3 oui:shrink-0" />
        )}
        {node.icon}
        <span className="oui:min-w-0 oui:text-[var(--color-fg-muted)]">{node.label}</span>
      </button>
      {hasChildren && isOpen ? (
        <ul role="group" className="oui:list-none">
          {node.children!.map((child) => (
            <TreeItem
              key={child.id}
              node={child}
              depth={depth + 1}
              tree={tree}
              {...(onSelect ? { onSelect } : {})}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}
