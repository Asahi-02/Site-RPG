import type { InventoryItem } from '../../types/rpg';
import type { TalentNode } from '../../types/expansion';

interface ActionDockProps {
  unlockedActiveTalents: TalentNode[];
  consumables: InventoryItem[];
  onQuickAction: (actionText: string) => void;
  onUseTalent: (node: TalentNode) => void;
  onUsePotion: (item: InventoryItem) => void;
  onRollD20: () => void;
  onOpenCamp: () => void;
  onOpenCity: () => void;
}

export function ActionDock({
  unlockedActiveTalents,
  consumables,
  onQuickAction,
  onUseTalent,
  onUsePotion,
  onRollD20,
  onOpenCamp,
  onOpenCity,
}: ActionDockProps) {
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-brass)] bg-[var(--bg-leather)] px-2.5 py-1.5 shadow-lg">
      {/* Ações rápidas */}
      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          onClick={() => onQuickAction('Olhar ao redor com atenção')}
          className="font-heading cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2 py-1 text-[10px] uppercase text-[var(--text-ink)] hover:border-[var(--border-brass)]"
        >
          👁 Observar
        </button>
        <button
          type="button"
          onClick={() => onQuickAction('Investigar pistas e segredos')}
          className="font-heading cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2 py-1 text-[10px] uppercase text-[var(--text-ink)] hover:border-[var(--border-brass)]"
        >
          🔍 Investigar
        </button>
        <button
          type="button"
          onClick={onOpenCamp}
          className="font-heading cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2 py-1 text-[10px] uppercase text-amber-200 hover:border-amber-400"
        >
          🔥 Acampamento
        </button>
        <button
          type="button"
          onClick={onOpenCity}
          className="font-heading cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2 py-1 text-[10px] uppercase text-emerald-200 hover:border-emerald-400"
        >
          🏰 Cidade
        </button>
      </div>

      {/* Slots 1-6 Habilidades */}
      <div className="hidden items-center gap-1 lg:flex">
        {[0, 1, 2, 3, 4, 5].map((idx) => {
          const talent = unlockedActiveTalents[idx];
          return (
            <button
              key={idx}
              type="button"
              disabled={!talent}
              onClick={() => talent && onUseTalent(talent)}
              title={talent ? `${talent.name}: ${talent.description}` : `Slot ${idx + 1} (Desbloqueie na Árvore de Classe)`}
              className={`font-heading relative flex h-8 w-8 cursor-pointer items-center justify-center rounded border text-[10px] font-bold transition ${
                talent
                  ? 'border-[var(--border-brass-bright)] bg-indigo-950/70 text-indigo-100 hover:scale-105'
                  : 'cursor-default border-[var(--border-faint)] bg-[var(--bg-inset)]/60 text-[var(--text-faint)]'
              }`}
            >
              <span className="absolute top-0 left-0.5 text-[7px] opacity-70">{idx + 1}</span>
              {talent ? talent.name.slice(0, 2).toUpperCase() : '·'}
            </button>
          );
        })}
      </div>

      {/* Cinto Rápido de Poções + D20 */}
      <div className="flex items-center gap-1.5">
        {consumables.slice(0, 2).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onUsePotion(item)}
            title={`Usar ${item.name} (x${item.quantity})`}
            className="font-heading cursor-pointer rounded border border-emerald-500/50 bg-emerald-950/40 px-2 py-1 text-[10px] text-emerald-200 hover:border-emerald-400"
          >
            🧪 {item.name.split(' ')[0]} x{item.quantity}
          </button>
        ))}
        <button
          type="button"
          onClick={onRollD20}
          className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-3.5 py-1.5 text-[11px] font-bold uppercase text-[var(--gold-ink)] shadow hover:bg-[var(--gold-hover)]"
        >
          🎲 D20 (R)
        </button>
      </div>
    </div>
  );
}
