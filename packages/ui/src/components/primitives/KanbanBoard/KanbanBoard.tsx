import { closestCenter, DndContext, type DragEndEvent, useDroppable } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { cn } from '@lib/utils/cn';
import { GripVertical } from 'lucide-react';
import { type ReactNode } from 'react';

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
  function handleDragEnd(event: DragEndEvent) {
    const cardId = String(event.active.id);
    const overId = event.over?.id === undefined ? undefined : String(event.over.id);
    const columnId = resolveDropColumn(overId, cards);
    if (!columnId) return;
    const current = cards.find((card) => card.id === cardId);
    if (current?.columnId === columnId) return;
    onMoveCard?.(cardId, columnId);
  }

  return (
    <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <div
        className={cn(
          'oui:flex oui:gap-4 oui:overflow-x-auto oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-4',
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
  const sortable = useSortable({ id: card.id });
  return (
    <div
      ref={sortable.setNodeRef}
      style={{
        transform: CSS.Transform.toString(sortable.transform),
        transition: sortable.transition,
      }}
      {...sortable.attributes}
      {...sortable.listeners}
      className="oui:flex oui:cursor-grab oui:items-start oui:gap-2 oui:rounded-md oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-3 oui:text-sm oui:text-[var(--color-fg-base)] oui:shadow-[var(--shadow-sm)]"
    >
      <GripVertical
        className="oui:mt-0.5 oui:size-4 oui:text-[var(--color-fg-subtle)]"
        aria-hidden
      />
      <div className="oui:min-w-0 oui:flex-1">{card.content}</div>
    </div>
  );
}
