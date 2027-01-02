import { useState, type FocusEvent, type KeyboardEvent } from 'react';

import { focusByLetter, inlineKeys } from './keyboard';

type Node = { id: string; children?: Node[] };

const ITEM = '[data-tree-id]';

/** The nodes that show: those with every parent open. */
function visible(nodes: Node[], expanded: Set<string>): string[] {
  return nodes.flatMap((node) => [
    node.id,
    ...(node.children && expanded.has(node.id) ? visible(node.children, expanded) : []),
  ]);
}

/** The ids of the branches around a node, or `undefined` when it is not in the tree. */
function parentsOf(nodes: Node[], id: string): string[] | undefined {
  for (const node of nodes) {
    if (node.id === id) return [];
    const parents = parentsOf(node.children ?? [], id);
    if (parents) return [node.id, ...parents];
  }
  return undefined;
}

/**
 * Open branches and keyboard access of a tree, as the WAI-ARIA Authoring Practices describe.
 * The tree is one tab stop. The elements with `itemProps` are its focusable rows: buttons,
 * which Enter and Space press.
 */
export function useTree(nodes: Node[], defaultExpandedIds: string[], selectedId?: string) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(defaultExpandedIds));
  const [focusedId, setFocusedId] = useState<string>();

  const ids = visible(nodes, expanded);
  const tabStop = [focusedId, selectedId].find((id) => id !== undefined && ids.includes(id));

  const toggle = (id: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  /** Opens the branches around a node, so that it shows. */
  const reveal = (id: string) =>
    setExpanded((current) => new Set([...current, ...(parentsOf(nodes, id) ?? [])]));

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const row = (event.target as Element).closest<HTMLElement>(ITEM);
    if (!row || event.altKey || event.ctrlKey || event.metaKey) return;
    const rows = [...event.currentTarget.querySelectorAll<HTMLElement>(ITEM)];
    const index = rows.indexOf(row);
    const level = (item: HTMLElement) => Number(item.getAttribute('aria-level'));
    const open = row.getAttribute('aria-expanded');
    const { forward, back } = inlineKeys(event.currentTarget);

    let next: HTMLElement | undefined;
    if (event.key === 'ArrowDown') next = rows[index + 1];
    else if (event.key === 'ArrowUp') next = rows[index - 1];
    else if (event.key === 'Home') next = rows[0];
    else if (event.key === 'End') next = rows.at(-1);
    else if (event.key === forward) {
      if (open === 'false') toggle(row.dataset['treeId'] ?? '');
      else if (open === 'true') next = rows[index + 1];
    } else if (event.key === back) {
      if (open === 'true') toggle(row.dataset['treeId'] ?? '');
      else next = rows.slice(0, index).findLast((item) => level(item) < level(row));
    } else {
      focusByLetter(event, ITEM);
      return;
    }
    event.preventDefault();
    next?.focus();
  };

  return {
    expanded,
    toggle,
    reveal,
    treeProps: {
      role: 'tree',
      onKeyDown,
      onFocus: (event: FocusEvent<HTMLElement>) => {
        const id = event.target.closest<HTMLElement>(ITEM)?.dataset['treeId'];
        if (id !== undefined) setFocusedId(id);
      },
    },
    itemProps: (node: Node, depth: number) => ({
      role: 'treeitem',
      'data-tree-id': node.id,
      'aria-level': depth + 1,
      'aria-expanded': node.children?.length ? expanded.has(node.id) : undefined,
      tabIndex: node.id === (tabStop ?? ids[0]) ? 0 : -1,
    }),
  };
}

export type Tree = ReturnType<typeof useTree>;
