import { useFieldLabel } from '@lib/fieldLabel';
import { FormValue } from '@lib/FormValue';
import { useMessages } from '@lib/i18n/context';
import { commonText } from '@lib/i18n/messages';
import { useTree, type Tree } from '@lib/useTree';
import { cn } from '@lib/utils/cn';
import { ChevronDown, ChevronRight, Check } from 'lucide-react';
import {
  forwardRef,
  useId,
  useMemo,
  useState,
  type FocusEventHandler,
  type ReactNode,
} from 'react';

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
  /** Id of the button, for a label on the page. */
  id?: string;
  /** Form field name. The form sends the id of the chosen node. */
  name?: string;
  disabled?: boolean;
  /** Marks the field invalid. */
  invalid?: boolean;
  /** Same as `invalid`, as `Field` and form libraries set it. */
  'aria-invalid'?: boolean;
  /** Name for screen readers, which also read the chosen node, when no label is visible. */
  'aria-label'?: string;
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
  /** Id of the element that labels the field. Not needed in a `Field`. The own label comes first. */
  'aria-labelledby'?: string;
  onBlur?: FocusEventHandler<HTMLButtonElement>;
  onFocus?: FocusEventHandler<HTMLButtonElement>;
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
  tree,
  value,
  select,
  leafOnly,
}: {
  node: TreeNode;
  depth: number;
  tree: Tree;
  value: string | undefined;
  select: (id: string) => void;
  leafOnly: boolean;
}) {
  const hasChildren = (node.children?.length ?? 0) > 0;
  const isOpen = tree.expanded.has(node.id);
  const selectable = !leafOnly || !hasChildren;
  const isSelected = value === node.id;

  return (
    <li role="none">
      <div
        className="oui:flex oui:items-center oui:gap-1"
        style={{ paddingInlineStart: `${depth * 16}px` }}
      >
        {hasChildren ? (
          // For the mouse. With the keyboard, the arrow keys open and close the row next to it.
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => tree.toggle(node.id)}
            className="oui:rounded oui:p-0.5 oui:text-[var(--color-fg-subtle)] oui:hover:text-[var(--color-fg-base)]"
          >
            {isOpen ? (
              <ChevronDown className="oui:size-3.5" />
            ) : (
              <ChevronRight className="oui:size-3.5 oui:rtl:-scale-x-100" />
            )}
          </button>
        ) : (
          <span className="oui:w-[18px]" aria-hidden="true" />
        )}
        <button
          {...{ ...tree.itemProps(node, depth), 'aria-selected': isSelected }}
          type="button"
          onClick={() => {
            if (selectable) select(node.id);
            else tree.toggle(node.id);
          }}
          className={cn(
            'oui:flex oui:grow oui:items-center oui:justify-between oui:gap-2 oui:rounded-md oui:px-2 oui:py-1.5 oui:text-start oui:text-sm oui:transition-colors oui:duration-[var(--motion-fast)]',
            'oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none',
            selectable
              ? 'oui:text-[var(--color-fg-base)] oui:hover:bg-[var(--color-bg-subtle)]'
              : 'oui:text-[var(--color-fg-muted)]',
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
              tree={tree}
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

/** Select-style trigger opening a tree picker — for hierarchical taxonomies. The ref goes to the trigger. */
export const DropDownTree = forwardRef<HTMLButtonElement, DropDownTreeProps>(function DropDownTree(
  {
    nodes,
    value,
    onChange,
    label,
    placeholder: placeholderProp,
    leafOnly = false,
    defaultExpandedIds = [],
    className,
    id: idProp,
    name,
    disabled,
    'aria-invalid': ariaInvalid,
    invalid = ariaInvalid,
    'aria-label': ariaLabel,
    'aria-describedby': ariaDescribedBy,
    'aria-labelledby': labelledBy,
    onBlur,
    onFocus,
  },
  ref,
) {
  const ariaLabelledBy = useFieldLabel(idProp, labelledBy);
  const common = useMessages('common', commonText);
  const placeholder = placeholderProp ?? common.select;
  const generatedId = useId();
  const id = idProp ?? generatedId;
  const tree = useTree(nodes, defaultExpandedIds, value);
  const [open, setOpen] = useState(false);
  const display = useMemo(() => findLabel(nodes, value), [nodes, value]);

  return (
    <div className={cn('oui:flex oui:flex-col oui:gap-1.5', className)}>
      {label ? (
        <label
          id={`${id}-label`}
          htmlFor={id}
          className="oui:text-sm oui:font-medium oui:text-[var(--color-fg-base)]"
        >
          {label}
        </label>
      ) : null}
      <FormValue name={name} values={[value]} disabled={disabled} />
      <Popover
        open={open}
        onOpenChange={(next) => {
          if (next && value !== undefined) tree.reveal(value);
          setOpen(next);
        }}
        trigger={
          <button
            ref={ref}
            id={id}
            type="button"
            disabled={disabled}
            // The label alone would hide the chosen node from screen readers.
            aria-label={ariaLabel}
            aria-labelledby={
              ariaLabel
                ? `${id} ${id}-value`
                : label
                  ? `${id}-label ${id}-value`
                  : ariaLabelledBy
                    ? `${ariaLabelledBy} ${id}-value`
                    : undefined
            }
            aria-describedby={ariaDescribedBy}
            onBlur={onBlur}
            onFocus={onFocus}
            className={cn(
              'oui:flex oui:h-9 oui:w-full oui:items-center oui:justify-between oui:rounded-md oui:border oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)] oui:px-3 oui:py-2 oui:text-start oui:text-sm oui:text-[var(--color-fg-base)] oui:transition-[border-color,box-shadow] oui:duration-[var(--motion-fast)] oui:focus:outline-none oui:focus-visible:border-[var(--color-accent)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)]/20',
              'oui:disabled:cursor-not-allowed oui:disabled:opacity-50',
              invalid &&
                'oui:border-[var(--color-danger)] oui:focus-visible:border-[var(--color-danger)] oui:focus-visible:ring-[var(--color-danger)]',
            )}
          >
            <span
              id={`${id}-value`}
              className={cn('oui:truncate', !display && 'oui:text-[var(--color-fg-subtle)]')}
            >
              {display ?? placeholder}
            </span>
            <ChevronDown
              className="oui:size-4 oui:shrink-0 oui:text-[var(--color-fg-subtle)]"
              aria-hidden="true"
            />
          </button>
        }
        className="oui:max-h-72 oui:w-[min(320px,94vw)] oui:overflow-auto oui:p-1.5"
      >
        <ul {...tree.treeProps} aria-label={ariaLabel ?? label ?? common.options}>
          {nodes.map((node) => (
            <Branch
              key={node.id}
              node={node}
              depth={0}
              tree={tree}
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
});
