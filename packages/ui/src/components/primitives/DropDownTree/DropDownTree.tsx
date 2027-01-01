import { useMessages } from '@lib/i18n/context';
import { commonText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { ChevronDown, ChevronRight, Check } from 'lucide-react';
import { useId, useMemo, useState, type ReactNode } from 'react';

import { Popover } from '../Popover';
import { type TreeNode } from '../TreeView';

export type DropDownTreeProps = {
  /** Hierarchical tree nodes to choose from. */
  nodes: TreeNode[];
  /** Id of the selected node, or `undefined` when empty (controlled). */
  value: string | undefined;
  /** Called with the newly selected node id. */
  onChange: (id: string | undefined) => void;
  /** Field label shown above the control. */
  label?: string;
  /** Placeholder text when nothing is selected. */
  placeholder?: string;
  /** Only allow selecting leaf nodes (no children). */
  leafOnly?: boolean;
  /** Ids of branches expanded on first render. */
  defaultExpandedIds?: string[];
  /** Extra classes for the control wrapper. */
  className?: string;
};

function findLabel(nodes: TreeNode[], id: string | undefined): ReactNode {
  if (!id) return null;
  for (const node of nodes) {
    if (node.id === id) return node.label;
    if (node.children) {
      const found = findLabel(node.children, id);
      if (found != null) return found;
    }
  }
  return null;
}

function Branch({
  node,
  depth,
  expanded,
  toggle,
  value,
  select,
  leafOnly,
}: {
  node: TreeNode;
  depth: number;
  expanded: Set<string>;
  toggle: (id: string) => void;
  value: string | undefined;
  select: (id: string) => void;
  leafOnly: boolean;
}) {
  const t = useMessages('common', commonText);
  const hasChildren = (node.children?.length ?? 0) > 0;
  const isOpen = expanded.has(node.id);
  const selectable = !leafOnly || !hasChildren;
  const isSelected = value === node.id;

  return (
    <li role="treeitem" aria-expanded={hasChildren ? isOpen : undefined} aria-selected={isSelected}>
      <div
        className="oui:flex oui:items-center oui:gap-1"
        style={{ paddingInlineStart: `${depth * 16}px` }}
      >
        {hasChildren ? (
          <button
            type="button"
            aria-label={isOpen ? t.collapse : t.expand}
            onClick={() => {
              toggle(node.id);
            }}
            className="oui:rounded oui:p-0.5 oui:text-[var(--color-fg-subtle)] oui:hover:text-[var(--color-fg-base)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)]/40 oui:focus-visible:outline-none"
          >
            {isOpen ? (
              <ChevronDown className="oui:size-3.5" />
            ) : (
              <ChevronRight className="oui:size-3.5" />
            )}
          </button>
        ) : (
          <span className="oui:w-[18px]" aria-hidden="true" />
        )}
        <button
          type="button"
          disabled={!selectable}
          onClick={() => {
            if (selectable) select(node.id);
          }}
          className={cn(
            'oui:flex oui:grow oui:items-center oui:justify-between oui:gap-2 oui:rounded-md oui:px-2 oui:py-1.5 oui:text-start oui:text-sm oui:transition-colors oui:duration-[var(--motion-fast)]',
            'oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)]/40 oui:focus-visible:outline-none',
            selectable
              ? 'oui:text-[var(--color-fg-base)] oui:hover:bg-[var(--color-bg-subtle)]'
              : 'oui:cursor-default oui:text-[var(--color-fg-muted)]',
            isSelected &&
              'oui:bg-[var(--color-accent)]/8 oui:font-medium oui:text-[var(--color-accent)]',
          )}
        >
          <span className="oui:inline-flex oui:items-center oui:gap-1.5">
            {node.icon}
            {node.label}
          </span>
          {isSelected ? <Check className="oui:size-3.5 oui:shrink-0" aria-hidden="true" /> : null}
        </button>
      </div>
      {hasChildren && isOpen ? (
        <ul role="group">
          {node.children?.map((child) => (
            <Branch
              key={child.id}
              node={child}
              depth={depth + 1}
              expanded={expanded}
              toggle={toggle}
              value={value}
              select={select}
              leafOnly={leafOnly}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

/** Select-style trigger opening a tree picker — for hierarchical taxonomies. */
export function DropDownTree({
  nodes,
  value,
  onChange,
  label,
  placeholder: placeholderProp,
  leafOnly = false,
  defaultExpandedIds = [],
  className,
}: DropDownTreeProps) {
  const common = useMessages('common', commonText);
  const placeholder = placeholderProp ?? common.select;
  const id = useId();
  const [expanded, setExpanded] = useState<Set<string>>(new Set(defaultExpandedIds));
  const [open, setOpen] = useState(false);
  const display = useMemo(() => findLabel(nodes, value), [nodes, value]);

  const toggle = (nodeId: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) next.delete(nodeId);
      else next.add(nodeId);
      return next;
    });
  };

  return (
    <div className={cn('oui:flex oui:flex-col oui:gap-1.5', className)}>
      {label ? (
        <label htmlFor={id} className="oui:text-sm oui:font-medium oui:text-[var(--color-fg-base)]">
          {label}
        </label>
      ) : null}
      <Popover
        open={open}
        onOpenChange={setOpen}
        trigger={
          <button
            id={id}
            type="button"
            className="oui:flex oui:h-9 oui:w-full oui:items-center oui:justify-between oui:rounded-md oui:border oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)] oui:px-3 oui:py-2 oui:text-start oui:text-sm oui:text-[var(--color-fg-base)] oui:transition-[border-color,box-shadow] oui:duration-[var(--motion-fast)] oui:focus:outline-none oui:focus-visible:border-[var(--color-accent)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)]/20"
          >
            <span className={display ? '' : 'oui:text-[var(--color-fg-subtle)]'}>
              {display ?? placeholder}
            </span>
            <ChevronDown
              className="oui:size-4 oui:text-[var(--color-fg-subtle)]"
              aria-hidden="true"
            />
          </button>
        }
        className="oui:max-h-72 oui:w-[min(320px,94vw)] oui:overflow-auto oui:p-1.5"
      >
        <ul role="tree" aria-label={label ?? 'Tree options'}>
          {nodes.map((node) => (
            <Branch
              key={node.id}
              node={node}
              depth={0}
              expanded={expanded}
              toggle={toggle}
              value={value}
              select={(nodeId) => {
                onChange(nodeId);
                setOpen(false);
              }}
              leafOnly={leafOnly}
            />
          ))}
        </ul>
      </Popover>
    </div>
  );
}
