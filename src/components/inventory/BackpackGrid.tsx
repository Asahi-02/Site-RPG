import { useDraggable } from '@dnd-kit/core';
import { MAX_BAG_SLOTS, RARITY_META, formatItemBonus } from '../../data/items';
import type { InventoryItem } from '../../types/rpg';
import { ItemIcon } from '../icons/ItemIcon';

interface BackpackGridProps {
  backpack: InventoryItem[];
  selectedItemId: string | null;
  lastAddedItemId: string | null;
  bagCapacity?: number;
  onSelectItem: (itemId: string) => void;
}

function DraggableBagCard({
  item,
  isSelected,
  isNew,
  onSelect,
}: {
  item: InventoryItem;
  isSelected: boolean;
  isNew: boolean;
  onSelect: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `bag-${item.id}`,
    data: { item },
  });
  const rarity = RARITY_META[item.rarity];
  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 40 }
    : undefined;

  return (
    <button
      ref={setNodeRef}
      type="button"
      style={style}
      onClick={onSelect}
      {...listeners}
      {...attributes}
      className={`relative flex min-h-[82px] min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border bg-gradient-to-b from-[var(--bg-scroll-card)] to-[var(--bg-inset)] px-1.5 py-2 text-center transition-all hover:-translate-y-0.5 hover:border-[var(--border-brass-bright)] ${rarity.border} ${
        isSelected ? 'ring-2 ring-[#f4cb6b]/70' : ''
      } ${isNew ? 'animate-loot' : ''} ${isDragging ? 'opacity-80 shadow-2xl' : ''}`}
    >
      {isNew && (
        <span className="font-heading absolute top-1 left-1 rounded bg-[var(--gold-primary)] px-1 text-[8px] font-bold text-[var(--gold-ink)]">
          NOVO
        </span>
      )}
      {item.quantity > 1 && (
        <span className="font-heading absolute top-1 right-1 rounded bg-black/75 px-1 text-[9px] font-bold text-[var(--border-brass-bright)]">
          x{item.quantity}
        </span>
      )}
      <ItemIcon iconKey={item.icon} tone="bag" size="sm" imageUrl={item.imageUrl} alt={item.name} />
      <span
        className="font-heading line-clamp-2 text-[10px] font-bold leading-tight text-[var(--text-ink)]"
        title={item.name}
      >
        {item.name}
      </span>
      <span className="font-heading text-[9px] font-bold text-[var(--border-brass-bright)]">
        {formatItemBonus(item)}
      </span>
    </button>
  );
}

export function BackpackGrid({
  backpack,
  selectedItemId,
  lastAddedItemId,
  bagCapacity = MAX_BAG_SLOTS,
  onSelectItem,
}: BackpackGridProps) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {Array.from({ length: bagCapacity }).map((_, idx) => {
        const item = backpack[idx];
        if (!item) {
          return (
            <div
              key={`empty-${idx}`}
              className="flex min-h-[82px] items-center justify-center rounded-lg border border-dashed border-[var(--border-faint)] bg-black/10 opacity-45"
            >
              <span className="font-heading text-[10px] uppercase text-[var(--text-faint)]">
                Vazio
              </span>
            </div>
          );
        }
        return (
          <DraggableBagCard
            key={item.id}
            item={item}
            isSelected={selectedItemId === item.id}
            isNew={lastAddedItemId === item.id}
            onSelect={() => onSelectItem(item.id)}
          />
        );
      })}
    </div>
  );
}
