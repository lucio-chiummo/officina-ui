'use client';

import {
  Accordion,
  AppBar,
  AppBarSection,
  AppBarTitle,
  Badge,
  BottomNavigation,
  Button,
  CommandPalette,
  Dropdown,
  Kbd,
  Megamenu,
  Menu,
  NavigationMenu,
  OnboardingTour,
  Pagination,
  ScrollSpy,
  Stepper,
  TreeView,
  Wizard,
  registerCommands,
  useCommandStore,
} from '@officina/ui';
import { Bell, Home, Mail, Plus, Settings } from 'lucide-react';
import { useEffect, useState } from 'react';

export function AccordionDemo() {
  return (
    <Accordion
      items={[
        {
          id: 'tokens',
          title: 'Token-aware styling',
          content: 'Panels use shared color, border, radius, and focus tokens.',
        },
        {
          id: 'keyboard',
          title: 'Keyboard friendly',
          content: 'Disclosure behavior comes from Headless UI.',
        },
      ]}
    />
  );
}

export function NavigationMenuDemo() {
  return (
    <NavigationMenu
      items={[
        { label: 'Dashboard', href: '/docs' },
        {
          label: 'Products',
          content: (
            <div className="grid gap-2 text-sm">
              <a className="hover:bg-fd-muted rounded-md p-2" href="/docs/components">
                Catalog
              </a>
              <a className="hover:bg-fd-muted rounded-md p-2" href="/docs/installation">
                New product
              </a>
            </div>
          ),
        },
      ]}
    />
  );
}

export function MenuDemo() {
  return (
    <Menu
      sections={[
        {
          heading: 'Workspace',
          items: [
            { label: 'Settings', icon: <Settings className="size-4" /> },
            { label: 'Invite member', icon: <Plus className="size-4" /> },
          ],
        },
      ]}
    >
      <Button variant="secondary">Open menu</Button>
    </Menu>
  );
}

export function MegamenuDemo() {
  return (
    <Megamenu
      trigger="Products"
      columns={[
        {
          heading: 'Commerce',
          items: [
            { label: 'Catalog', description: 'Products and variants', href: '/docs/components' },
            { label: 'Orders', description: 'Fulfillment workflow', href: '/docs/installation' },
          ],
        },
      ]}
    />
  );
}

export function DropdownDemo() {
  return (
    <Dropdown
      trigger={<Button variant="secondary">Actions</Button>}
      sections={[
        {
          heading: 'Content',
          items: [
            { label: 'Duplicate', onClick: () => {} },
            { label: 'Archive', onClick: () => {} },
          ],
        },
      ]}
    />
  );
}

export function BottomNavigationDemo() {
  const [value, setValue] = useState('home');
  return (
    <BottomNavigation
      value={value}
      onChange={setValue}
      items={[
        { value: 'home', label: 'Home', icon: <Home className="size-4" /> },
        { value: 'mail', label: 'Inbox', icon: <Mail className="size-4" /> },
        { value: 'alerts', label: 'Alerts', icon: <Bell className="size-4" /> },
      ]}
    />
  );
}

export function AppBarDemo() {
  return (
    <AppBar tone="subtle" className="w-full rounded-lg">
      <AppBarTitle>Officina workspace</AppBarTitle>
      <AppBarSection>
        <Badge tone="success">Live</Badge>
        <Button size="xs" variant="secondary">
          Action
        </Button>
      </AppBarSection>
    </AppBar>
  );
}

export function PaginationDemo() {
  const [page, setPage] = useState(2);
  const [wide, setWide] = useState(7);
  return (
    <div className="flex flex-col gap-3">
      <Pagination page={page} totalPages={5} onPageChange={setPage} />
      <Pagination page={wide} totalPages={20} onPageChange={setWide} />
    </div>
  );
}

export function StepperDemo() {
  const [step, setStep] = useState(1);
  return (
    <Stepper
      steps={[
        { id: 'setup', label: 'Setup', description: 'Project created' },
        { id: 'brand', label: 'Brand', description: 'Tokens selected' },
        { id: 'ship', label: 'Ship', description: 'Ready for QA' },
      ]}
      current={step}
      onStepClick={setStep}
    />
  );
}

export function WizardDemo() {
  const [isDone, setIsDone] = useState(false);
  if (isDone) {
    return (
      <div className="flex items-center gap-3 text-sm">
        <p role="status">Workspace created.</p>
        <Button size="sm" variant="secondary" onClick={() => setIsDone(false)}>
          Start again
        </Button>
      </div>
    );
  }
  return (
    <Wizard
      steps={[
        {
          id: 'account',
          label: 'Account',
          content: <p className="text-fd-muted-foreground text-sm">Create workspace.</p>,
        },
        {
          id: 'theme',
          label: 'Theme',
          content: <p className="text-fd-muted-foreground text-sm">Pick tokens.</p>,
        },
      ]}
      onComplete={() => setIsDone(true)}
    />
  );
}

export function OnboardingTourDemo() {
  const [run, setRun] = useState(false);
  return (
    <div className="flex w-full gap-2">
      <Button onClick={() => setRun(true)}>Show me around</Button>
      <Button id="tour-demo-export" variant="secondary">
        Export
      </Button>
      <OnboardingTour
        run={run}
        onClose={() => setRun(false)}
        steps={[
          {
            element: '#tour-demo-export',
            popover: { title: 'Export', description: 'Download your data here.' },
          },
          { popover: { title: 'All set', description: 'You can start this tour again.' } },
        ]}
      />
    </div>
  );
}

export function CommandPaletteDemo() {
  useEffect(
    () =>
      registerCommands([
        { id: 'invoices', label: 'Go to invoices', section: 'navigation', perform: () => {} },
        { id: 'team', label: 'Go to team', section: 'navigation', perform: () => {} },
        {
          id: 'new-invoice',
          label: 'Create invoice',
          section: 'actions',
          keywords: ['new', 'bill'],
          perform: () => {},
        },
      ]),
    [],
  );
  return (
    <div className="space-y-2">
      {/* Cmd/Ctrl+K also opens the docs' own search here, so the button opens the palette directly. */}
      <Button onClick={() => useCommandStore.getState().setOpen(true)}>Open command palette</Button>
      <CommandPalette />
    </div>
  );
}

export function ScrollSpyDemo() {
  const items = [
    { id: 'scrollspy-atoms', label: 'Primitive Basics' },
    { id: 'scrollspy-forms', label: 'Form Inputs' },
    { id: 'scrollspy-overlays', label: 'Overlays' },
    { id: 'scrollspy-charts', label: 'Charts' },
  ];
  return (
    <div className="grid w-full grid-cols-[140px_1fr] gap-4">
      <ScrollSpy items={items} containerId="scrollspy-demo-viewport" />
      <div
        id="scrollspy-demo-viewport"
        tabIndex={0}
        role="region"
        aria-label="Sections"
        className="border-fd-border text-fd-muted-foreground h-40 space-y-16 overflow-y-auto rounded-md border p-3 text-sm"
      >
        <p id="scrollspy-atoms">Primitive Basics — buttons, inputs, badges.</p>
        <p id="scrollspy-forms">Form Inputs — selects, checkboxes, switches.</p>
        <p id="scrollspy-overlays">Overlays — dialogs, popovers, tooltips.</p>
        <p id="scrollspy-charts">Charts — bar, line, and pie visualizations.</p>
      </div>
    </div>
  );
}

export function TreeViewDemo() {
  return (
    <TreeView
      aria-label="Components"
      defaultExpandedIds={['forms', 'overlays']}
      nodes={[
        {
          id: 'forms',
          label: 'Forms',
          children: [
            { id: 'combobox', label: 'Combobox' },
            { id: 'select', label: 'Select' },
            { id: 'switch', label: 'Switch' },
          ],
        },
        {
          id: 'overlays',
          label: 'Overlays',
          children: [
            { id: 'dialog', label: 'Dialog' },
            { id: 'popover', label: 'Popover' },
          ],
        },
        { id: 'charts', label: 'Charts' },
      ]}
    />
  );
}
