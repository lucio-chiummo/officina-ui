import { Tab, TabGroup, TabList, TabPanel, TabPanels } from '@headlessui/react';
import { mirrorArrowKeys } from '@lib/keyboard';
import { cn } from '@lib/utils/cn';
import { uniqueKeys } from '@lib/utils/unique-keys';
import { useEffect, useRef, useState, type ReactNode } from 'react';

export type TabItem = {
  /** Tells the tabs apart, so that one keeps its content when its label changes. Default: the label. */
  id?: string;
  label: string;
  content: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  badge?: string | number;
};

export type TabsProps = {
  /** Tab definitions; each provides a label and panel content. */
  items: TabItem[];
  /** Initially selected tab index when uncontrolled. */
  defaultIndex?: number;
  /** Controlled selected tab index. */
  selectedIndex?: number;
  /** Called with the newly selected index. */
  onChange?: (index: number) => void;
  className?: string;
  /** Visual style of the tab strip. */
  variant?: 'underline' | 'pills';
};

/** The tab at `index`, or the next one that can be used, as Headless UI chooses the first tab. */
function usableIndex(items: TabItem[], index: number) {
  const start = Math.max(0, Math.min(index, items.length - 1));
  const order = [...items.keys()];
  return (
    [...order.slice(start), ...order.slice(0, start)].find((i) => !items[i]?.disabled) ?? start
  );
}

export function Tabs({
  items,
  defaultIndex,
  selectedIndex,
  onChange,
  className,
  variant = 'underline',
}: TabsProps) {
  const keys = uniqueKeys(items.map((item) => item.id ?? item.label));

  // Headless UI remembers the position, and shows another tab when one before it is removed.
  const [own, setOwn] = useState<{ index: number; key: string | undefined }>({
    index: defaultIndex ?? 0,
    key: undefined,
  });
  const ownPosition = own.key === undefined ? -1 : keys.indexOf(own.key);
  const ownIndex = ownPosition < 0 ? usableIndex(items, own.index) : ownPosition;
  if (items.length > 0 && (own.index !== ownIndex || own.key !== keys[ownIndex])) {
    setOwn({ index: ownIndex, key: keys[ownIndex] });
  }

  // With more tabs than fit, the selected one can be out of sight. Not `scrollIntoView`, which would
  // scroll the page as well.
  const shownIndex = selectedIndex ?? ownIndex;
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const list = listRef.current;
    const tab = list?.children[shownIndex];
    if (!list || !tab) return;
    const room = list.getBoundingClientRect();
    const { left, right } = tab.getBoundingClientRect();
    if (left < room.left) list.scrollLeft += left - room.left;
    else if (right > room.right) list.scrollLeft += right - room.right;
  }, [shownIndex]);

  return (
    <TabGroup
      selectedIndex={shownIndex}
      onChange={(index) => {
        setOwn({ index, key: keys[index] });
        onChange?.(index);
      }}
      className={cn('oui:w-full', className)}
    >
      <TabList
        ref={listRef}
        onKeyDownCapture={mirrorArrowKeys}
        className={cn(
          // More tabs than fit scroll sideways. Clipped, so lines and focus rings stay inside.
          'oui:flex oui:[scrollbar-width:thin] oui:gap-1 oui:overflow-x-auto',
          variant === 'underline'
            ? 'oui:shadow-[inset_0_-1px_0_var(--color-border)] oui:forced-colors:border-b'
            : 'oui:rounded-lg oui:bg-[var(--color-bg-muted)] oui:p-1',
        )}
      >
        {items.map((item, index) => (
          <Tab
            key={keys[index]}
            {...(item.disabled !== undefined ? { disabled: item.disabled } : {})}
            className={({ selected }) =>
              cn(
                'oui:group oui:relative oui:flex oui:shrink-0 oui:cursor-pointer oui:items-center oui:gap-1.5 oui:px-3 oui:py-2 oui:text-sm oui:font-medium',
                'oui:transition-[color,background-color,box-shadow,transform] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)]',
                'oui:active:scale-[0.99]',
                'oui:focus:outline-none oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:ring-inset',
                'oui:disabled:cursor-not-allowed oui:disabled:opacity-50',
                variant === 'underline'
                  ? cn(
                      'oui:border-b-2',
                      selected
                        ? 'oui:border-[var(--color-accent)] oui:text-[var(--color-accent)]'
                        : 'oui:border-transparent oui:text-[var(--color-fg-muted)] oui:hover:text-[var(--color-fg-base)] oui:forced-colors:border-[Canvas]',
                    )
                  : cn(
                      'oui:rounded-md',
                      selected
                        ? 'oui:bg-[var(--color-bg-base)] oui:text-[var(--color-fg-base)] oui:shadow-[var(--shadow-sm)]'
                        : 'oui:text-[var(--color-fg-muted)] oui:hover:text-[var(--color-fg-base)]',
                    ),
              )
            }
          >
            {item.icon ? (
              <span className="oui:inline-flex oui:shrink-0 oui:items-center oui:text-current">
                {item.icon}
              </span>
            ) : null}
            {item.label}
            {item.badge != null && (
              <span className="oui:inline-flex oui:min-w-[1.125rem] oui:items-center oui:justify-center oui:rounded-full oui:bg-[var(--color-bg-muted)] oui:px-1.5 oui:py-0.5 oui:text-[0.625rem] oui:font-semibold oui:text-[var(--color-fg-muted)]">
                {item.badge}
              </span>
            )}
          </Tab>
        ))}
      </TabList>
      <TabPanels className="oui:mt-4">
        {items.map((item, index) => (
          <TabPanel
            key={keys[index]}
            className="oui:rounded-[var(--radius-sm)] oui:focus:outline-none oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:ring-offset-4 oui:focus-visible:ring-offset-[var(--color-bg-base)]"
          >
            {item.content}
          </TabPanel>
        ))}
      </TabPanels>
    </TabGroup>
  );
}
