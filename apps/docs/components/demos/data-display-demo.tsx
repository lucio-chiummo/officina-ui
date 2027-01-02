'use client';

import {
  ActivityFeed,
  AvatarStack,
  Button,
  Card,
  Carousel,
  Chat,
  CodeBlock,
  Collapsible,
  CopyField,
  CountdownTimer,
  DescriptionList,
  DiffViewer,
  InfiniteScroll,
  Input,
  JSONViewer,
  Kbd,
  KanbanBoard,
  List,
  ListDivider,
  ListItem,
  ListItemButton,
  ListItemContent,
  ListItemDecorator,
  ListSubheader,
  Markdown,
  MetadataList,
  Modal,
  OrgChart,
  PropertyList,
  Shortcut,
  SortableList,
  StatCard,
  Timeline,
  TransferList,
  TreeList,
  VirtualList,
} from '@officina/ui';
import { Scheduler } from '@officina/scheduler';
import { Home, KeyRound, Mail, Settings } from 'lucide-react';
import { type ComponentProps, useEffect, useState } from 'react';

export function ListDemo() {
  return (
    <List variant="outlined">
      <ListSubheader>Navigation</ListSubheader>
      <ListItem>
        <ListItemButton selected>
          <ListItemDecorator>
            <Home className="size-4" />
          </ListItemDecorator>
          <ListItemContent title="Dashboard" description="Overview and KPIs" />
        </ListItemButton>
      </ListItem>
      <ListDivider />
      <ListItem>
        <ListItemButton>
          <ListItemDecorator>
            <Settings className="size-4" />
          </ListItemDecorator>
          <ListItemContent title="Settings" description="Workspace controls" />
        </ListItemButton>
      </ListItem>
    </List>
  );
}

export function DescriptionListDemo() {
  return (
    <DescriptionList
      items={[
        { term: 'Plan', detail: 'Pro' },
        { term: 'Seats', detail: '24 / 50' },
        { term: 'Renewal', detail: 'May 11, 2026' },
      ]}
    />
  );
}

export function StatCardDemo() {
  return (
    <div className="grid w-full gap-3 sm:grid-cols-3">
      <StatCard
        label="MRR"
        value="$24.8k"
        delta={12.4}
        deltaLabel="vs last month"
        sparkline={[12, 18, 14, 22, 28, 34, 42]}
      />
      <StatCard label="Active users" value="1,284" delta={4.1} deltaLabel="vs last week" />
      <StatCard label="Churn" value="2.3%" delta={-0.8} deltaLabel="vs last month" />
    </div>
  );
}

export function PropertyListDemo() {
  return (
    <PropertyList
      items={[
        { label: 'Workspace', value: 'Acme Operations' },
        { label: 'Plan', value: 'Growth' },
        { label: 'Owner', value: 'ada@acme.test' },
      ]}
    />
  );
}

export function MetadataListDemo() {
  return (
    <MetadataList
      columns={1}
      items={[
        { label: 'Workspace ID', value: 'ws_8f21', icon: <KeyRound />, copyValue: 'ws_8f21' },
        { label: 'Created', value: 'May 11, 2026', icon: <Settings /> },
        { label: 'Primary contact', value: 'ada@acme.test', icon: <Mail /> },
      ]}
    />
  );
}

export function AvatarStackDemo() {
  return (
    <AvatarStack
      max={3}
      avatars={[
        { name: 'Ada Lovelace' },
        { name: 'Alan Turing' },
        { name: 'Grace Hopper' },
        { name: 'Katherine Johnson' },
        { name: 'Edsger Dijkstra' },
      ]}
    />
  );
}

export function CardDemo() {
  return (
    <div className="grid w-full gap-3 sm:grid-cols-2">
      <Card>
        <div className="space-y-1">
          <p className="text-fd-foreground text-sm font-semibold">Revenue</p>
          <p className="text-fd-foreground text-2xl font-semibold tracking-tight">$24.8k</p>
          <p className="text-fd-muted-foreground text-xs">Card surface primitive.</p>
        </div>
      </Card>
      <Card>
        <div className="space-y-1">
          <p className="text-fd-foreground text-sm font-semibold">Active users</p>
          <p className="text-fd-foreground text-2xl font-semibold tracking-tight">1,284</p>
          <p className="text-fd-muted-foreground text-xs">Compose any content inside.</p>
        </div>
      </Card>
    </div>
  );
}

export function JSONViewerDemo() {
  return <JSONViewer value={{ plan: 'commercial', ready: false, primitives: 116 }} />;
}

export function ActivityFeedDemo() {
  return (
    <ActivityFeed
      items={[
        {
          id: '1',
          actor: 'Lucio',
          action: 'added primitive demos',
          timestamp: 'Now',
          target: 'Primitive Lab',
        },
      ]}
    />
  );
}

export function MarkdownDemo() {
  return <Markdown>{'**Markdown** supports tables, links, and safe formatted content.'}</Markdown>;
}

export function TimelineDemo() {
  return (
    <Timeline
      items={[
        { id: 'planned', title: 'Planned', description: 'Primitive plan created' },
        { id: 'built', title: 'Built', description: 'Primitive lab route added' },
      ]}
    />
  );
}

export function KanbanBoardDemo() {
  const [cards, setCards] = useState([
    { id: 'task-1', columnId: 'todo', content: 'Polish primitive lab' },
    { id: 'task-2', columnId: 'done', content: 'Ship v3 primitives' },
  ]);
  return (
    <KanbanBoard
      columns={[
        { id: 'todo', title: 'Todo' },
        { id: 'done', title: 'Done' },
      ]}
      cards={cards}
      onMoveCard={(cardId, columnId) =>
        setCards((prev) => prev.map((c) => (c.id === cardId ? { ...c, columnId } : c)))
      }
    />
  );
}

export function SortableListDemo() {
  const [items, setItems] = useState([
    { id: 'one', label: 'Inbox' },
    { id: 'two', label: 'Review' },
    { id: 'three', label: 'Ship' },
  ]);
  return <SortableList items={items} onChange={setItems} renderItem={(item) => item.label} />;
}

export function TransferListDemo() {
  const [value, setValue] = useState<string[]>(['read']);
  return (
    <TransferList
      items={[
        { value: 'read', label: 'Read' },
        { value: 'write', label: 'Write' },
        { value: 'delete', label: 'Delete' },
      ]}
      value={value}
      onChange={setValue}
    />
  );
}

export function InfiniteScrollDemo() {
  const [count, setCount] = useState(10);
  const [isLoading, setIsLoading] = useState(false);
  useEffect(() => {
    if (!isLoading) return;
    const timer = setTimeout(() => {
      setCount((current) => current + 10);
      setIsLoading(false);
    }, 600);
    return () => clearTimeout(timer);
  }, [isLoading]);
  return (
    <div tabIndex={0} role="region" aria-label="Feed" className="h-64 w-full overflow-y-auto p-1">
      <InfiniteScroll
        hasMore={count < 40}
        isLoading={isLoading}
        onLoadMore={() => setIsLoading(true)}
        end="No more items"
      >
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className="border-fd-border rounded-md border p-3 text-sm">
            Feed item {index + 1}
          </div>
        ))}
      </InfiniteScroll>
    </div>
  );
}

export function VirtualListDemo() {
  return (
    <VirtualList
      className="w-full"
      items={Array.from({ length: 100 }, (_, i) => `Virtual row ${i + 1}`)}
      height={180}
      renderItem={(item) => (
        <div className="border-fd-border border-b px-3 py-2 text-sm">{item}</div>
      )}
    />
  );
}

export function CarouselDemo() {
  return (
    <Carousel className="w-full">
      {[
        <div
          key="one"
          className="bg-fd-primary/15 grid h-32 place-items-center rounded-lg text-sm font-semibold"
        >
          Slide one
        </div>,
        <div
          key="two"
          className="bg-fd-primary/15 grid h-32 place-items-center rounded-lg text-sm font-semibold"
        >
          Slide two
        </div>,
      ]}
    </Carousel>
  );
}

export function ChatDemo() {
  const [messages, setMessages] = useState<ComponentProps<typeof Chat>['messages']>([
    {
      id: 'welcome',
      content: 'This is a real interactive Chat primitive.',
      sender: 'other',
      senderName: 'Officina Bot',
      timestamp: new Date(),
    },
  ]);
  return (
    <Chat
      messages={messages}
      onSend={(content) =>
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            content,
            sender: 'user',
            senderName: 'You',
            timestamp: new Date(),
            status: 'sent',
          },
        ])
      }
    />
  );
}

export function CountdownTimerDemo() {
  return (
    <div className="flex flex-wrap gap-6">
      <CountdownTimer target={new Date(Date.now() + 86_400_000)} />
      <CountdownTimer target={new Date(Date.now() + 3_600_000)} doneLabel="Starting now" />
    </div>
  );
}

export function DiffViewerDemo() {
  return <DiffViewer oldValue={'status: draft\nprice: 99'} newValue={'status: live\nprice: 129'} />;
}

export function CodeBlockDemo() {
  return (
    <CodeBlock code={'<Button variant="secondary">Save</Button>'} language="tsx" showLineNumbers />
  );
}

export function CollapsibleDemo() {
  return (
    <div className="grid w-full gap-2">
      <Collapsible title="Usage notes">
        Use controlled props for inputs and compose layout primitives freely.
      </Collapsible>
      <Collapsible title="Accessibility" defaultOpen>
        Disclosure state and focus management come from Headless UI.
      </Collapsible>
    </div>
  );
}

type DemoEvent = ComponentProps<typeof Scheduler>['events'][number];

/** The value of a `datetime-local` input, in local time. */
function inputTime(date: Date | undefined) {
  if (!date) return '';
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function SchedulerDemo() {
  const at = (hour: number) => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour);
  };
  const [events, setEvents] = useState<DemoEvent[]>(() =>
    ['Design review', 'Interview', 'Planning', 'Demo', 'Retrospective', 'Handover'].map(
      (title, index) => ({
        id: `evt-${index}`,
        title,
        start: at(9 + index),
        end: at(10 + index),
      }),
    ),
  );
  const [draft, setDraft] = useState<DemoEvent | null>(null);

  function save(form: FormData) {
    if (!draft) return;
    const start = new Date(String(form.get('start')));
    const end = new Date(String(form.get('end')));
    const saved = { ...draft, title: String(form.get('title')), start, end };
    setEvents((prev) => [...prev.filter((event) => event.id !== draft.id), saved]);
    setDraft(null);
  }

  return (
    <div className="grid w-full gap-3">
      <Button
        variant="secondary"
        className="justify-self-start"
        onClick={() =>
          setDraft({ id: `evt-${Date.now()}`, title: 'New event', start: at(9), end: at(10) })
        }
      >
        New event
      </Button>
      <Scheduler
        events={events}
        onEventsChange={setEvents}
        defaultView="week"
        minHeight={600}
        onEventClick={setDraft}
        onSlotSelect={({ start, end }) =>
          setDraft({ id: `evt-${Date.now()}`, title: 'New event', start, end })
        }
      />
      <Modal open={draft !== null} onClose={() => setDraft(null)} title="Event">
        {draft && (
          <form
            className="grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              save(new FormData(event.currentTarget));
            }}
          >
            <label className="grid gap-1 text-sm">
              Title
              <Input name="title" required defaultValue={String(draft.title)} />
            </label>
            <label className="grid gap-1 text-sm">
              Starts
              <Input
                name="start"
                type="datetime-local"
                required
                defaultValue={inputTime(draft.start)}
              />
            </label>
            <label className="grid gap-1 text-sm">
              Ends
              <Input
                name="end"
                type="datetime-local"
                required
                defaultValue={inputTime(draft.end)}
              />
            </label>
            <Button type="submit" className="justify-self-end">
              Save
            </Button>
          </form>
        )}
      </Modal>
    </div>
  );
}

export function KbdDemo() {
  return (
    <div className="text-fd-muted-foreground flex items-center gap-2 text-sm">
      Open command menu with <Kbd>Cmd</Kbd> <Kbd>K</Kbd>
    </div>
  );
}

export function ShortcutDemo() {
  return (
    <div className="text-fd-muted-foreground flex flex-col gap-2 text-sm">
      <span className="flex items-center gap-2">
        Command menu <Shortcut keys="mod+k" />
      </span>
      <span className="flex items-center gap-2">
        Save <Shortcut keys="mod+s" />
      </span>
      <span className="flex items-center gap-2">
        Submit <Shortcut keys="shift+enter" withPlus />
      </span>
    </div>
  );
}

export function OrgChartDemo() {
  return (
    <OrgChart
      node={{
        id: 'ceo',
        label: 'Owner',
        description: 'Workspace',
        children: [
          { id: 'ops', label: 'Ops', description: 'Admin' },
          { id: 'sales', label: 'Sales', description: 'Member' },
        ],
      }}
    />
  );
}

export function TreeListDemo() {
  return (
    <TreeList
      defaultExpandAll
      columns={[
        { key: 'name', header: 'Name' },
        { key: 'owner', header: 'Owner' },
        { key: 'size', header: 'Size', align: 'right' },
      ]}
      rows={[
        {
          id: 'src',
          name: 'src',
          owner: 'platform',
          size: '—',
          children: [
            { id: 'components', name: 'components', owner: 'design', size: '1.2 MB' },
            { id: 'lib', name: 'lib', owner: 'platform', size: '420 KB' },
          ],
        },
        { id: 'package', name: 'package.json', owner: 'platform', size: '4 KB' },
      ]}
    />
  );
}

export function CopyFieldDemo() {
  return (
    <div className="grid w-full gap-3">
      <CopyField label="API key" value="sk_live_8f21c0de4b71" />
      <CopyField
        label="Webhook URL"
        value="https://api.officina.dev/hooks/8f21"
        truncate
        monospace
      />
    </div>
  );
}
