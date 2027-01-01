import { useState, type FormEvent } from 'react';
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { AMMO_TYPES } from '../data/crafting';
import { CoinEmblem } from './icons/UiEmblems';
import type { AmmoType } from '../types/expansion';
import { canEquipInSlot } from '../engine/srd52/heroSelectors';
import {
  MAX_BAG_SLOTS,
  computeEquipmentTotals,
  fmtMod,
  formatCurrency,
} from '../data/items';
import type { Hero, InventoryItem, SlotKey } from '../types/rpg';
import { ArmoryDrawer } from './inventory/ArmoryDrawer';
import { BackpackGrid } from './inventory/BackpackGrid';
import { EquipmentGrid } from './inventory/EquipmentGrid';
import { ItemInspector, type InspectorSelection } from './inventory/ItemInspector';
import { ContextMenu } from './layout/ContextMenu';

interface InventoryPanelProps {
  hero: Hero;
  lastAddedItemId: string | null;
  lastEquippedSlot: SlotKey | null;
  onUnequip: (slot: SlotKey) => void;
  onEquipFromBag: (bagItemId: string, targetSlot?: SlotKey | null) => void;
  onAddItem: (
    name: string,
    announce?: boolean,
    overrides?: Partial<Omit<InventoryItem, 'id'>>,
  ) => void;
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
  onOpenMerchant: () => void;
  onChangeAmmo?: (ammo: AmmoType) => void;
  inCombat: boolean;
}

export function InventoryPanel({
  hero,
  lastAddedItemId,
  lastEquippedSlot,
  onUnequip,
  onEquipFromBag,
  onAddItem,
  onConsumeItem,
  onDropItem,
  onUseInScene,
  onSharpenItem,
  onEditForgedItem,
  onOpenMerchant,
  onChangeAmmo,
  inCombat,
}: InventoryPanelProps) {
  const [selection, setSelection] = useState<InspectorSelection>(null);
  const [armoryOpen, setArmoryOpen] = useState(false);
  const [sandboxOpen, setSandboxOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [forgeInput, setForgeInput] = useState('');
  const [sortBy, setSortBy] = useState<'default' | 'rarity' | 'value' | 'name'>('default');
  const [filterKind, setFilterKind] = useState<'all' | 'equip' | 'consumable'>('all');
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; item: InventoryItem } | null>(null);
  const [hint, setHint] = useState(
    'Toque ou arraste um item da mochila para um espaço compatível do corpo.',
  );
  const [draggingItem, setDraggingItem] = useState<InventoryItem | null>(null);

  const rarityWeight: Record<InventoryItem['rarity'], number> = {
    lendario: 5,
    epico: 4,
    raro: 3,
    incomum: 2,
    comum: 1,
  };
  const visibleBackpack = hero.backpack
    .filter((i) => {
      if (filterKind === 'equip') return Boolean(i.slot);
      if (filterKind === 'consumable') return i.consumable;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'rarity') return rarityWeight[b.rarity] - rarityWeight[a.rarity];
      if (sortBy === 'value') return b.value - a.value;
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      return 0;
    });

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
  );

  const { ac, atkBonus } = computeEquipmentTotals(hero);
  const equippedCount = Object.values(hero.equipped).filter(Boolean).length;

  const handleForgeSubmit = (e: FormEvent) => {
    e.preventDefault();
    const clean = forgeInput.trim();
    if (!clean) return;
    onAddItem(clean, true, { customForged: true });
    if (hero.backpack.length < (hero.bagCapacity || 12)) {
      setHint(`${clean} forjado! Toque nele para editar, equipar ou usar.`);
    } else {
      setHint(`Mochila cheia (${hero.bagCapacity || 12}/${hero.bagCapacity || 12}) — escolha um item para substituir.`);
    }
    setForgeInput('');
  };

  const handleDragStart = (event: DragStartEvent) => {
    const item = event.active.data.current?.item as InventoryItem | undefined;
    if (item) setDraggingItem(item);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setDraggingItem(null);
    const overSlot = event.over?.data.current?.slot as SlotKey | undefined;
    const item = event.active.data.current?.item as InventoryItem | undefined;
    if (!overSlot || !item) return;
    if (!canEquipInSlot(item, overSlot)) {
      setHint(`"${item.name}" não é compatível com esse espaço. Armas leves como Adaga cabem em Mão Principal ou Secundária.`);
      return;
    }
    onEquipFromBag(item.id, overSlot);
    setHint(`${item.name} equipado com sucesso!`);
  };

  return (
    <section
      id="inventory-section"
      tabIndex={-1}
      className="ornate-frame flex shrink-0 flex-col gap-3 rounded-md bg-[var(--bg-scroll)] p-3.5 outline-none"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-sm font-bold text-[var(--border-brass-bright)]">
          ❖ Equipamento & Inventário
        </h3>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setHelpOpen((h) => !h)}
            title="Ajuda rápida do Inventário"
            className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-0.5 text-[10px] font-bold text-[var(--border-brass-bright)]"
          >
            ?
          </button>
          <span className="font-heading rounded-full border border-[var(--border-brass-bright)] bg-[var(--bg-inset)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--border-brass-bright)]">
            CA {ac} • ATQ {fmtMod(atkBonus)}
          </span>
        </div>
      </div>

      {helpOpen && (
        <div className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-[11px] text-[var(--text-sub)]">
          Clique ou arraste itens da mochila para um slot compatível. Use o botão direito para menu rápido. Expanda a mochila no Ferreiro da Cidade!
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2.5 py-1.5">
        <span className="font-heading inline-flex items-center gap-1 text-[11px] font-bold text-amber-300" title="Moedas (Ouro, Prata, Cobre)">
          <CoinEmblem size={13} className="shrink-0 text-amber-300" />
          {formatCurrency(hero.currency)}
        </span>
        <button
          type="button"
          onClick={onOpenMerchant}
          disabled={inCombat}
          title={inCombat ? 'Indisponível durante combate' : 'Abrir Mercador da Estrada'}
          className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--border-brass-bright)] hover:border-[var(--border-brass-bright)] disabled:cursor-not-allowed disabled:opacity-45"
        >
          Mercador
        </button>
      </div>

      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div
          className="flex flex-col gap-2.5 rounded-lg border border-[var(--border-brass)] p-2.5 shadow-[inset_0_-10px_20px_rgba(0,0,0,0.22)]"
          style={{
            background:
              'radial-gradient(circle at 50% 0%, rgba(207,162,70,0.14), var(--bg-inset) 74%)',
          }}
        >
          <div className="flex items-center gap-2.5 rounded-md border border-[var(--border-faint)] bg-[var(--bg-scroll)]/80 px-2.5 py-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] text-[var(--border-brass-bright)]">
              <svg viewBox="0 0 48 48" width="26" height="26" fill="none" aria-hidden="true">
                <path
                  d="M24 4L41 11V24C41 34.5 33.6 41.8 24 44C14.4 41.8 7 34.5 7 24V11L24 4Z"
                  fill="rgba(207,162,70,0.12)"
                  stroke="currentColor"
                  strokeWidth="1.6"
                />
                <circle cx="24" cy="17" r="4.5" stroke="currentColor" strokeWidth="1.5" />
                <path
                  d="M16 34C16 27.8 19.6 24 24 24C28.4 24 32 27.8 32 34"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <div className="min-w-0">
              <span className="font-heading block text-[11px] font-bold tracking-wider uppercase text-[var(--border-brass-bright)]">
                Arsenal Equipado ({equippedCount}/8)
              </span>
              <span className="block text-xs italic leading-tight text-[var(--text-sub)]">
                {hint}
              </span>
            </div>
          </div>

          <EquipmentGrid
            equipped={hero.equipped}
            selectedSlot={selection?.type === 'slot' ? selection.slot : null}
            lastEquippedSlot={lastEquippedSlot}
            draggingItem={draggingItem}
            onSelectSlot={(slot) =>
              setSelection((prev) =>
                prev?.type === 'slot' && prev.slot === slot ? null : { type: 'slot', slot },
              )
            }
          />
        </div>

        <ItemInspector
          selection={selection}
          equipped={hero.equipped}
          backpack={hero.backpack}
          onClose={() => setSelection(null)}
          onUnequip={(slot) => {
            onUnequip(slot);
            if (hero.backpack.length < (hero.bagCapacity || 12)) {
              setHint('Item movido para a Mochila.');
            }
          }}
          onEquipFromBag={(id, slot) => {
            onEquipFromBag(id, slot);
            setHint('Equipamento atualizado com sucesso!');
          }}
          onConsumeItem={onConsumeItem}
          onDropItem={onDropItem}
          onUseInScene={onUseInScene}
          onSharpenItem={onSharpenItem}
          onEditForgedItem={onEditForgedItem}
        />

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-heading text-xs font-bold tracking-wider uppercase text-[var(--text-sub)]">
              Alforje / Mochila ({hero.backpack.length}/{hero.bagCapacity || MAX_BAG_SLOTS})
            </span>
            <button
              type="button"
              disabled={inCombat}
              title={inCombat ? 'Indisponível em combate' : 'Exibir ferramentas de criação livre (Sandbox / Mestre)'}
              onClick={() => setSandboxOpen((s) => !s)}
              className="font-heading min-h-[32px] cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2 py-0.5 text-[9.5px] font-bold uppercase text-[var(--text-faint)] hover:border-[var(--border-brass)] hover:text-[var(--border-brass-bright)] disabled:cursor-not-allowed disabled:opacity-40 md:min-h-0"
            >
              {sandboxOpen ? 'Ocultar Sandbox' : 'Modo Mestre'}
            </button>
          </div>

          {sandboxOpen && !inCombat && (
            <div className="flex flex-col gap-2 rounded border border-dashed border-[var(--border-brass)]/60 bg-[var(--bg-inset)]/75 p-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] italic text-[var(--text-faint)]">
                  Ferramentas opcionais de teste (criam itens sem custo):
                </span>
                <button
                  type="button"
                  onClick={() => setArmoryOpen((o) => !o)}
                  className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-2 py-0.5 text-[9.5px] font-bold uppercase text-[var(--border-brass-bright)]"
                >
                  {armoryOpen ? 'Fechar Arsenal' : '+ Arsenal Básico'}
                </button>
              </div>
              <ArmoryDrawer
                open={armoryOpen}
                onAddCatalogItem={(name, rarity, quantity, desc) => {
                  onAddItem(name, false, { rarity, quantity, desc });
                  setHint(`${name} adicionado à Mochila!`);
                }}
              />
              <form onSubmit={handleForgeSubmit} className="flex gap-1.5">
                <input
                  type="text"
                  value={forgeInput}
                  onChange={(e) => setForgeInput(e.target.value)}
                  placeholder="Forjar item (ex: Botas Élficas, Arco Curto)..."
                  autoComplete="off"
                  className="min-w-0 flex-1 rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-2.5 py-1.5 text-xs text-[var(--text-ink)] outline-none focus:border-[var(--border-brass-bright)]"
                />
                <button
                  type="submit"
                  className="font-heading shrink-0 cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-3 py-1.5 text-[10px] font-bold uppercase text-[var(--border-brass-bright)] hover:border-[var(--border-brass-bright)]"
                >
                  + Criar
                </button>
              </form>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-1.5 rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2 py-1 text-[10px]">
            <div className="flex gap-1">
              {(['all', 'equip', 'consumable'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setFilterKind(k)}
                  className={`cursor-pointer rounded px-1.5 py-0.5 uppercase ${
                    filterKind === k
                      ? 'bg-[var(--gold-primary)] font-bold text-[var(--gold-ink)]'
                      : 'text-[var(--text-sub)]'
                  }`}
                >
                  {k === 'all' ? 'Todos' : k === 'equip' ? 'Equip.' : 'Consum.'}
                </button>
              ))}
            </div>
            <select
              value={sortBy}
              aria-label="Ordenar mochila"
              onChange={(e) => setSortBy(e.target.value as 'default' | 'rarity' | 'value' | 'name')}
              className="rounded border border-[var(--border-faint)] bg-[var(--bg-scroll)] px-1.5 py-0.5 text-[10px] text-[var(--text-ink)]"
            >
              <option value="default">Ordem padrão</option>
              <option value="rarity">Raridade</option>
              <option value="value">Valor</option>
              <option value="name">Nome A–Z</option>
            </select>
          </div>

          {/* [236] Seletor de Munição Especial (apenas para arcos e bestas reais) */}
          {onChangeAmmo && hero.equipped.ranged && /arco|besta/i.test(hero.equipped.ranged.name) && (
            <div className="flex flex-wrap items-center justify-between gap-1.5 rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2 py-1 text-[10px]">
              <span className="font-heading uppercase text-[var(--text-sub)]">Munição:</span>
              <select
                value={hero.activeAmmo || 'normal'}
                aria-label="Tipo de munição"
                onChange={(e) => onChangeAmmo(e.target.value as AmmoType)}
                className="rounded border border-[var(--border-faint)] bg-[var(--bg-scroll)] px-1.5 py-0.5 text-[10px] text-[var(--text-ink)]"
              >
                {(Object.keys(AMMO_TYPES) as AmmoType[]).map((ak) => (
                  <option key={ak} value={ak}>
                    {AMMO_TYPES[ak].label} (+{AMMO_TYPES[ak].bonusDmg} {AMMO_TYPES[ak].element})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div
            onContextMenu={(e) => {
              const target = e.target as HTMLElement;
              const btn = target.closest('button');
              const label = btn?.textContent || '';
              const matched = visibleBackpack.find((it) => label.includes(it.name));
              if (matched) {
                e.preventDefault();
                setCtxMenu({ x: e.clientX, y: e.clientY, item: matched });
              }
            }}
          >
            <BackpackGrid
              backpack={visibleBackpack}
              selectedItemId={selection?.type === 'bag' ? selection.itemId : null}
              lastAddedItemId={lastAddedItemId}
              bagCapacity={hero.bagCapacity || MAX_BAG_SLOTS}
              onSelectItem={(itemId) =>
                setSelection((prev) =>
                  prev?.type === 'bag' && prev.itemId === itemId ? null : { type: 'bag', itemId },
                )
              }
            />
          </div>
          {ctxMenu && (
            <ContextMenu
              x={ctxMenu.x}
              y={ctxMenu.y}
              onClose={() => setCtxMenu(null)}
              options={[
                ...(ctxMenu.item.slot
                  ? [{ label: 'Equipar', onClick: () => onEquipFromBag(ctxMenu.item.id, ctxMenu.item.slot) }]
                  : []),
                ...(ctxMenu.item.consumable
                  ? [{ label: 'Usar / Beber', onClick: () => onConsumeItem(ctxMenu.item.id) }]
                  : []),
                {
                  label: 'Inspecionar',
                  onClick: () => setSelection({ type: 'bag', itemId: ctxMenu.item.id }),
                },
                {
                  label: 'Usar na cena',
                  onClick: () => onUseInScene(ctxMenu.item.name),
                },
                {
                  label: 'Descartar',
                  onClick: () => onDropItem(ctxMenu.item.id),
                },
              ]}
            />
          )}
        </div>
      </DndContext>
    </section>
  );
}
