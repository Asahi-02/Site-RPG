import { useMemo, useState } from 'react';
import { BASIC_ARMORY_CATALOG, RARITY_META } from '../../data/items';
import type { ItemCategory } from '../../types/rpg';

interface ArmoryDrawerProps {
  open: boolean;
  onAddCatalogItem: (name: string, rarity: (typeof BASIC_ARMORY_CATALOG)[number]['rarity'], quantity?: number, desc?: string) => void;
}

const CATEGORY_TABS: Array<{ id: ItemCategory; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'weapon', label: 'Armas' },
  { id: 'armor', label: 'Armaduras' },
  { id: 'potion', label: 'Poções' },
  { id: 'relic', label: 'Relíquias' },
];

export function ArmoryDrawer({ open, onAddCatalogItem }: ArmoryDrawerProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ItemCategory>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return BASIC_ARMORY_CATALOG.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [search, category]);

  if (!open) return null;

  return (
    <div className="flex flex-col gap-2 rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] p-2.5 animate-fade-slide">
      <div className="flex flex-col gap-1.5">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar item no arsenal..."
          aria-label="Buscar item no arsenal"
          className="rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-2.5 py-1 text-xs text-[var(--text-ink)] outline-none focus:border-[var(--border-brass-bright)]"
        />
        <div className="flex flex-wrap gap-1">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`font-heading cursor-pointer rounded px-2 py-0.5 text-[10px] font-bold uppercase transition ${
                category === tab.id
                  ? 'bg-[var(--gold-primary)] text-[var(--gold-ink)]'
                  : 'border border-[var(--border-faint)] bg-[var(--bg-scroll)] text-[var(--text-sub)] hover:border-[var(--border-brass)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          <span className="text-xs italic text-[var(--text-faint)]">
            Nenhum item encontrado.
          </span>
        ) : (
          filtered.map((item) => {
            const rarity = RARITY_META[item.rarity];
            return (
              <button
                key={item.name}
                type="button"
                onClick={() => onAddCatalogItem(item.name, item.rarity, item.quantity, item.desc)}
                className={`font-heading cursor-pointer rounded border bg-[var(--bg-scroll)] px-2 py-1 text-[10px] font-bold text-[var(--text-ink)] hover:border-[var(--border-brass-bright)] hover:text-[var(--border-brass-bright)] ${rarity.border}`}
              >
                + {item.name}
                {item.quantity && item.quantity > 1 ? ` x${item.quantity}` : ''}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
