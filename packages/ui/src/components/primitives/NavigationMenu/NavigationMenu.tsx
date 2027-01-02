import { useMessages } from '@lib/i18n/context';
import { navigationMenuText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { uniqueKeys } from '@lib/utils/unique-keys';
import * as NavigationMenuPrimitive from '@radix-ui/react-navigation-menu';
import { ChevronDown } from 'lucide-react';
import { type ReactNode } from 'react';

export interface NavigationMenuItem {
  label: string;
  href?: string;
  content?: ReactNode;
}

export interface NavigationMenuProps {
  /** Top-level menu entries, optionally with nested children. */
  items: NavigationMenuItem[];
  /** Name for screen readers, to tell several menus on a page apart. Defaults to "Main". */
  'aria-label'?: string;
  className?: string;
}

export function NavigationMenu({ items, 'aria-label': ariaLabel, className }: NavigationMenuProps) {
  const keys = uniqueKeys(items.map((item) => item.label));
  const t = useMessages('navigationMenu', navigationMenuText);
  return (
    <NavigationMenuPrimitive.Root
      aria-label={ariaLabel ?? t.label}
      className={cn(
        'oui:relative oui:z-10 oui:flex oui:max-w-max oui:flex-1 oui:items-center oui:justify-center',
        className,
      )}
    >
      <NavigationMenuPrimitive.List className="oui:flex oui:flex-wrap oui:items-center oui:gap-1">
        {items.map((item, index) => (
          <NavigationMenuPrimitive.Item key={keys[index]}>
            {item.content ? (
              <>
                <NavigationMenuPrimitive.Trigger className="oui:inline-flex oui:h-9 oui:items-center oui:gap-1 oui:rounded-md oui:px-3 oui:text-sm oui:font-medium oui:text-[var(--color-fg-base)] oui:hover:bg-[var(--color-bg-muted)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none">
                  {item.label}
                  <ChevronDown aria-hidden className="oui:size-3" />
                </NavigationMenuPrimitive.Trigger>
                <NavigationMenuPrimitive.Content className="oui:absolute oui:start-0 oui:top-full oui:mt-2 oui:min-w-72 oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-3 oui:shadow-[var(--shadow-lg)]">
                  {item.content}
                </NavigationMenuPrimitive.Content>
              </>
            ) : (
              <NavigationMenuPrimitive.Link
                href={item.href}
                className="oui:inline-flex oui:h-9 oui:items-center oui:rounded-md oui:px-3 oui:text-sm oui:font-medium oui:text-[var(--color-fg-base)] oui:hover:bg-[var(--color-bg-muted)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
              >
                {item.label}
              </NavigationMenuPrimitive.Link>
            )}
          </NavigationMenuPrimitive.Item>
        ))}
      </NavigationMenuPrimitive.List>
    </NavigationMenuPrimitive.Root>
  );
}
