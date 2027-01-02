import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  type KeyboardCoordinateGetter,
  PointerSensor,
  type UniqueIdentifier,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useMessages } from '@lib/i18n/context';
import { kanbanBoardText } from '@lib/i18n/messages';
import { inlineKeys } from '@lib/keyboard';
import { cn } from '@lib/utils/cn';
import { GripVertical } from 'lucide-react';
import { type KeyboardEventHandler, type ReactNode, useId, useRef } from 'react';

import { columnDroppableId, resolveDropColumn } from './resolveDropColumn';

export interface KanbanCardItem {
  id: string;
  columnId: string;
  content: ReactNode;
}

export interface KanbanColumnItem {
  id: string;
  title: ReactNode;
}

export interface KanbanBoardProps {
  /** Column definitions in display order. */
  columns: KanbanColumnItem[];
  /** Cards, each referencing its column by id. */
  cards: KanbanCardItem[];
  /** Called when a card is dragged to a new column. */
  onMoveCard?: (cardId: string, columnId: string) => void;
  className?: string;
}

export function KanbanBoard({ columns, cards, onMoveCard, className }: KanbanBoardProps) {
  const t = useMessages('kanbanBoard', kanbanBoardText);

  /** To the middle of the next column, with the left and right arrow keys. */
  const coordinateGetter: KeyboardCoordinateGetter = (event, { context }) => {
    const { forward, back } = inlineKeys(event.target as Element);
    const step = { [forward]: 1, [back]: -1 }[event.code];
    const card = context.collisionRect;
    if (!step || !card) return undefined;
    event.preventDefault();
    const from = resolveDropColumn(String(context.over?.id ?? context.active?.id), cards);
    const next = columns[columns.findIndex((column) => column.id === from) + step];
    const rect = next && context.droppableRects.get(columnDroppableId(next.id));
    return (
      rect && {
        x: rect.left + (rect.width - card.width) / 2,
        y: rect.top + (rect.height - card.height) / 2,
      }
    );
  };
  const sensors = useSensors(
    // A click on a link or button in a card must not start a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter }),
  );
  const isPickedUp = useRef(false);
  const say = (text: (column: string) => string, id?: UniqueIdentifier) => {
    const columnId = resolveDropColumn(id === undefined ? undefined : String(id), cards);
    const index = columns.findIndex((column) => column.id === columnId);
    const title = columns[index]?.title;
    if (index < 0) return undefined;
    return text(typeof title === 'string' ? title : t.column(index + 1, columns.length));
  };

  function handleDragEnd(event: DragEndEvent) {
    const cardId = String(event.active.id);
    const overId = event.over?.id === undefined ? undefined : String(event.over.id);
    const columnId = resolveDropColumn(overId, cards);
    if (!columnId) return;
    const current = cards.find((card) => card.id === cardId);
    // Gone when the app removed it in the meantime.
    if (!current || current.columnId === columnId) return;
    onMoveCard?.(cardId, columnId);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
      accessibility={{
        screenReaderInstructions: { draggable: t.instructions },
        announcements: {
          onDragStart: ({ active }) => {
            isPickedUp.current = true;
            return say(t.pickedUp, active.id);
          },
          onDragOver: ({ over }) => {
            // The first one comes at once, for the place it was in, and would cut off the other.
            const isFirst = isPickedUp.current;
            isPickedUp.current = false;
            return isFirst ? undefined : say(t.movedTo, over?.id);
          },
          onDragEnd: ({ over }) => say(t.droppedIn, over?.id),
          onDragCancel: () => t.cancelled,
        },
      }}
    >
      <div
        className={cn(
          'oui:flex oui:gap-4 oui:overflow-x-auto oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-4 oui:print:flex-wrap',
          className,
        )}
      >
        {columns.map((column) => (
          <KanbanColumn
            key={column.id}
            column={column}
            cards={cards.filter((card) => card.columnId === column.id)}
          />
        ))}
      </div>
    </DndContext>
  );
}

function KanbanColumn({ column, cards }: { column: KanbanColumnItem; cards: KanbanCardItem[] }) {
  // Without a registered droppable, dnd-kit only ever reports the cards under
  // the pointer — so a column with no cards in it could not be dropped into at
  // all, and the board's own id prefix never appeared in a drag event.
  const { setNodeRef, isOver } = useDroppable({ id: columnDroppableId(column.id) });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'oui:w-72 oui:shrink-0 oui:rounded-lg oui:bg-[var(--color-bg-muted)] oui:p-3 oui:transition-colors oui:duration-[var(--duration-fast)]',
        isOver && 'oui:bg-[var(--color-bg-subtle)] oui:ring-2 oui:ring-[var(--color-accent)]',
      )}
    >
      <h3 className="oui:mb-3 oui:text-sm oui:font-semibold oui:text-[var(--color-fg-base)]">
        {column.title}
      </h3>
      <SortableContext items={cards.map((card) => card.id)} strategy={verticalListSortingStrategy}>
        {/* Keeps an empty column a large enough drop target to aim at. */}
        <div className="oui:min-h-16 oui:space-y-2">
          {cards.map((card) => (
            <KanbanCard key={card.id} card={card} />
          ))}
        </div>
      </SortableContext>
    </div>
  );
}

function KanbanCard({ card }: { card: KanbanCardItem }) {
  const t = useMessages('kanbanBoard', kanbanBoardText);
  const sortable = useSortable({ id: card.id });
  const id = useId();
  // The mouse can take the whole card. The keyboard has a button, because the card can hold others.
  const { onKeyDown, ...pointerListeners } = sortable.listeners ?? {};
  return (
    <div
      ref={sortable.setNodeRef}
      style={{
        transform: CSS.Transform.toString(sortable.transform),
        transition: sortable.transition,
      }}
      {...pointerListeners}
      className="oui:flex oui:cursor-grab oui:items-start oui:gap-2 oui:rounded-md oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-3 oui:text-sm oui:text-[var(--color-fg-base)] oui:shadow-[var(--shadow-sm)]"
    >
      <button
        type="button"
        ref={sortable.setActivatorNodeRef}
        {...sortable.attributes}
        onKeyDown={onKeyDown as KeyboardEventHandler | undefined}
        id={`${id}-handle`}
        aria-label={t.handle}
        aria-labelledby={`${id}-handle ${id}-card`}
        className="oui:mt-0.5 oui:cursor-grab oui:touch-none oui:rounded oui:text-[var(--color-fg-subtle)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
      >
        <GripVertical className="oui:size-4" aria-hidden />
      </button>
      <div id={`${id}-card`} className="oui:min-w-0 oui:flex-1">
        {card.content}
      </div>
    </div>
  );
}
