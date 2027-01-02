import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useMessages } from '@lib/i18n/context';
import { sortableListText } from '@lib/i18n/messages';
import { GripVertical } from 'lucide-react';
import { useId, useRef, type ReactNode } from 'react';

export type SortableListProps<T extends { id: string }> = {
  /** Items to render; each must have a stable `id`. */
  items: T[];
  /** Called with the reordered array after a drag completes. */
  onChange: (items: T[]) => void;
  /** Renders a single item. */
  renderItem: (item: T) => ReactNode;
};

function SortableRow<T extends { id: string }>({
  item,
  renderItem,
}: {
  item: T;
  renderItem: (item: T) => ReactNode;
}) {
  const t = useMessages('sortableList', sortableListText);
  const sortable = useSortable({ id: item.id });
  const id = useId();
  return (
    <div
      ref={sortable.setNodeRef}
      style={{
        transform: CSS.Transform.toString(sortable.transform),
        transition: sortable.transition,
      }}
      className="oui:flex oui:items-center oui:gap-2 oui:rounded-[var(--radius-md)] oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-2"
    >
      <button
        type="button"
        ref={sortable.setActivatorNodeRef}
        {...sortable.attributes}
        {...sortable.listeners}
        id={`${id}-handle`}
        aria-label={t.handle}
        aria-labelledby={`${id}-handle ${id}-item`}
        className="oui:cursor-grab oui:touch-none oui:text-[var(--color-fg-subtle)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
      >
        <GripVertical className="oui:size-4" />
      </button>
      <div id={`${id}-item`} className="oui:min-w-0 oui:flex-1">
        {renderItem(item)}
      </div>
    </div>
  );
}

export function SortableList<T extends { id: string }>({
  items,
  onChange,
  renderItem,
}: SortableListProps<T>) {
  const t = useMessages('sortableList', sortableListText);
  const sensors = useSensors(
    useSensor(PointerSensor),
    // Without these coordinates, each arrow key moves an item by 25 pixels.
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const isPickedUp = useRef(false);
  const say = (text: (position: number, total: number) => string, id?: UniqueIdentifier) => {
    const index = items.findIndex((item) => item.id === id);
    return index < 0 ? undefined : text(index + 1, items.length);
  };
  const end = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex((item) => item.id === active.id);
    const newIndex = items.findIndex((item) => item.id === over.id);
    // The app removed one of them in the meantime.
    if (oldIndex < 0 || newIndex < 0) return;
    onChange(arrayMove(items, oldIndex, newIndex));
  };
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={end}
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
          onDragEnd: ({ over }) => say(t.droppedAt, over?.id),
          onDragCancel: () => t.cancelled,
        },
      }}
    >
      <SortableContext items={items.map((item) => item.id)} strategy={verticalListSortingStrategy}>
        <div className="oui:space-y-2">
          {items.map((item) => (
            <SortableRow key={item.id} item={item} renderItem={renderItem} />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
