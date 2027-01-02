import { Dialog as HeadlessDialog, DialogPanel, DialogTitle } from '@headlessui/react';
import { useMessages } from '@lib/i18n/context';
import { commandPaletteText } from '@lib/i18n/messages';
import { Command, defaultFilter } from 'cmdk';
import { useEffect, type ReactNode } from 'react';
import { create } from 'zustand';

export type CommandAction = {
  id: string;
  label: string;
  section: 'navigation' | 'actions' | 'recent';
  icon?: ReactNode;
  keywords?: string[];
  perform: () => void;
};

type CommandStore = {
  actions: CommandAction[];
  open: boolean;
  setOpen: (open: boolean) => void;
  register: (actions: CommandAction[]) => () => void;
};

export const useCommandStore = create<CommandStore>((set) => ({
  actions: [],
  open: false,
  setOpen: (open) => set({ open }),
  register: (actions) => {
    set((state) => ({
      actions: [
        ...state.actions.filter((item) => !actions.some((next) => next.id === item.id)),
        ...actions,
      ],
    }));
    return () =>
      set((state) => ({
        // Not by id: another component can have registered the same one since.
        actions: state.actions.filter((item) => !actions.includes(item)),
      }));
  },
}));

export function registerCommands(actions: CommandAction[]) {
  return useCommandStore.getState().register(actions);
}

export function CommandPalette({
  label: labelProp,
  placeholder: placeholderProp,
}: {
  label?: string;
  placeholder?: string;
}) {
  const t = useMessages('commandPalette', commandPaletteText);
  const label = labelProp ?? t.label;
  const placeholder = placeholderProp ?? t.placeholder;
  const { actions, open, setOpen } = useCommandStore();
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (
        // Upper case with Caps Lock. With Shift or Alt it is another shortcut, of the browser.
        event.key.toLowerCase() === 'k' &&
        (event.metaKey || event.ctrlKey) &&
        !event.shiftKey &&
        !event.altKey
      ) {
        event.preventDefault();
        setOpen(!useCommandStore.getState().open);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [setOpen]);
  const sections = new Map<CommandAction['section'], CommandAction[]>();
  for (const action of actions) {
    sections.set(action.section, [...(sections.get(action.section) ?? []), action]);
  }
  return (
    <HeadlessDialog
      open={open}
      onClose={() => setOpen(false)}
      className="oui:relative oui:z-[9996]"
    >
      <div
        className="oui:fixed oui:inset-0 oui:bg-black/40 oui:transition-opacity oui:duration-[var(--motion-base)] oui:ease-[var(--ease-standard)]"
        aria-hidden="true"
      />
      <div className="oui:fixed oui:inset-0 oui:flex oui:items-start oui:justify-center oui:p-3 oui:pt-4 oui:sm:p-4 oui:sm:pt-24">
        <DialogPanel className="oui:flex oui:max-h-full oui:w-full oui:max-w-lg oui:flex-col oui:overflow-hidden oui:rounded-[var(--radius-md)] oui:border oui:border-[var(--color-border-strong)] oui:bg-[var(--color-bg-base)] oui:shadow-[var(--shadow-xl)] oui:transition-opacity oui:duration-[var(--motion-base)] oui:ease-[var(--ease-standard)]">
          <DialogTitle className="oui:sr-only">{label}</DialogTitle>
          <Command
            label={label}
            className="oui:flex oui:min-h-0 oui:flex-col"
            // The value is the id, which people do not search for.
            filter={(_id, search, keywords = []) => defaultFilter(keywords.join(' '), search)}
          >
            <Command.Input
              // eslint-disable-next-line jsx-a11y/no-autofocus -- people open it to type
              autoFocus
              placeholder={placeholder}
              className="oui:w-full oui:shrink-0 oui:border-b oui:border-[var(--color-border)] oui:bg-transparent oui:px-3 oui:py-3 oui:text-sm oui:text-[var(--color-fg-base)] oui:outline-none oui:placeholder:text-[var(--color-fg-subtle)]"
            />
            <Command.List className="oui:max-h-80 oui:min-h-0 oui:overflow-y-auto oui:p-2">
              <Command.Empty className="oui:px-3 oui:py-6 oui:text-center oui:text-sm oui:text-[var(--color-fg-muted)]">
                {t.empty}
              </Command.Empty>
              {[...sections].map(([section, items]) => (
                <Command.Group
                  key={section}
                  heading={t[section]}
                  className="oui:pb-2 oui:[&_[cmdk-group-heading]]:px-3 oui:[&_[cmdk-group-heading]]:py-1.5 oui:[&_[cmdk-group-heading]]:text-xs oui:[&_[cmdk-group-heading]]:text-[var(--color-fg-subtle)]"
                >
                  {items.map((item) => (
                    <Command.Item
                      key={item.id}
                      // Two actions can have the same label.
                      value={item.id}
                      keywords={[item.label, ...(item.keywords ?? [])]}
                      onSelect={() => {
                        // First, so that the action can open it again or another dialog.
                        setOpen(false);
                        item.perform();
                      }}
                      className="oui:flex oui:cursor-pointer oui:items-center oui:gap-2 oui:rounded-md oui:px-3 oui:py-2 oui:text-sm oui:text-[var(--color-fg-base)] oui:aria-selected:bg-[var(--color-bg-muted)] oui:aria-selected:outline-1 oui:aria-selected:-outline-offset-1 oui:aria-selected:outline-[var(--color-accent)]"
                    >
                      {item.icon}
                      {item.label}
                    </Command.Item>
                  ))}
                </Command.Group>
              ))}
            </Command.List>
          </Command>
        </DialogPanel>
      </div>
    </HeadlessDialog>
  );
}
