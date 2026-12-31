import { useEffect, useState } from 'react';
import {
  RARITY_META,
  SLOT_DEFS,
  formatItemBonus,
  getItemEffectiveAc,
  getItemEffectiveAtk,
  getSellValueGold,
} from '../../data/items';
import type { InventoryItem, SlotKey } from '../../types/rpg';
import { ItemIcon } from '../icons/ItemIcon';

export type InspectorSelection =
  | { type: 'slot'; slot: SlotKey }
  | { type: 'bag'; itemId: string }
  | null;

interface ItemInspectorProps {
  selection: InspectorSelection;
  equipped: Record<SlotKey, InventoryItem | null>;
  backpack: InventoryItem[];
  onClose: () => void;
  onUnequip: (slot: SlotKey) => void;
  onEquipFromBag: (bagItemId: string, slot: SlotKey) => void;
  onConsumeItem: (bagItemId: string) => void;
  onDropItem: (bagItemId: string) => void;
  onUseInScene: (itemName: string) => void;
  onSharpenItem: (itemId: string, isEquipped: boolean, slot?: SlotKey) => void;
  onEditForgedItem: (
    itemId: string,
    isEquipped: boolean,
    name: string,
    desc: string,
    slot?: SlotKey,
  ) => void;
}

export function ItemInspector({
  selection,
  equipped,
  backpack,
  onClose,
  onUnequip,
  onEquipFromBag,
  onConsumeItem,
  onDropItem,
  onUseInScene,
  onSharpenItem,
  onEditForgedItem,
}: ItemInspectorProps) {
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');

  useEffect(() => {
    setEditing(false);
  }, [selection]);

  if (!selection) return null;

  if (selection.type === 'slot') {
    const slot = selection.slot;
    const def = SLOT_DEFS[slot];
    const current = equipped[slot];
    const candidates = backpack.filter((item) => item.slot === slot);

    if (current) {
      const rarity = RARITY_META[current.rarity];
      return (
        <div className="flex flex-col gap-2 rounded-lg border border-[var(--border-brass-bright)] bg-[var(--bg-scroll-card)] p-3 shadow-lg animate-fade-slide">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <ItemIcon iconKey={current.icon} tone={def.tone} size="sm" imageUrl={current.imageUrl} />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-heading text-[10px] tracking-wider uppercase text-[var(--border-brass-bright)]">
                    {def.label}
                  </span>
                  <span className={`rounded px-1.5 py-px text-[9px] font-bold ${rarity.badgeBg} ${rarity.badgeText}`}>
                    {rarity.label}
                  </span>
                </div>
                <strong className="font-heading block truncate text-xs font-bold text-[var(--text-ink)]">
                  {current.name} ({formatItemBonus(current)})
                </strong>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar inspetor"
              className="cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-0.5 text-xs text-[var(--border-brass-bright)]"
            >
              ×
            </button>
          </div>

          {!editing ? (
            <>
              <p className="text-xs italic text-[var(--text-sub)]">{current.desc}</p>
              <div className="flex flex-wrap gap-2 text-[10px] text-[var(--text-faint)]">
                {current.damageDice && <span>Dano: 1{current.damageDice}</span>}
                {current.durability !== undefined && (
                  <span>
                    Durabilidade: {current.durability}/{current.maxDurability ?? 100}
                  </span>
                )}
                <span>Valor: {current.value} PO</span>
                {current.enchantment && (
                  <span className="text-amber-300">
                    ✦ {current.enchantment.label} ({current.enchantment.turnsRemaining}t)
                  </span>
                )}
              </div>
            </>
          ) : (
            <form
              className="flex flex-col gap-1.5"
              onSubmit={(e) => {
                e.preventDefault();
                onEditForgedItem(current.id, true, editName, editDesc, slot);
                setEditing(false);
              }}
            >
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-xs text-[var(--text-ink)]"
              />
              <textarea
                rows={2}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-xs text-[var(--text-ink)]"
              />
              <div className="flex gap-1.5">
                <button
                  type="submit"
                  className="font-heading cursor-pointer rounded bg-[var(--gold-primary)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--gold-ink)]"
                >
                  Salvar
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="font-heading cursor-pointer rounded border border-[var(--border-brass)] px-2.5 py-1 text-[10px] uppercase text-[var(--text-sub)]"
                >
                  Cancelar
                </button>
              </div>
            </form>
          )}

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                onUnequip(slot);
                onClose();
              }}
              className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-3 py-1.5 text-[11px] font-bold uppercase text-[var(--gold-ink)] hover:bg-[var(--gold-hover)]"
            >
              Guardar na Mochila
            </button>
            <button
              type="button"
              onClick={() => onSharpenItem(current.id, true, slot)}
              className="font-heading cursor-pointer rounded border border-amber-400/70 bg-[var(--bg-inset)] px-2.5 py-1 text-[10px] font-bold uppercase text-amber-200 hover:border-amber-300"
            >
              Afiar / Encantar
            </button>
            <button
              type="button"
              onClick={() => onUseInScene(current.name)}
              className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--border-brass-bright)]"
            >
              Usar na Ação
            </button>
            {current.customForged && !editing && (
              <button
                type="button"
                onClick={() => {
                  setEditName(current.name);
                  setEditDesc(current.desc);
                  setEditing(true);
                }}
                className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--text-sub)]"
              >
                Renomear
              </button>
            )}
            {candidates.map((cand) => (
              <button
                key={cand.id}
                type="button"
                onClick={() => onEquipFromBag(cand.id, slot)}
                className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--text-ink)] hover:border-[var(--border-brass-bright)]"
              >
                Trocar por {cand.name}
              </button>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-2 rounded-lg border border-[var(--border-brass-bright)] bg-[var(--bg-scroll-card)] p-3 shadow-lg animate-fade-slide">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <ItemIcon iconKey={def.ghostIcon} tone={def.tone} dimmed size="sm" />
            <div className="min-w-0">
              <span className="font-heading block text-[10px] tracking-wider uppercase text-[var(--border-brass-bright)]">
                Espaço Vazio
              </span>
              <strong className="font-heading block truncate text-xs font-bold text-[var(--text-ink)]">
                {def.label}
              </strong>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar inspetor"
            className="cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-0.5 text-xs text-[var(--border-brass-bright)]"
          >
            ×
          </button>
        </div>
        <p className="text-xs italic text-[var(--text-sub)]">
          {candidates.length > 0
            ? 'Escolha um item compatível da Mochila para equipar:'
            : 'Nenhum item compatível na Mochila. Abra "+ Arsenal Básico" abaixo.'}
        </p>
        {candidates.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {candidates.map((cand) => (
              <button
                key={cand.id}
                type="button"
                onClick={() => onEquipFromBag(cand.id, slot)}
                className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-3 py-1.5 text-[11px] font-bold uppercase text-[var(--gold-ink)] hover:bg-[var(--gold-hover)]"
              >
                Equipar {cand.name}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Bag item selected
  const bagItem = backpack.find((i) => i.id === selection.itemId);
  if (!bagItem) return null;

  const rarity = RARITY_META[bagItem.rarity];
  const slotDef = bagItem.slot ? SLOT_DEFS[bagItem.slot] : null;
  const equippedInSlot = bagItem.slot ? equipped[bagItem.slot] : null;

  // Stat comparison against equipped item
  const deltaAc = bagItem.slot ? getItemEffectiveAc(bagItem) - getItemEffectiveAc(equippedInSlot) : 0;
  const deltaAtk = bagItem.slot ? getItemEffectiveAtk(bagItem) - getItemEffectiveAtk(equippedInSlot) : 0;

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-[var(--border-brass-bright)] bg-[var(--bg-scroll-card)] p-3 shadow-lg animate-fade-slide">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <ItemIcon
            iconKey={bagItem.icon}
            tone={slotDef?.tone || 'bag'}
            size="sm"
            imageUrl={bagItem.imageUrl}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-heading text-[10px] tracking-wider uppercase text-[var(--border-brass-bright)]">
                Mochila
              </span>
              <span className={`rounded px-1.5 py-px text-[9px] font-bold ${rarity.badgeBg} ${rarity.badgeText}`}>
                {rarity.label}
              </span>
              {bagItem.quantity > 1 && (
                <span className="font-heading rounded bg-[var(--bg-inset)] px-1.5 py-px text-[9px] text-[var(--border-brass-bright)]">
                  x{bagItem.quantity}
                </span>
              )}
            </div>
            <strong className="font-heading block truncate text-xs font-bold text-[var(--text-ink)]">
              {bagItem.name} ({formatItemBonus(bagItem)})
            </strong>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar inspetor"
          className="cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-0.5 text-xs text-[var(--border-brass-bright)]"
        >
          ×
        </button>
      </div>

      {!editing ? (
        <>
          <p className="text-xs italic text-[var(--text-sub)]">{bagItem.desc}</p>
          <div className="flex flex-wrap gap-2 text-[10px] text-[var(--text-faint)]">
            {bagItem.damageDice && <span>Dano: 1{bagItem.damageDice}</span>}
            <span>Venda: {getSellValueGold(bagItem)} PO</span>
            {bagItem.durability !== undefined && (
              <span>
                Durabilidade: {bagItem.durability}/{bagItem.maxDurability ?? 100}
              </span>
            )}
          </div>
          {bagItem.slot && (
            <div className="flex flex-wrap items-center gap-2 rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-[11px]">
              <span className="text-[var(--text-sub)]">
                Comparação vs {equippedInSlot ? equippedInSlot.name : 'Vazio'}:
              </span>
              {deltaAc !== 0 && (
                <strong className={deltaAc > 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  {deltaAc > 0 ? `+${deltaAc}` : deltaAc} CA
                </strong>
              )}
              {deltaAtk !== 0 && (
                <strong className={deltaAtk > 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  {deltaAtk > 0 ? `+${deltaAtk}` : deltaAtk} ATQ
                </strong>
              )}
              {deltaAc === 0 && deltaAtk === 0 && (
                <span className="text-[var(--text-faint)]">Equivalente</span>
              )}
            </div>
          )}
        </>
      ) : (
        <form
          className="flex flex-col gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            onEditForgedItem(bagItem.id, false, editName, editDesc);
            setEditing(false);
          }}
        >
          <input
            type="text"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            aria-label="Novo nome do item"
            className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-xs text-[var(--text-ink)]"
          />
          <textarea
            rows={2}
            value={editDesc}
            onChange={(e) => setEditDesc(e.target.value)}
            aria-label="Nova descrição do item"
            className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-xs text-[var(--text-ink)]"
          />
          <div className="flex gap-1.5">
            <button
              type="submit"
              className="font-heading cursor-pointer rounded bg-[var(--gold-primary)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--gold-ink)]"
            >
              Salvar
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="font-heading cursor-pointer rounded border border-[var(--border-brass)] px-2.5 py-1 text-[10px] uppercase text-[var(--text-sub)]"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-1.5">
        {slotDef && bagItem.slot && (
          <button
            type="button"
            onClick={() => {
              onEquipFromBag(bagItem.id, bagItem.slot!);
              onClose();
            }}
            className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-3 py-1.5 text-[11px] font-bold uppercase text-[var(--gold-ink)] hover:bg-[var(--gold-hover)]"
          >
            {equippedInSlot
              ? `Equipar em ${slotDef.shortLabel} (trocar)`
              : `Equipar em ${slotDef.shortLabel}`}
          </button>
        )}
        {bagItem.consumable && (
          <button
            type="button"
            onClick={() => {
              onConsumeItem(bagItem.id);
              if (bagItem.quantity <= 1) onClose();
            }}
            className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-3 py-1.5 text-[11px] font-bold uppercase text-[var(--gold-ink)]"
          >
            {bagItem.icon === 'potion' ? `Beber (+${bagItem.healAmount || 6} PV)` : 'Usar'}
          </button>
        )}
        {bagItem.slot && (
          <button
            type="button"
            onClick={() => onSharpenItem(bagItem.id, false)}
            className="font-heading cursor-pointer rounded border border-amber-400/70 bg-[var(--bg-inset)] px-2.5 py-1 text-[10px] font-bold uppercase text-amber-200"
          >
            Afiar
          </button>
        )}
        {bagItem.customForged && !editing && (
          <button
            type="button"
            onClick={() => {
              setEditName(bagItem.name);
              setEditDesc(bagItem.desc);
              setEditing(true);
            }}
            className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--text-sub)]"
          >
            Renomear
          </button>
        )}
        <button
          type="button"
          onClick={() => onUseInScene(bagItem.name)}
          className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--border-brass-bright)]"
        >
          Usar na Cena
        </button>
        <button
          type="button"
          onClick={() => {
            onDropItem(bagItem.id);
            onClose();
          }}
          className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--text-sub)] hover:text-[#f0a19a]"
        >
          Descartar
        </button>
      </div>
    </div>
  );
}
