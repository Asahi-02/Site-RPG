import { useDroppable } from '@dnd-kit/core';
import {
  RARITY_META,
  SLOT_DEFS,
  SLOT_ORDER,
  formatItemBonus,
} from '../../data/items';
import type { InventoryItem, SlotKey } from '../../types/rpg';
import { ItemIcon } from '../icons/ItemIcon';

interface EquipmentGridProps {
  equipped: Record<SlotKey, InventoryItem | null>;
  selectedSlot: SlotKey | null;
  lastEquippedSlot: SlotKey | null;
  draggingItem: InventoryItem | null;
  onSelectSlot: (slot: SlotKey) => void;
}

function EquipmentSlotCard({
  slot,
  item,
  isSelected,
  isJustEquipped,
  draggingItem,
  onSelect,
}: {
  slot: SlotKey;
  item: InventoryItem | null;
  isSelected: boolean;
  isJustEquipped: boolean;
  draggingItem: InventoryItem | null;
  onSelect: () => void;
}) {
  const def = SLOT_DEFS[slot];
  const isCompatible = draggingItem ? draggingItem.slot === slot : false;
  const { setNodeRef, isOver } = useDroppable({
    id: `slot-${slot}`,
    data: { slot },
  });

  const rarityStyle = item ? RARITY_META[item.rarity] : null;
  const dragRing = draggingItem
    ? isCompatible
      ? isOver
        ? 'ring-2 ring-emerald-400 border-emerald-400 bg-emerald-950/35'
        : 'ring-1 ring-emerald-500/70 border-emerald-500/70'
      : 'opacity-50 border-rose-500/40'
    : '';

  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={onSelect}
      className={`group relative flex min-h-[70px] min-w-0 cursor-pointer items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition-all hover:-translate-y-0.5 ${
        item
          ? `${rarityStyle?.border || 'border-[var(--border-brass-bright)]'} bg-gradient-to-br from-[var(--bg-scroll-card)] to-[var(--bg-inset)] shadow-sm`
          : 'border-dashed border-[var(--border-brass)] bg-[var(--bg-scroll)]/70'
      } ${isSelected ? 'ring-2 ring-[#f4cb6b]/75' : ''} ${isJustEquipped ? 'animate-loot' : ''} ${dragRing}`}
    >
      <ItemIcon
        iconKey={item ? item.icon : def.ghostIcon}
        tone={def.tone}
        dimmed={!item}
        imageUrl={item?.imageUrl}
        alt={item?.name || def.label}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-center justify-between gap-1">
          <span className="font-heading text-[9px] font-bold tracking-wider uppercase text-[var(--border-brass-bright)]">
            {def.shortLabel}
          </span>
          {item && (
            <span className="font-heading shrink-0 rounded bg-gradient-to-b from-[#e7c06a] to-[#b8882e] px-1.5 py-px text-[9px] font-bold text-[#1c1206]">
              {formatItemBonus(item)}
            </span>
          )}
        </div>
        <span
          className={`line-clamp-2 leading-tight ${
            item
              ? 'font-heading text-[11px] font-bold text-[var(--text-ink)]'
              : 'text-xs italic text-[var(--text-faint)]'
          }`}
          title={item?.name || 'Espaço vazio'}
        >
          {item ? item.name : 'Espaço vazio'}
        </span>
        {item?.enchantment && (
          <span className="font-heading truncate text-[8.5px] text-amber-300">
            ✦ {item.enchantment.label} ({item.enchantment.turnsRemaining}t)
          </span>
        )}
      </div>
    </button>
  );
}

export function EquipmentGrid({
  equipped,
  selectedSlot,
  lastEquippedSlot,
  draggingItem,
  onSelectSlot,
}: EquipmentGridProps) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {SLOT_ORDER.map((slot) => (
        <EquipmentSlotCard
          key={slot}
          slot={slot}
          item={equipped[slot]}
          isSelected={selectedSlot === slot}
          isJustEquipped={lastEquippedSlot === slot}
          draggingItem={draggingItem}
          onSelect={() => onSelectSlot(slot)}
        />
      ))}
    </div>
  );
}
